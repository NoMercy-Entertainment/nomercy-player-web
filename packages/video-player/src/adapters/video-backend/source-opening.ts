// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { IStreamSource, SourceVersion } from '@nomercy-entertainment/nomercy-player-core';
import type { HtmlPreloadMode } from '../../types';
import type { BackendParts } from './backend-parts';
import type { HlsConstructor, HlsInstance } from './hls-instance';
import type { StreamResolver } from './IVideoBackend';
import {
  appendAuthTokenParam,
  BANDWIDTH_SHARE_TO_STAY,
  createAuthorizationXhrSetup,
  destroyHlsInstance,
  isHls,
  MediaFormatError,
  resetMediaElement,
  supportsNativeHls,
  untilAborted,
} from '@nomercy-entertainment/nomercy-player-core';
import { elementOwners } from './element-owners';
import { createFamilyAbrController } from './hls-variants';
import { createWarmLoader } from './hls-warm-cache';
import { waitForLoadedMetadata } from './metadata-wait';
import { OfferedVersions } from './offered-versions';

const DEFAULT_LIVE_TARGET_LATENCY = 6;

export interface BackendLoadOptions {
  headers?: Readonly<Record<string, string>>;
  preferredAudioLanguage?: string;
  preload?: HtmlPreloadMode;
  startTime?: number;
  versions?: ReadonlyArray<SourceVersion>;
}

/** Only what differs from the second and the level on screen. */
function loadHeaders(xhr: XMLHttpRequest, media: string, address: string, headers?: BackendLoadOptions['headers']): void {
  if (!headers || !address) return;

  const origin = new URL(media, document.baseURI);

  if (new URL(address, origin).origin !== origin.origin) return;

  for (const [name, value] of Object.entries(headers)) {
    xhr.setRequestHeader(name, value);
  }
}

/** Opens a source on the element: a consumer's own, hls.js, or what the browser plays itself. */
export class SourceOpening {
  streamResolver: StreamResolver | undefined;
  hlsCtor: HlsConstructor | undefined;
  customSource: IStreamSource | undefined;

  constructor(private readonly _parts: BackendParts) {}

  load(url: string, opts?: BackendLoadOptions): Promise<void> {
    const { session } = this._parts;

    session.switching = undefined;
    session.isOpen = false;
    session.isStopped = false;
    session.stoppedWhileLoading = undefined;
    session.isScreenRefused = false;
    session.reopenedAt = undefined;
    this._parts.quality.forgetPick();
    this._parts.restart.forget();
    session.isEndedByRecovery = false;
    this._parts.recovery.forget();
    this._parts.plainFault.reset();

    session.offered = opts?.versions
      ? new OfferedVersions(url, opts.versions)
      : undefined;

    this._parts.variants.setOffered(session.offered);

    this._parts.measure.sampler.forget();
    session.hasPlayed = false;

    return this.open(url, opts);
  }

  setOpenVersions(versions: ReadonlyArray<SourceVersion>): void {
    const { host, session } = this._parts;

    if (!session.offered) return;

    session.offered.open(versions);
    this._parts.variants.askAgain();
    const hls = host.hls();

    if (hls) {
      this._parts.quality.dropRefusedPick(hls);
      void this._parts.levelLimits.prepare(hls);
    }
  }

  /** Opens `url`; while a switch runs it is the same source, without the level that stopped. */
  async open(url: string, opts?: BackendLoadOptions): Promise<void> {
    const { host, session } = this._parts;
    const previous = elementOwners.get(host.element());

    if (previous && previous !== host.backend) {
      previous.unload();
    }

    elementOwners.set(host.element(), host.backend);
    session.liveStart = 0;
    session.openingPieces.length = 0;
    session.currentUrl = url;
    session.hadError = false;
    this._parts.outage.isEscalated = false;
    session.ended = false;
    session.state = 'loading';
    session.timeWhileLoading = undefined;
    const signal = host.loadSignal();

    host.backend.emit('loadstart');

    if (opts?.preload) {
      host.element().preload = opts.preload;
    }

    const hlsUrl = isHls(url);
    const warmed = this._parts.warmAhead.takeWarmed(url);

    this._parts.warmAhead.resetSeekPrefetch(warmed?.entries);
    let nativeHls = host.useNativeHls();

    // Preferred hls.js that cannot run here leaves the element's own HLS in place.
    if (hlsUrl && !nativeHls && supportsNativeHls(host.element())) {
      const { default: Hls } = await import('hls.js');

      nativeHls = !Hls?.isSupported?.();
    }

    if (signal.aborted) return;

    // Tear down any previous Hls instance BEFORE wiring a new source.
    // Without this, every load() leaks an Hls that keeps polling segment 0
    // against the same media element — symptom: thousands of identical
    // fragment requests after a single playlist switch.
    this.destroyHls();

    if (!session.switching) {
      this._parts.variants.reset(url);
      this._parts.sourceEvents.reset();
    }

    // Clear cues from every existing TextTrack on the element. The
    // HTML5 textTracks list survives `src` changes — HLS.js / native
    // renderers keep adding cues on top of whatever was already there,
    // so without this the second load() through Nth load() see a cue
    // stream that's the union of every previous item's subtitles.
    // Symptom: subtitle cues from a previously-loaded item appear
    // when watching a different item. Removing cues here keeps each
    // load's text-track state clean.
    const tt = host.element().textTracks;

    if (tt) {
      for (let i = 0; i < tt.length; i++) {
        const track = tt[i]!;
        const cues = track.cues;

        if (!cues) continue;

        // removeCue mutates the live list — snapshot first.
        const snap = Array.from(cues);

        for (const cue of snap) {
          try { track.removeCue(cue); } catch { /* defensive — some browsers refuse for active cues */ }
        }
      }
    }

    // Pause and drop the src so the element resets to HAVE_NOTHING before
    // the new MSE pipeline is wired. `element.load()` on a srcless element
    // forces the browser to synchronously reset its internal state machine
    // (clearing the `ended` flag, draining any queued "load" tasks from the
    // previous detachMedia + removeAttribute pair) without causing the
    // black-frame gap — that gap only occurs when load() is called while
    // the element still holds the previous src. Here the src is already
    // gone, so `load()` is a clean reset with no visible side-effect.
    // Without this reset, Chrome defers `sourceopen` on the new MediaSource
    // until its internal "ended" cleanup task runs — that deferred task is
    // what produces the ~8 s stall on auto-advance.
    resetMediaElement(host.element());

    performance.mark('nm:backend:load:start');
    const headerValue = host.authHeaderFor(url);

    // A consumer's factory is asked first, because the branches below cover
    // only HLS and whatever the element itself decodes. Nothing registered
    // means nothing returned, and the built-in path runs untouched.
    this.destroyCustomSource();
    this._parts.liveEdge.setLive(false);
    this._parts.captions.watchTextTracks();

    const customSource = this.streamResolver?.(url);

    if (customSource) {
      this.customSource = customSource;
      await untilAborted(customSource.attach(host.element()), signal);

      if (signal.aborted) return;

      session.state = 'ready';
      session.isOpen = true;
      performance.mark('nm:backend:load:end');
      // index.ts sets the player duration only from this event, so a custom source must emit it too.
      const reportMetadata = (): void => host.backend.emit('loadedmetadata', {
        url,
        manifest: customSource.kind !== 'native',
        kind: host.backend.kind,
        duration: host.element().duration,
      });

      if (host.element().readyState >= 1 /* HAVE_METADATA */) {
        reportMetadata();
      } else {
        host.element().addEventListener('loadedmetadata', reportMetadata, { once: true });
      }

      return;
    }

    if (hlsUrl && !nativeHls) {
      const { default: Hls } = await import('hls.js');

      if (signal.aborted) return;

      if (!Hls?.isSupported?.()) {
        session.state = 'error';
        throw new MediaFormatError({
          code: 'core:media/hls-unsupported',
          severity: 'error',
          scope: {
            kind: 'backend',
            id: 'html5',
          },
          message: 'Html5VideoBackend: HLS playback unsupported in this environment.',
          suggestion: 'Use a Chromium-based browser, Safari, or Firefox 119+ for HLS support.',
        });
      }

      // The viewer may have moved while hls.js was imported.
      const startTime = session.switching?.seconds ?? opts?.startTime ?? 0;
      const authorize = createAuthorizationXhrSetup(host.authHeader());
      const { liveEdge } = this._parts;
      const hlsInstance: HlsInstance = new Hls({
        ...this.hlsControllers(Hls),
        ...(opts?.preferredAudioLanguage
          ? { audioPreference: { lang: opts.preferredAudioLanguage } }
          : {}),
        // Loading starts in _startOnBestVariant, once the device answered for each variant.
        autoStartLoad: false,
        enableWorker: true,
        lowLatencyMode: liveEdge.maxCatchUpRate() > 1,
        liveSyncDuration: liveEdge.liveSync().targetLatency ?? DEFAULT_LIVE_TARGET_LATENCY,
        maxLiveSyncPlaybackRate: liveEdge.viewerRate() === 1
          ? liveEdge.maxCatchUpRate()
          : 1,
        enableCEA708Captions: true,
        startPosition: startTime > 0
          ? startTime
          : -1,
        ...host.hlsSettings,
        xhrSetup: (xhr: XMLHttpRequest, address: string): void => {
          this._parts.recovery.track(xhr);
          authorize(xhr, address);
          loadHeaders(xhr, url, address, opts?.headers);
        },
      });

      host.setHls(hlsInstance);
      this.hlsCtor = Hls;
      this._parts.wiring.wire(Hls, hlsInstance, warmed?.levelUrl);
      this._parts.errors.attach(Hls, url);
      this._parts.wiring.wireLevelSwitches(Hls);

      performance.mark('nm:backend:loadSource');
      hlsInstance.loadSource(url);
      performance.mark('nm:backend:attachMedia');
      hlsInstance.attachMedia(host.element());
    } else {
      host.element().src = appendAuthTokenParam(url, headerValue);

      try { host.element().load(); } catch { /* defensive */ }
    }

    // With `preload: none` the element waits for play(), and that is no stall.
    if (host.hls() || host.element().preload !== 'none') {
      this._parts.recovery.watch();
    }

    performance.mark('nm:backend:waitForLoadedMetadata:start');
    await untilAborted(waitForLoadedMetadata(host), signal);
    performance.mark('nm:backend:waitForLoadedMetadata:end');

    if (signal.aborted) return;

    if (session.stoppedWhileLoading) {
      session.state = 'error';
      throw session.stoppedWhileLoading;
    }

    // Native-HLS / progressive path: no hls.js startPosition available, so
    // position the element as soon as metadata is in. The browser then only
    // fetches data around the offset (range requests / native HLS engine).
    if (!host.hls() && typeof opts?.startTime === 'number' && opts.startTime > 0) {
      try { host.element().currentTime = opts.startTime; } catch { /* defensive — some engines refuse pre-canplay seeks */ }
    }

    session.state = 'ready';
    session.isOpen = true;

    host.backend.emit('loadedmetadata', {
      url,
      kind: host.backend.kind,
      duration: host.element().duration,
    });

    // The player announces the manifest at metadata, after the first pieces arrived.
    for (const piece of session.openingPieces.splice(0)) {
      if (signal.aborted) return;

      host.backend.emit('stream:fragment-loaded', piece);
    }

    // A paused title that opened at a saved place has no later tick to tell it.
    if (session.timeWhileLoading) {
      host.backend.emit('timeupdate', session.timeWhileLoading);
    }
  }

  /** The loader and level choice every hls.js instance of this backend runs with. */
  hlsControllers(Hls: HlsConstructor): Record<string, unknown> {
    const { host, quality } = this._parts;
    const { loader, abrController } = Hls.DefaultConfig ?? {};

    return {
      abrBandWidthFactor: BANDWIDTH_SHARE_TO_STAY,
      abrEwmaFastVoD: 3,
      abrEwmaSlowVoD: 4,
      ...(loader
        ? { loader: createWarmLoader(loader, this._parts.warmAhead.seekEntries()) }
        : {}),
      ...(abrController
        ? {
            abrController: createFamilyAbrController(
              abrController,
              this._parts.variants,
              Hls.Events.BUFFER_FLUSHING,
              (instance) => instance === host.hls() && quality.pickedLevel === undefined,
              (decision) => host.backend.emit('stream:level-considered', decision),
            ),
          }
        : {}),
    };
  }

  destroyHls(): void {
    const { host, connection, liveEdge } = this._parts;

    connection.disconnect();
    liveEdge.finalPictureEnd = undefined;
    liveEdge.aligningStart = false;

    const outgoing = host.hls();

    if (!outgoing) return;

    this._parts.quality.forgetLevels();
    connection.rememberBandwidth();

    host.setHls(undefined);
    destroyHlsInstance(outgoing);
  }

  destroyCustomSource(): void {
    this.customSource?.destroy();
    this.customSource = undefined;
  }
}
