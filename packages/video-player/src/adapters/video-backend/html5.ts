// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  AnsweredVariant,
  AudioTrack,
  DisplayRangeProbe,
  FaultRecoveryOptions,
  HdrOnSdrFallback,
  HlsReadPiece,
  HostState,
  IStreamSource,
  LiveSyncOptions,
  MeasuredResult,
  PlayerError,
  QualityLevel,
  ReasonCode,
  SourceFailure,
  SourceVersion,
  SubtitleTrack,
  VariantPane,
  VideoCodec,
} from '@nomercy-entertainment/nomercy-player-core';
import type {
  AbrController,
  Events,
  FragBufferedData,
  FragLoadedData,
  FragParsedData,
  LevelLoadedData,
} from 'hls.js';
import type { HtmlPreloadMode } from '../../types';
import type { PrefetchFragment } from './hls-seek-prefetch';
import type { LevelMeasure } from './hls-source-events';
import type { HlsLevel, HlsLevelChoice } from './hls-variants';
import type { HlsLoaderConstructor } from './hls-warm-cache';
import type {
  BackendEventPayload,
  BackendState,
  IVideoBackend,
  StreamResolver,
  SubtitleCue,
  SubtitleCueChange,
} from './IVideoBackend';
import type { WatchedSource } from './playback-sampler';
import {
  abrCeiling,
  appendAuthTokenParam,
  BANDWIDTH_SHARE_TO_STAY,
  buildResolvedUrl,
  createAuthorizationXhrSetup,
  damagedPartOf,
  DecodeRestart,
  definiteFailureCode,
  destroyHlsInstance,
  detectDisplayHdr,
  explanationOf,
  hdrDecision,
  hlsErrorCode,
  HlsFaultRecovery,
  isHls,
  MediaElementBackend,
  MediaFormatError,
  mediaFormatError,
  panePixels,
  PlainFileFault,
  playsNativeHls,
  reasonOfStatus,
  resetMediaElement,
  sizeAbrCeiling,
  SOURCE_OUTAGE_BACKOFF_MS,
  sourceOutageRetryLimit,
  StreamError,
  supportsNativeHls,
  untilAborted,
} from '@nomercy-entertainment/nomercy-player-core';
import { drainCaptionCache, finishCaptionFragment, pruneCaptions } from './hls-caption-drain';
import { SeekPrefetch } from './hls-seek-prefetch';
import { HlsSourceEvents, refusedLevels } from './hls-source-events';
import {
  createFamilyAbrController,
  HlsVariants,
  measuredBandwidth,
  moveToLevel,
  openingPosition,
  otherRangePeer,
  toQualityLevel,
  unansweredVariant,
} from './hls-variants';
import { createWarmLoader, HlsWarmCache, malformedResolution } from './hls-warm-cache';
import { OfferedVersions } from './offered-versions';
import { PlaybackSampler } from './playback-sampler';
import { StandbyDecoder } from './standby-decoder';

/** Cap on bytes the next-item warmup may hold in memory. */
const WARM_MAX_BYTES = 24 * 1024 * 1024;
const DEFAULT_LIVE_TARGET_LATENCY = 6;
const DEFAULT_MAX_CATCH_UP_RATE = 1.05;
const DEFAULT_LIVE_FORWARD_BUFFER = 12;
const FROZEN_REFRESHES = 3;
/** How far ahead the standby decoder buffers: enough for the first frame and a little play. */
const STANDBY_BUFFER_SECONDS = 12;
/** A standby this close to the seek target already shows it. */
const STANDBY_LANDED_SECONDS = 0.1;
/** A second failure within this time, or this near, means that the recovery did not help. */
const REPEATED_ERROR_MS = 5_000;

interface HlsAudioTrack {
  lang?: string;
  name?: string;
  default?: boolean;
  channels?: string;
  audioCodec?: string;
  sampleRateHz?: number;
  bitDepth?: number;
  characteristics?: string;
  details?: { fragments?: PrefetchFragment[] };
}

interface HlsSubtitleTrack {
  name?: string;
  lang?: string;
  default?: boolean;
  forced?: boolean;
  url?: string;
}

interface BackendLoadOptions {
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

function audioFacts(track: HlsAudioTrack, version?: SourceVersion): Partial<AudioTrack> {
  const matches = version?.sound.filter((sound) => sound.language === track.lang);
  const sound = matches?.length === 1
    ? matches[0]
    : undefined;
  const codec = track.audioCodec ?? sound?.codec;
  const sampleRateHz = track.sampleRateHz ?? sound?.sampleRateHz ?? sound?.sampleRate;
  const bitDepth = track.bitDepth ?? sound?.bitDepth;

  return {
    ...(codec
      ? { codec }
      : {}),
    ...(sampleRateHz !== undefined
      ? { sampleRateHz }
      : {}),
    ...(bitDepth !== undefined
      ? { bitDepth }
      : {}),
  };
}

interface StoppedPlace {
  atSeconds?: number;
  level?: number;
  wasPlaying?: boolean;
  isFromStart?: boolean;
}

interface NetworkFailure {
  details: string;
  response?: { code?: number };
  /** The level of the playlist that did not come. */
  level?: number;
  frag?: {
    level?: number;
    type?: string;
    sn?: number | string;
    gap?: boolean;
  };
}

/** What the viewer had when a level stopped; the next one starts with it. */
interface LevelSwitch {
  seconds: number;
  isPlaying: boolean;
  audioTrack: number;
  /** `null` when the viewer turned them off during the switch, -1 when hls.js shows none. */
  subtitleTrack: number | null;
}

interface HlsConstructor {
  new(config?: Record<string, unknown>): HlsInstance;
  isSupported?(): boolean;
  DefaultConfig?: { loader?: HlsLoaderConstructor; abrController?: typeof AbrController };
  Events: { BUFFER_FLUSHING: Events.BUFFER_FLUSHING } & Record<
    'ERROR' | 'FRAG_LOADED' | 'FRAG_BUFFERED' | 'LEVEL_SWITCHING' | 'LEVEL_SWITCHED' | 'FRAG_CHANGED' | 'MANIFEST_PARSED' | 'BUFFER_APPENDED' |
    'MANIFEST_LOADED' | 'LEVEL_LOADED' | 'AUDIO_TRACKS_UPDATED' | 'AUDIO_TRACK_SWITCHED' | 'MEDIA_ATTACHED' | 'FRAG_PARSED',
    string
  >;
  ErrorTypes: Record<string, string>;
}

interface HlsInstance extends HlsLevelChoice {
  /** The live config; hls.js reads these on every use, so a change takes effect at once. */
  config: {
    maxBufferLength?: number;
    maxLiveSyncPlaybackRate?: number;
    autoStartLoad?: boolean;
    startPosition?: number;
  };
  audioTracks: HlsAudioTrack[];
  subtitleTracks: HlsSubtitleTrack[];
  audioTrack: number;
  subtitleTrack: number;
  currentLevel: number;
  /** Level the first fragment is fetched from; write it before `startLoad`. */
  startLevel: number;
  removeLevel(index: number): void;

  on(event: string, fn: (event: string, data: any) => void): void;
  attachMedia(el: HTMLVideoElement): void;
  loadSource(url: string): void;
  detachMedia(): void;
  destroy(): void;
  startLoad(startPosition?: number): void;
  pauseBuffering?(): void;
  resumeBuffering?(): void;
  stopLoad(): void;
  recoverMediaError(): void;
  /** Where a live stream plays in step; `null` for a stream that is not live. */
  liveSyncPosition?: number | null;
}

const CODEC_LABELS: Array<[RegExp, string]> = [
  [/avc1|h264/i, 'H.264'],
  [/hvc1|hev1|h265/i, 'H.265 (HEVC)'],
  [/av01/i, 'AV1'],
  [/vp09|vp9/i, 'VP9'],
  [/vp8/i, 'VP8'],
  [/mp4a\.40/i, 'AAC'],
  [/mp4a\.6b/i, 'MP3'],
  [/ac-3|ec-3/i, 'Dolby Audio'],
  [/opus/i, 'Opus'],
  [/flac/i, 'FLAC'],
];

function humanCodec(raw: string): string {
  const parts = raw.split(',').map((segment) => segment.trim());
  const labels = parts.map((part) => {
    for (const [re, label] of CODEC_LABELS) {
      if (re.test(part))
        return label;
    }

    return part;
  });
  const unique = Array.from(new Set(labels));

  return unique.join(' + ');
}

function hlsFatalError(failure: BackendEventPayload['stream:error']): StreamError {
  const {
    details,
    status,
    reason,
    part,
    rawCodec,
  } = failure;
  const context = {
    ...(status === undefined
      ? {}
      : { httpStatus: status }),
    ...(rawCodec
      ? { codec: humanCodec(rawCodec) }
      : {}),
  };

  return new StreamError({
    code: hlsErrorCode(details, reason, status),
    ...(part === undefined
      ? {}
      : { part }),
    severity: 'error',
    scope: {
      kind: 'stream',
      id: 'hls',
    },
    message: `HLS fatal: ${details}`,
    ...(Object.keys(context).length
      ? { context }
      : {}),
    ...(reason === undefined
      ? {}
      : { reason }),
  });
}

/**
 * Default video backend. Wraps an `<HTMLVideoElement>` for transport.
 *
 * HLS support: native pass-through when `canPlayType` reports support,
 * otherwise dynamically imports `hls.js` and attaches it. `hls.js` is a
 * runtime dependency of nomercy-player-core, not a peer dependency, so an
 * npm consumer installs it without asking. The IIFE build externalizes it
 * as `window.Hls`; the ESM build resolves it from node_modules. MSE /
 * WebCodecs backends ship later.
 */
export class Html5VideoBackend
  extends MediaElementBackend<HTMLVideoElement, BackendEventPayload>
  implements IVideoBackend {
  readonly kind = 'html5' as const;
  readonly reportsAudioTrackApplied = true as const;

  private hls: HlsInstance | undefined;
  private currentUrl: string | undefined;
  private _state: BackendState = 'idle';
  private static readonly _owners = new WeakMap<HTMLVideoElement, Html5VideoBackend>();
  /** Elements a player made for itself. They leave with that player, so the next one never takes them over. */
  private static readonly _created = new WeakSet<HTMLVideoElement>();
  private _liveStart = 0;
  private readonly _openingPieces: BackendEventPayload['stream:fragment-loaded'][] = [];
  private _hadError = false;
  private _ended = false;
  /** This source has been on screen, so what fails now was not wrong from its start. */
  private _hasPlayed = false;
  /**
   * Listener attached to the active `TextTrack` so we can detach on track
   * switch / dispose without rebuilding the rest of the listeners map.
   */
  private cueChangeHandler: (() => void) | null = null;

  private readonly _variants = new HlsVariants();
  private readonly _restart = new DecodeRestart();
  private readonly _sourceEvents = new HlsSourceEvents();
  /** Bits per second the last hls.js instance measured; a new one starts without. */
  private _lastBandwidth: number | undefined;

  // ── HLS error-recovery state ──
  /**
   * Retry count for the current fatal network-error sequence. Reset on
   *  successful playback resume.
   */
  private _netRetryCount = 0;
  /**
   * Timestamp (ms) when the first media-error recovery was attempted.
   *  Used to detect a second media error within the 5-second escalation window.
   */
  private _mediaRecoveryStartMs = 0;
  /** Timer handle for exponential back-off retries. Cleared on unload/dispose. */
  private _retryTimer: ReturnType<typeof setTimeout> | undefined;
  /**
   * Whether this outage already failed below the HTTP layer, which is what
   * tells a restarting server's 404 apart from a video that is genuinely gone.
   */
  private _sawConnectionFailure = false;
  /** The ladder was spent and the error escalated; a later fragment load clears it. */
  private _networkErrorEscalated = false;
  /**
   * True while the ladder is riding out a source the server stopped serving.
   *
   * The backend is the first thing a consumer has that learns the origin is
   * gone: it asks for bytes constantly, while a realtime socket through the
   * same tunnel can stay up long after the server behind it died. An app
   * watches this to raise its own server-offline screen on the player's
   * evidence rather than waiting for a socket that may never drop.
   */
  private _recoveringFromOutage = false;
  /** Retries the moment the device has a route again, rather than waiting out a rung. */
  private _onlineHandler: (() => void) | undefined;

  // ── Web Audio graph ──────────────────────────────────────────────────────
  private _sourceNode?: MediaElementAudioSourceNode | undefined;
  private _sourceCtx?: AudioContext | undefined;
  private _analyserNode?: AnalyserNode | undefined;
  private _outputGain?: GainNode | undefined;

  // ── HDR-aware ABR state ──
  /**
   * Dynamic-range constraint strategy for HLS.js ABR.
   *
   * On manifests that carry both SDR and HDR (PQ/HLG) level variants —
   * e.g. Cosmos Laundromat (7 resolution tiers × SDR + HDR = 14 levels) —
   * HLS.js ABR is oblivious to display capability and can freely pick a PQ
   * variant on an SDR display (colours look washed out). This block wires
   * three responses:
   *
   *   1. Constraint on load  — after MANIFEST_PARSED, if the display is SDR
   *      the highest-SDR-level index is stored in `autoLevelCapping` so ABR
   *      never selects above it. For interleaved manifests (HDR index < SDR
   *      index at the same resolution) `nextLevel` force-switches away from
   *      any currently-playing HDR variant to its SDR peer.
   *
   *   2. Live display flip   — matchMedia `change` listener (wired in the
   *      constructor, torn down in dispose). On SDR→HDR: lift the cap and
   *      optionally prefer a PQ peer at the same resolution. On HDR→SDR:
   *      cap + force-switch the playing level if it is a PQ variant.
   *
   *   3. Audio continuity    — switching levels via `nextLevel` is seamless
   *      when the new level shares the same audio group ID, which HLS.js
   *      ensures for well-formed manifests (same resolution tier). No extra
   *      audio continuity guard is needed here.
   */
  /** Whether the active display reported HDR capability at the last check. */
  private _displayHdr: boolean = false;
  /**
   * Per-level SDR/HDR classification. Populated after each MANIFEST_PARSED.
   * Index matches `hls.levels[i]`. `true` = HDR (PQ or HLG), `false` = SDR.
   */
  private _levelIsHdr: boolean[] = [];
  /**
   * matchMedia query for display HDR capability. Tracked so we can remove
   *  the listener on dispose without leaking the closure.
   */
  private _hdrMql: MediaQueryList | undefined;
  /**
   * Bound listener for `_hdrMql` change events. Stored so we can call
   *  `removeEventListener` with the same reference on dispose.
   */
  private _hdrMqlListener: (() => void) | undefined;
  /**
   * Consumer policy for an all-HDR item on an SDR display, pushed in by
   * `NMVideoPlayer` via `setHdrOnSdrFallback`. `undefined` until then —
   * `hdrDecision`'s own default (`'play'`) applies at read time.
   */
  private _hdrOnSdrFallback: HdrOnSdrFallback | undefined;
  private _displayRangeProbe: DisplayRangeProbe | undefined;
  /**
   * Observer on the media element, so the ceiling follows a window drag, a
   * fullscreen toggle and an orientation change. The facade's own observer
   * feeds the `videoRect` event on `NMVideoPlayer` and the backend holds no
   * reference to the facade, so the size signal is re-derived here.
   */
  private _paneObserver: ResizeObserver | undefined;
  /**
   * Pending coalesced re-apply. A drag fires the observer on every frame and
   * every `autoLevelCapping` write is a decision ABR has to react to, so the
   * burst collapses into one apply.
   */
  private _paneReapplyTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(container: HTMLElement) {
    const existing = [...container.querySelectorAll('video')]
      .find((video) => !Html5VideoBackend._created.has(video));

    let element: HTMLVideoElement;
    let ownsElement: boolean;

    if (existing) {
      element = existing;
      ownsElement = false;
    } else {
      element = container.ownerDocument.createElement('video');
      element.playsInline = true;
      ownsElement = true;
      Html5VideoBackend._created.add(element);
    }

    if (element !== container.firstChild) {
      container.prepend(element);
    }

    super(element, ownsElement, 'html5');
    this.element.preservesPitch = true;
    this.wireElementEvents();
    this._wireHdrMatchMedia();
    this._wirePaneResizeObserver();
  }

  // ── Lifecycle ──

  /**
   * `startTime` is consumed natively (declared via `canStartAt`): the hls.js
   * path maps it to `startPosition` so the FIRST fragment fetched is the one
   * containing the offset — fragment 0 is never requested. The native /
   * progressive path sets `element.currentTime` once metadata arrives.
   */
  readonly canStartAt: boolean = true;

  load(url: string, opts?: BackendLoadOptions): Promise<void> {
    this._switch = undefined;
    this._isOpen = false;
    this._isStopped = false;
    this._stoppedWhileLoading = undefined;
    this._isScreenRefused = false;
    this._reopenedAt = undefined;
    this._pickedLevel = undefined;
    this._restart.forget();
    this._isEndedByRecovery = false;
    this._recovery.forget();
    this._plainFault.reset();

    this._offered = opts?.versions
      ? new OfferedVersions(url, opts.versions)
      : undefined;

    this._variants.setOffered(this._offered);

    this._sampler.forget();
    this._hasPlayed = false;

    return this._open(url, opts);
  }

  /** Opens `url`; while a switch runs it is the same source, without the level that stopped. */
  private async _open(url: string, opts?: BackendLoadOptions): Promise<void> {
    const previous = Html5VideoBackend._owners.get(this.element);

    if (previous && previous !== this) {
      previous.unload();
    }

    Html5VideoBackend._owners.set(this.element, this);
    this._liveStart = 0;
    this._openingPieces.length = 0;
    this.currentUrl = url;
    this._hadError = false;
    this._networkErrorEscalated = false;
    this._ended = false;
    this._state = 'loading';
    this._timeWhileLoading = undefined;
    const signal = this.loadSignal();

    this.emit('loadstart');

    if (opts?.preload) {
      this.element.preload = opts.preload;
    }

    const hlsUrl = isHls(url);
    const warmed = this._warmCache.take(url);

    this._seekPrefetch.clear();
    this._seekPrefetch = new SeekPrefetch(warmed?.entries);
    let nativeHls = this._useNativeHls();

    // Preferred hls.js that cannot run here leaves the element's own HLS in place.
    if (hlsUrl && !nativeHls && supportsNativeHls(this.element)) {
      const { default: Hls } = await import('hls.js');

      nativeHls = !Hls?.isSupported?.();
    }

    if (signal.aborted) return;

    // Tear down any previous Hls instance BEFORE wiring a new source.
    // Without this, every load() leaks an Hls that keeps polling segment 0
    // against the same media element — symptom: thousands of identical
    // fragment requests after a single playlist switch.
    this._destroyHls();

    if (!this._switch) {
      this._variants.reset(url);
      this._sourceEvents.reset();
    }

    // Clear cues from every existing TextTrack on the element. The
    // HTML5 textTracks list survives `src` changes — HLS.js / native
    // renderers keep adding cues on top of whatever was already there,
    // so without this the second load() through Nth load() see a cue
    // stream that's the union of every previous item's subtitles.
    // Symptom: subtitle cues from a previously-loaded item appear
    // when watching a different item. Removing cues here keeps each
    // load's text-track state clean.
    const tt = this.element.textTracks;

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
    resetMediaElement(this.element);

    performance.mark('nm:backend:load:start');
    const headerValue = this._authHeaderProvider?.(url);

    // A consumer's factory is asked first, because the branches below cover
    // only HLS and whatever the element itself decodes. Nothing registered
    // means nothing returned, and the built-in path runs untouched.
    this._destroyCustomSource();
    this._setLive(false);
    this._watchTextTracks();

    const customSource = this._streamResolver?.(url);

    if (customSource) {
      this._customSource = customSource;
      await untilAborted(customSource.attach(this.element), signal);

      if (signal.aborted) return;

      this._state = 'ready';
      this._isOpen = true;
      performance.mark('nm:backend:load:end');
      // index.ts sets the player duration only from this event, so a custom source must emit it too.
      const reportMetadata = (): void => this.emit('loadedmetadata', {
        url,
        manifest: customSource.kind !== 'native',
        kind: this.kind,
        duration: this.element.duration,
      });

      if (this.element.readyState >= 1 /* HAVE_METADATA */) {
        reportMetadata();
      } else {
        this.element.addEventListener('loadedmetadata', reportMetadata, { once: true });
      }

      return;
    }

    if (hlsUrl && !nativeHls) {
      const { default: Hls } = await import('hls.js');

      if (signal.aborted) return;

      if (!Hls?.isSupported?.()) {
        this._state = 'error';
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
      const startTime = this._switch?.seconds ?? opts?.startTime ?? 0;
      const authorize = createAuthorizationXhrSetup(this._authHeaderProvider);
      const hlsInstance: HlsInstance = new Hls({
        ...this._hlsControllers(Hls),
        ...(opts?.preferredAudioLanguage
          ? { audioPreference: { lang: opts.preferredAudioLanguage } }
          : {}),
        // Loading starts in _startOnBestVariant, once the device answered for each variant.
        autoStartLoad: false,
        enableWorker: true,
        lowLatencyMode: this._maxCatchUpRate() > 1,
        liveSyncDuration: this._liveSync.targetLatency ?? DEFAULT_LIVE_TARGET_LATENCY,
        maxLiveSyncPlaybackRate: this._viewerRate === 1
          ? this._maxCatchUpRate()
          : 1,
        enableCEA708Captions: true,
        startPosition: startTime > 0
          ? startTime
          : -1,
        startFragPrefetch: true,
        xhrSetup: (xhr: XMLHttpRequest, address: string): void => {
          this._recovery.track(xhr);
          authorize(xhr, address);
          loadHeaders(xhr, url, address, opts?.headers);
        },
      });

      this.hls = hlsInstance;
      this.hlsInstance = hlsInstance;
      this._hlsCtor = Hls;
      this._wireHls(Hls, hlsInstance, warmed?.levelUrl);
      this._attachHlsErrorHandler(Hls, url);
      this._attachHlsLevelSwitchedHandler(Hls);

      performance.mark('nm:backend:loadSource');
      hlsInstance.loadSource(url);
      performance.mark('nm:backend:attachMedia');
      hlsInstance.attachMedia(this.element);
    } else {
      this.element.src = appendAuthTokenParam(url, headerValue);

      try { this.element.load(); } catch { /* defensive */ }
    }

    // With `preload: none` the element waits for play(), and that is no stall.
    if (this.hls || this.element.preload !== 'none') {
      this._recovery.watch();
    }

    performance.mark('nm:backend:waitForLoadedMetadata:start');
    await untilAborted(this.waitForLoadedMetadata(), signal);
    performance.mark('nm:backend:waitForLoadedMetadata:end');

    if (signal.aborted) return;

    if (this._stoppedWhileLoading) {
      this._state = 'error';
      throw this._stoppedWhileLoading;
    }

    // Native-HLS / progressive path: no hls.js startPosition available, so
    // position the element as soon as metadata is in. The browser then only
    // fetches data around the offset (range requests / native HLS engine).
    if (!this.hls && typeof opts?.startTime === 'number' && opts.startTime > 0) {
      try { this.element.currentTime = opts.startTime; } catch { /* defensive — some engines refuse pre-canplay seeks */ }
    }

    this._state = 'ready';
    this._isOpen = true;

    this.emit('loadedmetadata', {
      url,
      kind: this.kind,
      duration: this.element.duration,
    });

    // The player announces the manifest at metadata, after the first pieces arrived.
    for (const piece of this._openingPieces.splice(0)) {
      if (signal.aborted) return;

      this.emit('stream:fragment-loaded', piece);
    }

    // A paused title that opened at a saved place has no later tick to tell it.
    if (this._timeWhileLoading) {
      this.emit('timeupdate', this._timeWhileLoading);
    }
  }

  private _timeWhileLoading: Event | undefined;

  /** The loader and level choice every hls.js instance of this backend runs with. */
  private _hlsControllers(Hls: HlsConstructor): Record<string, unknown> {
    const { loader, abrController } = Hls.DefaultConfig ?? {};

    return {
      abrBandWidthFactor: BANDWIDTH_SHARE_TO_STAY,
      abrEwmaFastVoD: 3,
      abrEwmaSlowVoD: 4,
      ...(loader
        ? { loader: createWarmLoader(loader, this._seekPrefetch.entries) }
        : {}),
      ...(abrController
        ? {
            abrController: createFamilyAbrController(
              abrController,
              this._variants,
              Hls.Events.BUFFER_FLUSHING,
              (instance) => instance === this.hls && this._pickedLevel === undefined,
              (decision) => this.emit('stream:level-considered', decision),
            ),
          }
        : {}),
    };
  }

  private disconnectNetwork: (() => void) | undefined;

  private _watchConnection(stream: HlsInstance): void {
    const connection = Reflect.get(navigator, 'connection');

    if (!(connection instanceof EventTarget)) return;

    let route = Reflect.get(connection, 'type');

    const changed = (): void => {
      const current = Reflect.get(connection, 'type');

      if (current === route || this.hls !== stream) return;

      route = current;
      this._lastBandwidth = undefined;

      const downlink = Reflect.get(connection, 'downlink');
      const bitsPerMegabit = 1_000_000;

      if (typeof downlink === 'number' && downlink > 0) {
        stream.bandwidthEstimate = downlink * bitsPerMegabit;
      } else if (stream.abrEwmaDefaultEstimate) {
        stream.bandwidthEstimate = stream.abrEwmaDefaultEstimate;
      }
    };

    connection.addEventListener('change', changed);
    this.disconnectNetwork = () => connection.removeEventListener('change', changed);
  }

  private _destroyHls(): void {
    this.disconnectNetwork?.();
    this.disconnectNetwork = undefined;
    this.finalPictureEnd = undefined;
    this.aligningStart = false;

    if (!this.hls) return;

    this._lastLevels = undefined;
    this._lastBandwidth = this._bandwidth();
    const outgoing = this.hls;

    this.hls = undefined;
    this.hlsInstance = undefined;
    destroyHlsInstance(outgoing);
  }

  /** Measured on this connection, by this hls.js instance or the one before it. */
  private _bandwidth(): number | undefined {
    return (this.hls && measuredBandwidth(this.hls)) ?? this._lastBandwidth;
  }

  private async _startOnBestVariant(
    hls: HlsInstance,
    warmedLevelUrl: string | undefined,
  ): Promise<void> {
    // Drop bad variants before matching levels and starting the first request.
    for (let i = hls.levels.length - 1; i >= 0 && hls.levels.length > 1; i--) {
      if (malformedResolution(hls.levels[i]?.attrs)) {
        hls.removeLevel(i);
      }
    }

    this._offered?.match(hls.levels);
    await this._prepareLevels(hls);

    // A source that the screen refuses loads nothing.
    if (this.hls !== hls || this._isScreenRefused) return;

    if (!this._switch && !this._offered) {
      refusedLevels(this._judgedLevels()).forEach((refused) => {
        this.emit('source:refused', refused);
      });
    }

    // The warmed level has its playlist and segments in memory.
    const warmedLevel = warmedLevelUrl
      ? hls.levels.findIndex((level) => level.uri === warmedLevelUrl)
      : -1;
    const bandwidth = this._bandwidth() ?? hls.bandwidthEstimate ?? 0;
    const startLevel = this._variants.startLevel(warmedLevel, hls, bandwidth) ?? warmedLevel;

    if (startLevel >= 0 && hls.autoLevelEnabled !== false) {
      hls.startLevel = startLevel;
    }

    this._holdPick(hls);

    // hls.js reads this again when the media element is attached anew.
    hls.config.autoStartLoad = true;
    hls.startLoad(openingPosition(hls, hls.config.startPosition));
  }

  /** The versions of an offer that this url holds; without an offer the levels are the versions. */
  private _offered: OfferedVersions | undefined;
  private _pickedLevel: number | undefined;

  /** A new hls.js instance does not know what the viewer picked. */
  private _holdPick(hls: HlsInstance): void {
    this._dropRefusedPick(hls);

    if (this._pickedLevel === undefined) return;

    hls.startLevel = this._pickedLevel;
    hls.loadLevel = this._pickedLevel;
  }

  /** A refused level is no pick: automatic quality takes over, and the player hears it. */
  private _dropRefusedPick(hls: HlsInstance): void {
    const level = this._pickedLevel;

    if (level === undefined || !this._variants.isRefused(hls.levels[level])) return;

    this._pickedLevel = undefined;
    hls.nextLevel = -1;
    this.emit('quality:failed', { level });
  }

  setOpenVersions(versions: ReadonlyArray<SourceVersion>): void {
    if (!this._offered) return;

    this._offered.open(versions);
    this._variants.askAgain();

    if (this.hls) {
      this._dropRefusedPick(this.hls);
      void this._prepareLevels(this.hls);
    }
  }

  playingVersion(): string | undefined {
    return this._versionAt(this.currentLevel())?.id;
  }

  private _versionAt(level: number): SourceVersion | undefined {
    return this._offered?.versionOf(this.hls?.levels[level]);
  }

  private _activeEvents(stream: HlsInstance): HlsInstance['on'] {
    return (event, handle) => stream.on(event, (name, data) => {
      if (this.hls === stream) {
        handle(name, data);
      }
    });
  }

  private _wireHls(Hls: HlsConstructor, hlsInstance: HlsInstance, warmedLevelUrl: string | undefined): void {
    const on = this._activeEvents(hlsInstance);

    this._watchConnection(hlsInstance);

    on(Hls.Events.MANIFEST_PARSED, () => {
      performance.mark('nm:backend:manifest-parsed');
      this._emitAudioTracks();
      void this._startOnBestVariant(hlsInstance, warmedLevelUrl);
    });

    on(Hls.Events.FRAG_PARSED, (_event, data: FragParsedData) => {
      if (data?.frag?.type === 'main') {
        finishCaptionFragment(hlsInstance, data.frag.end);
      }
    });

    on(Hls.Events.BUFFER_APPENDED, (_event, data) => {
      if (data?.frag?.byteRangeEndOffset) {
        this.alignFirstRange(hlsInstance);
      }

      if (data?.type === 'audiovideo') {
        drainCaptionCache(hlsInstance);
      }
    });

    // hls.js adds its bandwidth sample on this event, before this listener runs.
    on(Hls.Events.FRAG_BUFFERED, (_event, data: FragBufferedData) => {
      if (data?.frag?.type === 'main') {
        if (data.frag.endList) {
          this.finalPictureEnd = data.frag.elementaryStreams?.video?.endPTS;
        }

        this._recovery.placed(data.frag);
      }

      this._variants.moveUp(hlsInstance, this._screen());
    });

    on(Hls.Events.LEVEL_LOADED, (_event, data: LevelLoadedData) => {
      this._recovery.listed(data?.details?.fragments ?? []);
      const live = Boolean(data?.details?.live);

      this._setLive(live);

      if (live) {
        const start = data.details.fragments?.[0]?.start;

        if (start !== undefined && start !== this._liveStart) {
          this._liveStart = start;
          pruneCaptions(this.element.textTracks, start);
        }

        const frozen = data.details.misses >= FROZEN_REFRESHES &&
          data.level === hlsInstance.currentLevel;

        if (frozen && hlsInstance.levels.length > 1) {
          moveToLevel(hlsInstance, (data.level + 1) % hlsInstance.levels.length);
        }

        hlsInstance.config.maxBufferLength = this._liveSync.forwardBuffer ?? DEFAULT_LIVE_FORWARD_BUFFER;
      }
    });

    on(Hls.Events.AUDIO_TRACKS_UPDATED, () => {
      this._emitAudioTracks();
    });

    // The payload id is manifest-wide; `audioTrack` is the index setAudioTrack takes.
    on(Hls.Events.AUDIO_TRACK_SWITCHED, () => {
      this.emit('audio-track-switched', { index: hlsInstance.audioTrack });
    });
  }

  private finalPictureEnd: number | undefined;
  private aligningStart = false;

  private alignFirstRange(stream: HlsInstance): void {
    const { buffered, currentTime } = this.element;

    const opening = !this.aligningStart && currentTime === 0 && buffered.length > 0;

    if (!opening) return;

    if (stream.config.startPosition !== -1 || this.isLive()) return;

    const first = buffered.start(0);

    if (first <= 0) return;

    // Let the seek to the first picture settle before the next range can be canceled.
    this.aligningStart = true;
    stream.pauseBuffering?.();
    this.element.currentTime = first;
  }

  private _textTrackWatch: { list: TextTrackList; handler: () => void } | undefined;

  /** Report a track the element gains or loses after load; the list is read once at load otherwise. */
  private _watchTextTracks(): void {
    if (this._textTrackWatch) {
      this._textTrackWatch.list.removeEventListener('addtrack', this._textTrackWatch.handler);
      this._textTrackWatch.list.removeEventListener('removetrack', this._textTrackWatch.handler);
      this._textTrackWatch = undefined;
    }

    const list = this.element.textTracks;

    if (typeof list?.addEventListener !== 'function') return;

    const handler = (): void => this.emit('subtitleTracks', { tracks: this.subtitleTracks() });

    list.addEventListener('addtrack', handler);
    list.addEventListener('removetrack', handler);

    this._textTrackWatch = {
      list,
      handler,
    };
  }

  private readonly _recovery = new HlsFaultRecovery({
    element: () => this.element,
    hls: () => this.hls,
    url: () => this.currentUrl ?? '',
    isLoading: () => this._state === 'loading',
    isGrowing: () => this.isLive(),
    lowerLevel: (level) => {
      if (this.hls) {
        moveToLevel(this.hls, level - 1);
      }
    },
    openAgain: () => this._openAtViewer(),
    escalate: (code, reason, message) => {
      this.hls?.stopLoad();
      this._escalateHlsError(code, message, { reason });
      this._isEndedByRecovery = true;
    },
    hold: () => this.element.pause(),
    warn: (error) => this.emit('warning', { error }),
    retrying: (details, attempt, maxAttempts) => {
      this._recoveringFromOutage = true;

      this.emit('stream:recovering', {
        details,
        attempt,
        maxAttempts,
      });
    },
  });

  private _fetch: FaultRecoveryOptions['fetch'];
  private _decodeEvent: Event | undefined;
  private readonly _plainFault = new PlainFileFault({
    element: () => this.element,
    url: () => this.currentUrl ?? '',
    limits: () => this._recovery.limits(),
    fetch: () => this._fetch ?? globalThis.fetch,
    isOffered: () => this._offered !== undefined,
    isPlayWanted: () => this._restart.isPlayWanted,
    end: (reason, part, wasPlaying) => {
      if (reason === 'measured_decode_error') {
        this._failSource({
          reason,
          atSeconds: this.element.currentTime,
          ...(part === 'sound_decoder' || part === 'video_decoder'
            ? { part }
            : {}),
        });
      }

      this._hadError = true;
      this._state = 'error';

      this._stop(new MediaFormatError({
        code: 'core:media/decode-fatal-all',
        scope: {
          kind: 'backend',
          id: 'html5',
        },
        message: 'This file does not play to its end here.',
        reason,
        ...(part === undefined
          ? {}
          : { part }),
      }), { wasPlaying });

      if (this._decodeEvent) {
        this.emit('error', this._decodeEvent);
      }
    },
    warn: (part) => this.emit('warning', {
      error: new MediaFormatError({
        code: 'core:media/decode-skip',
        severity: 'warning',
        scope: {
          kind: 'backend',
          id: 'html5',
        },
        message: 'A damaged stretch is skipped.',
        reason: 'measured_decode_error',
        ...(part === undefined
          ? {}
          : { part }),
      }),
    }),
  });

  setFaultRecovery(options: FaultRecoveryOptions): void {
    this._recovery.configure(options);
    this._fetch = options.fetch;
  }

  private _liveSync: LiveSyncOptions = {};
  /** The speed the viewer chose; hls.js catch-up may move the element's own rate off it while live. */
  private _viewerRate = 1;

  setLiveSync(options: LiveSyncOptions): void {
    this._liveSync = options;

    if (this.hls) {
      this.playbackRate(this._viewerRate);
    }
  }

  private _preferHlsJs = false;

  setPreferHlsJs(prefer: boolean): void {
    this._preferHlsJs = prefer;
  }

  setStartBitrateLimit(bitsPerSecond: number | undefined): void {
    this._variants.setStartBitrateLimit(bitsPerSecond);
  }

  private _codecOrder: Pick<VariantPane, 'codecOrder'> = {};

  setVideoCodecOrder(codecOrder: ReadonlyArray<VideoCodec> | undefined): void {
    this._codecOrder = codecOrder
      ? { codecOrder }
      : {};
  }

  private _stopHostWatch: (() => void) | undefined;

  setHostState(host: HostState): void {
    this._stopHostWatch?.();
    this._variants.setHostState(host);

    this._stopHostWatch = host.onChange(() => {
      if (this.hls) {
        void this._prepareLevels(this.hls);
      }
    });
  }

  /** The element's own HLS, unless hls.js is preferred and MediaSource lets it run. */
  private _useNativeHls(): boolean {
    return playsNativeHls(this.element, this._preferHlsJs);
  }

  private _maxCatchUpRate(): number {
    return this._liveSync.maxCatchUpRate ?? DEFAULT_MAX_CATCH_UP_RATE;
  }

  override playbackRate(): number;
  override playbackRate(rate: number): void;
  override playbackRate(rate?: number): number | void {
    if (rate === undefined) {
      return this._live
        ? this._viewerRate
        : super.playbackRate();
    }

    this._viewerRate = rate;
    super.playbackRate(rate);

    // hls.js resets the element's rate to 1 whenever it is not catching up, so it must stand down while the viewer picks a speed.
    if (this.hls) {
      this.hls.config.maxLiveSyncPlaybackRate = rate === 1
        ? this._maxCatchUpRate()
        : 1;
    }
  }

  private _live = false;

  isLive(): boolean {
    return this._live || (!this.hls && this.element.duration === Number.POSITIVE_INFINITY);
  }

  private _setLive(live: boolean): void {
    if (live === this._live) return;

    this._live = live;
    this.emit('live', { live });
  }

  private readonly _warmCache = new HlsWarmCache();

  async warm(url: string, opts?: { segments?: number }): Promise<void> {
    if (!isHls(url) || this._useNativeHls()) return;

    const playingHeight = this.hls?.levels[this.currentLevel()]?.height;

    await this._warmCache.warm(url, {
      segments: opts?.segments ?? 3,
      ...(playingHeight !== undefined
        ? { preferredHeight: playingHeight }
        : {}),
      maxBytes: WARM_MAX_BYTES,
      ...(this._authHeaderProvider
        ? { authHeader: this._authHeaderProvider }
        : {}),
    });
  }

  cancelWarm(): void {
    this._warmCache.cancel();
  }

  private _seekPrefetch = new SeekPrefetch();

  async prefetchAt(seconds: number, opts?: { seconds?: number }): Promise<void> {
    const hls = this.hls;

    if (!hls) return;

    const video = hls.levels[this.currentLevel()]?.details?.fragments;
    const audio = hls.audioTracks[hls.audioTrack]?.details?.fragments;
    const streams = [video, audio].filter((frags): frags is PrefetchFragment[] => Array.isArray(frags));

    await this._seekPrefetch.prefetch(streams, seconds, {
      seconds: opts?.seconds ?? 10,
      ...(this._authHeaderProvider
        ? { authHeader: this._authHeaderProvider }
        : {}),
    });
  }

  private _standbyEnabled = false;
  private _hlsCtor: HlsConstructor | undefined;
  private _standby: StandbyDecoder<HlsInstance> | undefined;

  setStandbyDecoder(enabled: boolean): void {
    this._standbyEnabled = enabled;

    if (!enabled) {
      this._standby?.dispose();
      this._standby = undefined;
    }
  }

  // Held bytes still decode from the segment keyframe before the first frame shows,
  // so only a decoded standby frame counts (KMP prerollAt).
  isPrerolled(seconds: number): boolean {
    return this._standby?.isReady(this.currentUrl, seconds) ?? false;
  }

  /** Whether a swap can carry this playback over: a plain hls.js VOD on an element the backend created. */
  private _canStandby(): boolean {
    return this._standbyEnabled &&
      this.ownsElement &&
      this.hls !== undefined &&
      this._hlsCtor !== undefined &&
      !this._live &&
      !this._customSource &&
      this._sourceNode === undefined &&
      !this.element.mediaKeys;
  }

  async prerollAt(seconds: number): Promise<void> {
    const url = this.currentUrl;
    const Hls = this._hlsCtor;

    if (!url || !Hls || !this._canStandby()) return;

    this._standby ??= new StandbyDecoder<HlsInstance>({
      errorEvent: Hls.Events.ERROR,
      createElement: () => this._createStandbyElement(),
      route: (element) => this.routeSecondary(element),
      createHls: (startPosition) => this._createStandbyHls(Hls, startPosition),
    });

    await this._standby.prepare(url, seconds);
  }

  protected override secondaryElement(): HTMLVideoElement | undefined {
    return this._standby?.element;
  }

  private _createStandbyElement(): HTMLVideoElement {
    const standby = this.element.ownerDocument.createElement('video');

    standby.playsInline = this.element.playsInline;

    standby.muted = true;
    standby.preload = 'auto';
    standby.preservesPitch = true;
    standby.style.display = 'none';
    this.element.after(standby);

    return standby;
  }

  private _createStandbyHls(Hls: HlsConstructor, startPosition: number): HlsInstance {
    const playingLevel = this.currentLevel();

    return new Hls({
      ...this._hlsControllers(Hls),
      ...(playingLevel >= 0
        ? { startLevel: playingLevel }
        : {}),
      autoStartLoad: true,
      enableWorker: true,
      maxBufferLength: STANDBY_BUFFER_SECONDS,
      startPosition,
      xhrSetup: createAuthorizationXhrSetup(this._authHeaderProvider),
    });
  }

  override currentTime(): number;
  override currentTime(seconds: number): void;
  override currentTime(seconds?: number): number | void {
    if (seconds === undefined)
      return this._switch?.seconds ?? super.currentTime();

    this._restart.drop();

    if (this._switch) {
      this._switch.seconds = seconds;

      if (this.hls) {
        this.hls.config.startPosition = seconds;
      }

      return;
    }

    if (this.isLive()) {
      const ranges = this.element.seekable;

      if (ranges.length && seconds >= ranges.end(ranges.length - 1)) {
        const edge = ranges.end(ranges.length - 1);
        const sync = this.hls?.liveSyncPosition;

        seconds = typeof sync === 'number' && sync >= ranges.start(0)
          ? Math.min(sync, edge)
          : edge;
      }
    }

    if (this.finalPictureEnd && this.element.paused && seconds >= this.finalPictureEnd) {
      const millisecond = 0.001;

      seconds = Math.max(0, this.finalPictureEnd - millisecond);
    }

    if (this.isPrerolled(seconds) && this._swapToStandby(seconds)) return;

    super.currentTime(seconds);
  }

  /** Make the decoded standby the media element; the old element and its hls.js go away. */
  private _swapToStandby(seconds: number): boolean {
    const handOver = this._standby?.take();
    const Hls = this._hlsCtor;

    if (!handOver || !Hls)
      return false;

    const old = this.element;
    const wasPlaying = !old.paused && !old.ended;
    const next = handOver.element;

    for (const { name, value } of Array.from(old.attributes)) {
      if (name !== 'src') {
        next.setAttribute(name, value);
      }
    }

    next.volume = old.volume;
    next.muted = old.muted;
    next.playbackRate = old.playbackRate;
    next.preservesPitch = old.preservesPitch;
    next.style.cssText = old.style.cssText;

    this.detachDomBridges(old);
    this.detachActiveTextTrack();
    old.pause();
    old.before(next);

    this._destroyHls();

    resetMediaElement(old);
    Html5VideoBackend._owners.delete(old);
    old.remove();

    this.element = next;
    Html5VideoBackend._owners.set(next, this);
    Html5VideoBackend._created.add(next);
    this.hls = handOver.hls;
    this.hlsInstance = handOver.hls;
    this.wireElementEvents();
    this._teardownPaneResizeObserver();
    this._wirePaneResizeObserver();
    this._watchTextTracks();
    this._wireHls(Hls, handOver.hls, undefined);
    this._attachHlsErrorHandler(Hls, this.currentUrl ?? '');
    this._attachHlsLevelSwitchedHandler(Hls);
    this._holdPick(handOver.hls);
    void this._prepareLevels(handOver.hls);
    this._emitAudioTracks();
    this.emit('elementswap', { element: next });

    // A seek to where the standby already sits would flush the decoded frame and decode again.
    if (Math.abs(next.currentTime - seconds) > STANDBY_LANDED_SECONDS) {
      next.currentTime = seconds;
    }

    if (wasPlaying) {
      void this.play();
    }

    return true;
  }

  unload(): void {
    this.abortLoad();
    this._openingPieces.length = 0;
    this._switch = undefined;
    this._restart.forget();
    this._recovery.forget();
    this._standby?.dispose();
    this._seekPrefetch.clear();
    this._state = 'idle';
    this._ended = false;
    this._isOpen = false;
    this._sampler.stop();
    this._resetRecoveryState();
    // Drop any active subtitle textTrack listener — the new source
    // will repopulate `textTracks` and consumers will pick a track
    // again via `setSubtitleTrack`.
    this.detachActiveTextTrack();

    const hadStream = Boolean(this.hls);

    this._destroyHls();
    this._destroyCustomSource();

    if (Html5VideoBackend._owners.get(this.element) === this) {
      Html5VideoBackend._owners.delete(this.element);

      // HLS detach already calls load(). A second load cancels the queued clock reset.
      if (!hadStream || this.element.hasAttribute('src')) {
        resetMediaElement(this.element);
      }
    }

    this.currentUrl = undefined;
    this.emitEmptySubtitleCue();
    this.emit('waiting');
  }

  dispose(): void {
    this._warmCache.cancel();
    this._stopHostWatch?.();

    if (this._retryTimer !== undefined) {
      clearTimeout(this._retryTimer);
      this._retryTimer = undefined;
    }

    this._teardownHdrMatchMedia();
    this._teardownPaneResizeObserver();
    this._teardownAudioGraph();
    this.unload();
    this.detachDomBridges(this.element);

    const mayRemove = this.ownsElement && !Html5VideoBackend._owners.has(this.element);

    if (mayRemove && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
  }

  private _teardownAudioGraph(): void {
    try { this._sourceNode?.disconnect(); } catch { /* defensive */ }

    try { this._analyserNode?.disconnect(); } catch { /* defensive */ }

    try { this._outputGain?.disconnect(); } catch { /* defensive */ }

    this._sourceNode = undefined;
    this._analyserNode = undefined;
    this._outputGain = undefined;
    this._sourceCtx = undefined;
  }

  // ── Transport, time, volume — inherited from MediaElementBackend ──
  // play / pause / stop / currentTime / duration / bufferedRanges / seekable /
  // playbackRate / volume / mute / unmute / captureStream / setSinkId /
  // getSinkId / mediaKeys / setMediaKeys / mediaElement / pauseLoader /
  // resumeLoader / loaderState / setAuthHeaderProvider

  private _streamResolver?: StreamResolver;
  private _customSource?: IStreamSource | undefined;

  private _destroyCustomSource(): void {
    this._customSource?.destroy();
    this._customSource = undefined;
  }

  /**
   * Wire the lookup that asks the player's stream registry for a consumer's
   * factory. Without it the backend keeps its own HLS and progressive handling
   * and a registered factory is never consulted.
   */
  setStreamResolver(resolver: StreamResolver): void {
    this._streamResolver = resolver;
  }

  // ── Time / position (video-specific: buffered uses currentTime walk) ──

  buffered(): number {
    const ranges = this.element.buffered;
    const currentTime = this.element.currentTime;

    for (let i = 0; i < ranges.length; i += 1) {
      if (currentTime >= ranges.start(i) && currentTime <= ranges.end(i))
        return ranges.end(i);
    }

    if (ranges.length === 0)
      return 0;

    // Past every range → clamp to the buffered max; in a gap or before the
    // first range → nothing is buffered ahead of the playhead.
    const lastEnd = ranges.end(ranges.length - 1);

    return currentTime > lastEnd
      ? lastEnd
      : currentTime;
  }

  // ── Video-specific ──

  videoWidth(): number {
    return this.element.videoWidth;
  }

  videoHeight(): number {
    return this.element.videoHeight;
  }

  audioTracks(): AudioTrack[] {
    // HLS-managed sources: hls.audioTracks gives language + name.
    if (this.hls?.audioTracks?.length) {
      return this.hls.audioTracks.map((track, index) => {
        const channels = track.channels && Number.parseInt(track.channels, 10);
        const maxChannels = this._sourceCtx?.destination.maxChannelCount;

        return {
          id: `audio-${index}`,
          ...(typeof track.lang === 'string'
            ? { language: track.lang }
            : {}),
          label: track.name ?? `Track ${index + 1}`,
          default: track.default === true,
          ...(channels && { channels }),
          ...(maxChannels && { maxChannels }),
          ...audioFacts(track, this._versionAt(this.currentLevel())),
          ...(track.characteristics && { characteristics: track.characteristics }),
        };
      });
    }

    // Native: HTMLMediaElement.audioTracks. Measured absent in Chrome 152,
    // Edge 152 and bundled Chromium, so this branch is Safari in practice
    // and yields [] elsewhere; the HLS path above is what fills the list.
    const nativeTracks = (this.element as unknown as {
      audioTracks?: {
        length: number;
        [k: number]: {
          id: string;
          language: string;
          label: string;
          enabled: boolean;
        };
      };
    }).audioTracks;

    if (nativeTracks && nativeTracks.length > 0) {
      const out: AudioTrack[] = [];

      for (let i = 0; i < nativeTracks.length; i++) {
        const track = nativeTracks[i]!;

        out.push({
          id: track.id || `audio-${i}`,
          ...(track.language
            ? { language: track.language }
            : {}),
          label: track.label || `Track ${i + 1}`,
          default: track.enabled,
        });
      }

      return out;
    }

    return [];
  }

  override play(): Promise<void> {
    if (this._live && this.element.currentTime < this._liveStart) {
      this.element.currentTime = this.hls?.liveSyncPosition ?? this._liveStart;
    }

    if (!this._switch)
      return super.play();

    this._switch.isPlaying = true;

    return Promise.resolve();
  }

  override hasSource(): boolean {
    return super.hasSource() || (this.isLive() && this.element.seekable.length > 0);
  }

  override pause(): void {
    // An element the browser already paused tells no second pause.
    this._restart.wantPlay(false);

    if (this._switch) {
      this._switch.isPlaying = false;
    }

    super.pause();
  }

  setAudioTrack(idx: number): void {
    if (this._switch) {
      this._switch.audioTrack = idx;

      return;
    }

    if (this.hls && typeof idx === 'number') {
      // hls.js fires no switch event for the track it already plays.
      if (this.hls.audioTrack === idx) {
        this.emit('audio-track-switched', { index: idx });

        return;
      }

      this.hls.audioTrack = idx;

      return;
    }

    const nativeTracks = (this.element as unknown as { audioTracks?: { length: number; [k: number]: { enabled: boolean } } } /* non-standard HTMLMediaElement.audioTracks, absent from lib.dom */).audioTracks;

    if (nativeTracks) {
      for (let i = 0; i < nativeTracks.length; i++) {
        nativeTracks[i]!.enabled = i === idx;
      }
    }

    this.emit('audio-track-switched', { index: idx });
  }

  subtitleTracks(): SubtitleTrack[] {
    if (this.hls?.subtitleTracks?.length) {
      return this.hls.subtitleTracks.map((hlsSubtitleTrack, index) => ({
        id: `subtitle-${index}`,
        ...(typeof hlsSubtitleTrack.lang === 'string'
          ? { language: hlsSubtitleTrack.lang }
          : {}),
        label: hlsSubtitleTrack.name ?? `Subtitles ${index + 1}`,
        kind: 'subtitles' as const,
        url: hlsSubtitleTrack.url ?? '',
        ...(hlsSubtitleTrack.forced !== undefined
          ? { forced: hlsSubtitleTrack.forced }
          : {}),
        ...(hlsSubtitleTrack.url
          ? { format: buildResolvedUrl(hlsSubtitleTrack.url, hlsSubtitleTrack.url).ext }
          : {}),
        default: hlsSubtitleTrack.default === true,
      }));
    }

    const tt = this.element.textTracks;

    if (!tt || tt.length === 0)
      return [];

    const out: SubtitleTrack[] = [];

    for (let i = 0; i < tt.length; i++) {
      const track = tt[i]!;

      if (track.kind !== 'subtitles' && track.kind !== 'captions') continue;

      out.push({
        id: track.id || `subtitle-${i}`,
        ...(track.language
          ? { language: track.language }
          : {}),
        label: track.label || `Subtitles ${i + 1}`,
        kind: track.kind === 'captions'
          ? 'captions'
          : 'subtitles',
        url: '',
        default: track.mode === 'showing',
      });
    }

    return out;
  }

  setSubtitleTrack(idx: number | null): void {
    if (this._switch) {
      this._switch.subtitleTrack = idx;

      return;
    }

    // Detach any previous track listener regardless of new selection;
    // switching tracks (or to "off") must release the prior cuechange
    // hook so it doesn't keep emitting stale cues.
    this.detachActiveTextTrack();

    // Tell HLS.js which subtitle track to demux. `-1` disables the
    // HLS subtitle pipeline entirely (cues stop being fed into the
    // element's textTrack list).
    if (this.hls) {
      this.hls.subtitleTrack = idx ?? -1;
    }

    if (idx === null || idx < 0) {
      this.disableAllSubtitleTextTracks();
      this.emitEmptySubtitleCue();

      return;
    }

    // Resolve the matching `TextTrack`. For native HLS, HLS.js
    // drives `track.mode` — but we want the browser NOT to paint
    // natively (renderers consume `subtitleCue` events) so we hold
    // the active track at `mode: 'hidden'` (cues fire `cuechange`,
    // browser doesn't paint), and disable the rest.
    const target = this.resolveSubtitleTextTrack(idx);
    const tt = this.element.textTracks;

    if (tt) {
      for (let i = 0; i < tt.length; i++) {
        const track = tt[i]!;

        if (track.kind !== 'subtitles' && track.kind !== 'captions') continue;

        track.mode = track === target
          ? 'hidden'
          : 'disabled';
      }
    }

    if (!target) {
      // Track requested but no matching textTrack yet (HLS.js may
      // still be parsing the WebVTT manifest). Emit empty for now;
      // the cuechange listener will fire once cues arrive.
      this.emitEmptySubtitleCue();

      return;
    }

    let previous: TextTrackCue[] = [];

    const handler = (): void => {
      previous = Array.from(target.activeCues ?? []);
      this.emitActiveCues(target);
    };

    const refresh = (): void => {
      if (this.element.seeking || this._ended) return;

      const current = target.activeCues;

      if (current?.length !== previous.length || previous.some((cue, i) => current[i] !== cue)) {
        handler();
      }
    };

    const clearExpired = () => {
      const time = this.element.currentTime;
      const cues = Array.from(target.activeCues ?? []);

      if (!cues.some((cue) => cue.startTime <= time && time < cue.endTime)) {
        this.emitEmptySubtitleCue();
      }
    };

    target.addEventListener('cuechange', handler);
    this.element.addEventListener('timeupdate', refresh);
    this.element.addEventListener('seeking', clearExpired);

    this.cueChangeHandler = () => {
      target.removeEventListener('cuechange', handler);
      this.element.removeEventListener('timeupdate', refresh);
      this.element.removeEventListener('seeking', clearExpired);
    };

    // Paint the cues that are already active at this moment (cuechange
    // won't fire again until the next boundary).
    handler();
  }

  /**
   * Match the kit-facing subtitle index back to the underlying
   * `TextTrack` instance.
   *
   * For HLS-managed tracks (`hls.subtitleTracks[idx]`), match against
   * `element.textTracks` by `language + label`. The catch: HLS streams
   * with CEA-608 / CEA-708 closed captions embedded in the MPEG-TS
   * video (e.g. Apple's bipbop-advanced) get auto-extracted by HLS.js
   * into a `kind: 'captions'` track that often shares the same
   * `language` and `label` as the WebVTT subtitle track.  Match-by-
   * lang+label alone ambiguously picks the FIRST one — usually the
   * CEA captions, which are NOT the same as the WebVTT track the
   * user selected.  Prefer `kind: 'subtitles'` (WebVTT) over
   * `kind: 'captions'` (CEA) when both match.
   *
   * Native (non-HLS) sources index the textTrack list directly.
   */
  private resolveSubtitleTextTrack(idx: number): TextTrack | null {
    const tt = this.element.textTracks;

    if (!tt || tt.length === 0)
      return null;

    if (this.hls?.subtitleTracks?.[idx]) {
      const want = this.hls.subtitleTracks[idx];
      let captionsFallback: TextTrack | null = null;

      for (let i = 0; i < tt.length; i++) {
        const track = tt[i]!;

        if (track.kind !== 'subtitles' && track.kind !== 'captions') continue;

        const langOk = !want.lang || track.language === want.lang;
        const labelOk = !want.name || track.label === want.name;

        if (!langOk || !labelOk) continue;

        if (track.kind === 'subtitles')
          return track;

        if (!captionsFallback) {
          captionsFallback = track;
        }
      }

      return captionsFallback;
    }

    // Native: walk subtitle/caption tracks in order and pick the Nth.
    let nth = -1;

    for (let i = 0; i < tt.length; i++) {
      const track = tt[i]!;

      if (track.kind !== 'subtitles' && track.kind !== 'captions') continue;

      nth++;

      if (nth === idx)
        return track;
    }

    return null;
  }

  private disableAllSubtitleTextTracks(): void {
    const tt = this.element.textTracks;

    if (!tt) return;

    for (let i = 0; i < tt.length; i++) {
      const track = tt[i]!;

      if (track.kind === 'subtitles' || track.kind === 'captions') {
        track.mode = 'disabled';
      }
    }
  }

  private detachActiveTextTrack(): void {
    const fn = this.cueChangeHandler;

    this.cueChangeHandler = null;

    if (fn) {
      fn();
    }
  }

  /**
   * Read the active cues off a `TextTrack` and emit them through the
   * backend's `subtitleCue` channel. Each `VTTCue` is normalised into
   * the backend-agnostic `SubtitleCue` shape so renderers don't have
   * to know whether the source was an HLS-fed VTT or a native track.
   */
  private emitEmptySubtitleCue(): void {
    const change: SubtitleCueChange = {
      cues: [],
    };

    this.emit('subtitleCue', change);
  }

  private emitActiveCues(tt: TextTrack): void {
    const active = tt.activeCues;
    const rows: VTTCue[] = [];

    if (active && active.length > 0) {
      for (let i = 0; i < active.length; i++) {
        rows.push(active[i] as VTTCue);
      }
    }

    // CEA-608/708 gives one cue per screen row at its grid position; a viewer reads them as one block at the bottom.
    const cues = tt.kind === 'captions'
      ? mergeCaptionRows(rows)
      : rows.map(normaliseVttCue);
    const change: SubtitleCueChange = {
      cues,
      ...(tt.language
        ? { language: tt.language }
        : {}),
    };

    this.emit('subtitleCue', change);
  }

  qualityLevels(): QualityLevel[];
  qualityLevels(opts: { includeUnsupported: true }): QualityLevel[];
  qualityLevels(opts?: { includeUnsupported?: true }): QualityLevel[] {
    if (!this.hls?.levels?.length)
      return [];

    type QL = QualityLevel & { supported: boolean };

    const all: QL[] = this.hls.levels.map((level, index) => {
      const refusal = this._variants.refusal(level);

      return {
        ...toQualityLevel(level, index),
        supported: !this._variants.isRefused(level),
        ...(refusal
          ? { refusal }
          : {}),
      };
    });

    if (opts?.includeUnsupported)
      return all;

    return all.filter((level) => level.supported);
  }

  private async _probeCodecCapabilities(): Promise<void> {
    await this._variants.ask(this.hls?.levels ?? []);
  }

  setQuality(idx: number | 'auto'): void {
    if (idx === this._pickedLevel) return;

    this._pickedLevel = idx === 'auto'
      ? undefined
      : idx;

    if (!this.hls) return;

    this._dropRefusedPick(this.hls);

    // currentLevel would flush the whole buffer and stall; nextLevel switches at the next fragment.
    this.hls.nextLevel = this._pickedLevel ?? -1;
  }

  currentLevel(): number {
    if (!this.hls)
      return -1;

    // hls.currentLevel returns the variant being played. It can be -1 in
    // the brief window between manifest parse and the first fragment
    // landing; loadLevel is populated earlier (it's the level being
    // fetched right now) so it covers the gap.
    const current = this.hls.currentLevel;

    if (current >= 0)
      return current;

    const loading = this.hls.loadLevel;

    return typeof loading === 'number'
      ? loading
      : -1;
  }

  /**
   * Live throughput estimate in bits per second, read straight off the
   * active hls.js instance's own EWMA estimator. `0` when no HLS instance
   * is bound (native/progressive playback, or before `load()` has attached
   * one) — the kit's public `bandwidth()` treats `0` as "no estimate yet",
   * so this never reports a stale or fabricated number.
   */
  bandwidthEstimate(): number {
    return this.hls?.bandwidthEstimate ?? 0;
  }

  measuredBandwidth(): number | undefined {
    return this._bandwidth();
  }

  // ── State ──

  state(): BackendState {
    if (this._hadError)
      return 'error';

    if (!this.currentUrl)
      return 'idle';

    if (this._state === 'loading')
      return 'loading';

    if (!this.element.paused && !this.element.ended)
      return 'playing';

    if (this.element.paused && this.element.readyState >= 2 && !this._ended)
      return 'paused';

    if (this.element.readyState >= 1)
      return 'ready';

    return this._state;
  }

  // ── Capability surface ──
  // captureStream / setSinkId / getSinkId / mediaKeys / setMediaKeys /
  // mediaElement / pauseLoader / resumeLoader / loaderState
  // — all inherited from MediaElementBackend

  outputProtectionState(): 'unrestricted' | 'restricted' | 'unsupported' {
    // Real HDCP probing requires DRM platform-specific keys. Default
    // 'unrestricted' so plugins can probe without throwing; the DRM
    // plugin overrides this once a key system is wired.
    return 'unrestricted';
  }

  // ── Web Audio graph tap ───────────────────────────────────────────────────

  /**
   * Returns the tail of the backend's Web Audio graph (a `GainNode` whose
   * output flows to `ctx.destination` by default). Mirrors
   * `AudioElementBackend.outputNode` exactly. The graph is built lazily on
   * first call so backends that are never tapped pay zero Web Audio cost and
   * the autoplay policy is never triggered ahead of user interaction.
   *
   * `AudioGraphPlugin` disconnects the baseline `outputGain → destination`
   * routing and rewires through its effect chain on `use()`.
   */
  outputNode(ctx: AudioContext): AudioNode {
    this._ensureAudioGraph(ctx);

    return this._outputGain!;
  }

  /**
   * Returns the raw `MediaElementAudioSourceNode` — the pre-volume source —
   * so that `AudioGraphPlugin` can tap the `AnalyserNode` upstream of the
   * volume fader and produce volume-independent spectrum/FFT magnitudes.
   */
  analysisNode(ctx: AudioContext): AudioNode {
    this._ensureAudioGraph(ctx);

    return this._sourceNode!;
  }

  /**
   * Build the minimal Web Audio signal chain lazily:
   * `MediaElementAudioSourceNode → AnalyserNode → GainNode → destination`.
   *
   * Idempotent for the same `ctx`. If called with a different context the old
   * graph is disconnected and rebuilt (the consumer swapped AudioContext).
   * The graph mirrors `AudioElementBackend.ensureSourceGraph` so `AudioGraphPlugin`
   * can treat both backends identically.
   */
  private _ensureAudioGraph(ctx: AudioContext): void {
    if (this._sourceNode && this._sourceCtx === ctx) return;

    if (this._sourceNode && this._sourceCtx !== ctx) {
      try { this._sourceNode.disconnect(); } catch { /* defensive */ }

      try { this._analyserNode?.disconnect(); } catch { /* defensive */ }

      try { this._outputGain?.disconnect(); } catch { /* defensive */ }
    }

    this._sourceCtx = ctx;
    this._sourceNode = ctx.createMediaElementSource(this.element);
    this._analyserNode = ctx.createAnalyser();
    this._outputGain = ctx.createGain();

    this._sourceNode.connect(this._analyserNode);
    this._analyserNode.connect(this._outputGain);

    // Baseline routing: outputGain → destination so audio is audible without
    // any plugin. AudioGraphPlugin disconnects this and re-routes through its
    // effect chain when it takes ownership via outputNode(ctx).
    this._outputGain.connect(ctx.destination);
  }

  // ── Events ──
  // `on`, `off`, `once`, `emit`, `hasListeners` are inherited from
  // `EventEmitter<BackendEventPayload>` — no per-class storage, no
  // per-method casts. The map is generic over the payload map so
  // every call site narrows automatically.

  // ── Internals ──

  /**
   * Wire video-specific DOM events onto the element, tracking each handler
   * in `this.domHandlers` (inherited from `MediaElementBackend`) so
   * `detachDomBridges()` removes them cleanly on dispose.
   *
   * Video adds `resize`, `emptied`, `loadeddata`, and error-code mapping
   * on top of the standard 13 events handled by `attachDomBridgesTo`.
   * Rather than calling the base helper (which would add state-mutation
   * handlers appropriate for the audio path), video wires its own full
   * event set here to keep the custom `ended`/`error` side-effects intact.
   */
  private wireElementEvents(): void {
    const track = (event: keyof HTMLVideoElementEventMap, handler: EventListener): void => {
      this.element.addEventListener(event, handler);

      this.domHandlers.push({
        event,
        handler,
      });
    };

    track('loadstart', (event) =>
      this.emit('loadstart', event));

    track('loadeddata', (event) =>
      this.emit('loadeddata', event));

    track('canplay', (event) =>
      this.emit('canplay', event));

    track('emptied', (event) =>
      this.emit('emptied', event));

    track('play', (event) => {
      this._restart.wantPlay(true);
      this.emit('play', event);
    });

    track('playing', (event) =>
      this.emit('playing', event));

    track('pause', (event) => {
      // With an error on the element it is the browser that paused, not the viewer.
      if (!this.element.error) {
        this._restart.wantPlay(false);
      }

      this.emit('pause', event);
    });

    track('timeupdate', (event) => {
      // Until seeked, the element can still report the position before the latest seek.
      if (this.element.seeking) return;

      if (this._state === 'loading') {
        this._timeWhileLoading = event;

        return;
      }

      this._restart.played(this.element.currentTime);
      this.emit('timeupdate', event);
    });

    track('durationchange', (event) => {
      if (this._state !== 'loading') {
        this.emit('durationchange', event);
      }
    });

    track('waiting', (event) => {
      const stream = this.hls;

      if (stream?.autoLevelEnabled && stream.mainForwardBufferInfo?.len === 0) {
        stream.nextAutoLevel = this._variants.allowedLevel(0, stream.levels, 0);
      }

      this.emit('waiting', event);
    });

    track('stalled', (event) =>
      this.emit('stalled', event));

    track('ratechange', (event) =>
      this.emit('ratechange', event));

    let size: { width: number; height: number } | undefined;

    track('resize', (event) => {
      const { videoWidth: width, videoHeight: height } = this.element;

      if (size && size.width === width && size.height === height) return;

      size = {
        width,
        height,
      };

      this.emit('resize', event);
    });

    track('encrypted', (event) => {
      this._plainFault.encrypted();
      // `MediaKeyMessageEvent` widens to `Event` for the channel —
      // EME consumers cast at the listener if they need the keys.
      this.emit('encrypted', event);
    });

    track('ended', (event) => {
      this._ended = true;
      this.emit('ended', event);
    });

    track('playing', () => {
      this._hasPlayed = true;
      this._sampler.start();
    });

    track('play', () => {
      this._takeUpAgain();
      this._recovery.watch();
    });

    track('pause', () =>
      this._sampler.stop());

    track('seeking', () => {
      if (this.aligningStart) {
        this.aligningStart = false;
        this.hls?.resumeBuffering?.();
      }

      this._sampler.restart();

      if (this._takeUpAgain() && !this.element.paused) {
        this._recovery.watch();
      }
    });

    track('emptied', () =>
      this._sampler.restart());

    track('error', (event) => {
      const mediaErr = this.element.error;
      const isLoading = this._state === 'loading';

      // hls.js hears of a broken decoder only when it appends again, which may be never.
      if (this.hls && !isLoading && mediaErr && mediaErr.code >= 3) {
        this._onMediaError('mediaElementError');

        return;
      }

      // A plain file that stops decoding is looked at first: it says why, and it may well go on.
      if (!this.hls && mediaErr?.code === 3 && this._isOpen) {
        this._decodeEvent = event;
        void this._plainFault.decodeFailed(mediaErr.message ?? '');

        return;
      }

      // A decode error while loading ends the load; an open source was looked at above.
      if (!this.hls && mediaErr?.code === 3) {
        const part = damagedPartOf(mediaErr.message ?? '');

        this._failSource({
          reason: 'measured_decode_error',
          atSeconds: this.element.currentTime,
          ...(part
            ? { part }
            : {}),
        });
      }

      if (!this.hls && mediaErr && !isLoading) {
        this._stop(mediaErr);
      }

      this._hadError = true;
      this._state = 'error';

      if (mediaErr !== null) {
        const code = mediaErr.code;
        // Map MediaError.code → v2 typed error code.
        //   1 MEDIA_ERR_ABORTED   → media/aborted
        //   2 MEDIA_ERR_NETWORK   → media/network
        //   3 MEDIA_ERR_DECODE    → media/decode-fatal-variant (try next rendition)
        //   4 MEDIA_ERR_SRC_NOT_SUPPORTED → media/decode-fatal-all
        let v2Code: string;

        switch (code) {
          case 1:
            v2Code = 'media/aborted';
            break;
          case 2:
            v2Code = 'media/network';
            break;
          case 3:
            v2Code = 'media/decode-fatal-variant';
            break;
          default:
            v2Code = 'media/decode-fatal-all';
            break;
        }

        (event as Event & { mediaErrorCode?: number; v2ErrorCode?: string }).mediaErrorCode = code;
        (event as Event & { mediaErrorCode?: number; v2ErrorCode?: string }).v2ErrorCode = v2Code;
      }

      this.emit('error', event);
    });
  }

  // ── HLS error recovery ──

  /** Reset all recovery counters. Call on successful playback resume or unload. */
  private _resetRecoveryState(): void {
    if (this._retryTimer !== undefined) {
      clearTimeout(this._retryTimer);
      this._retryTimer = undefined;
    }

    this._netRetryCount = 0;
    this._mediaRecoveryStartMs = 0;
    this._sawConnectionFailure = false;
    this._networkErrorEscalated = false;
    this._recoveringFromOutage = false;

    if (this._onlineHandler !== undefined) {
      globalThis.removeEventListener?.('online', this._onlineHandler);
      this._onlineHandler = undefined;
    }
  }

  /**
   * True while the ladder is riding out a source the server stopped serving —
   * see `_recoveringFromOutage`. A consumer probes server reachability on this
   * so its own offline screen rises from the evidence that arrives first.
   */
  get isRecoveringFromOutage(): boolean {
    return this._recoveringFromOutage;
  }

  /**
   * A server that went away is an outage to ride out, not a dead file.
   *
   * Escalating after three tries over seven seconds is what made a host
   * restart read to a viewer as a broken film: the ladder was spent before
   * the server had finished booting. The budget now matches how long a real
   * restart takes, and how many rungs a failure earns depends on what it was
   * — an origin-down status or a refused connection gets all of them, a cold
   * 4xx gets five, because a URL that is genuinely gone answers the same way
   * every time and a viewer should be told so rather than shown a spinner.
   */
  private _rideOutNetworkError(data: NetworkFailure): void {
    const httpStatus = data.response?.code ?? 0;
    // A picked level can fail before it is on screen. A sound piece has no level of its own.
    const level = data.level ?? (data.frag?.type === 'main'
      ? data.frag.level
      : undefined);
    const place = level === undefined
      ? {}
      : { level };

    if (httpStatus === 0) {
      this._sawConnectionFailure = true;
    }

    const limit = sourceOutageRetryLimit(httpStatus, this._sawConnectionFailure);

    // The server answered that this item has no media. Waiting cannot change
    // that, and a consumer can act on it — offer the next item — but only if
    // it is told which failure this was, so it gets its own code rather than
    // the generic network one every outage ends with.
    const definiteCode = this._sawConnectionFailure
      ? undefined
      : definiteFailureCode(httpStatus, this._state === 'loading');

    if (definiteCode) {
      this._recoveringFromOutage = false;

      this._escalateHlsError(definiteCode, `HTTP ${httpStatus}: ${data.details}`, {
        status: httpStatus,
        reason: reasonOfStatus(httpStatus),
      }, place);

      return;
    }

    if (this._netRetryCount >= limit) {
      // The ladder is spent, but a device that gets a route back later
      // still deserves its session rather than a dead error overlay.
      this._watchForConnectivityReturn();
      this._recoveringFromOutage = false;
      this._networkErrorEscalated = true;

      this._escalateHlsError(data.details, `HLS network error after ${limit} retries: ${data.details}`, {
        reason: reasonOfStatus(httpStatus),
      }, place);

      return;
    }

    // An outage on THIS device's side is not evidence that the server is
    // gone, so it must not spend the budget — a two-minute Wi-Fi drop would
    // burn the whole ladder without a single attempt ever having a route to
    // try. Hold at the current rung and let the `online` event take over.
    const deviceOffline = globalThis.navigator?.onLine === false;
    const attempt = this._netRetryCount;

    if (!deviceOffline) {
      this._netRetryCount = attempt + 1;
    }

    this._watchForConnectivityReturn();

    this._recoveringFromOutage = true;

    this.emit('stream:recovering', {
      details: data.details,
      attempt: attempt + 1,
      maxAttempts: limit,
    });

    this._retryTimer = setTimeout(() => {
      this._retryTimer = undefined;

      if (!this.hls) return;

      try { this.hls.startLoad(); } catch { this._escalateHlsError(data.details, `HLS startLoad failed: ${data.details}`, { reason: 'engine_failed' }); }
    }, SOURCE_OUTAGE_BACKOFF_MS[attempt]);
  }

  /**
   * Retries the moment the device has a route again, so an outage longer than
   * the ladder still ends in playback. Without it a Wi-Fi drop that outlasts
   * the budget leaves the session unrecoverable until the viewer reloads.
   */
  private _watchForConnectivityReturn(): void {
    if (this._onlineHandler !== undefined) return;

    this._onlineHandler = () => {
      // A fresh outage deserves the whole ladder: the attempts spent
      // waiting for the network to come back say nothing about whether
      // the server answers now.
      this._netRetryCount = 0;
      this._sawConnectionFailure = false;

      if (this._retryTimer !== undefined) {
        clearTimeout(this._retryTimer);
        this._retryTimer = undefined;
      }

      try { this.hls?.startLoad(); } catch { /* the ladder's next failure reports it; a throw here is not the viewer's problem */ }
    };

    globalThis.addEventListener?.('online', this._onlineHandler);
  }

  /**
   * Escalate a fatal HLS error to a player-level error event.
   *
   * @param details - `HlsErrorData.details` string from hls.js
   * @param message - Human-readable summary for the error payload
   */
  private _escalateHlsError(
    details: string,
    message: string,
    why: Pick<BackendEventPayload['stream:error'], 'status' | 'reason' | 'part' | 'rawCodec'>,
    place?: StoppedPlace,
  ): void {
    const failure = {
      details,
      fatal: true,
      ...why,
    };

    this._hadError = true;
    this._state = 'error';
    this.emit('stream:error', failure);
    const error = hlsFatalError(failure);

    // A refusal while the source opens has no one to stop; its load() tells it.
    if (!this._isOpen && this._isScreenRefused) {
      this._stoppedWhileLoading = error;
    }

    this._stop(error, place);

    // Construct a synthetic error event so the `error` channel stays
    // typed as `Event` (BackendEventPayload contract). Consumers that
    // want the typed PlayerError should listen on `stream:error`.
    const syntheticError = new ErrorEvent('error', { message });

    (syntheticError as ErrorEvent & { hlsDetails?: string }).hlsDetails = details;
    this.emit('error', syntheticError as unknown as Event /* BackendEventPayload['error'] requires Event; ErrorEvent extends Event but emitter overloads narrow to Event */);
  }

  /**
   * Subscribe to `Hls.Events.ERROR` on the current `this.hls` instance.
   * Must be called after every HLS instance creation (including the CEA
   * fallback reload) because hls.js event listeners are per-instance.
   *
   * Decision tree per hls.js error semantics:
   * - Non-fatal → emit `stream:error` with `fatal: false`, no escalation.
   * - Fatal NETWORK → ride the outage out on `SOURCE_OUTAGE_BACKOFF_MS`,
   *   for as many rungs as the failure earns. If exhausted, escalate.
   * - Fatal MEDIA → call `hls.recoverMediaError()`. If a second media
   *   error fires within 5 s, escalate.
   * - Fatal MUX / other → open again, one time per place. If that fails, escalate.
   *
   * @param Hls   - The hls.js constructor (carries static `Events` + `ErrorTypes`)
   * @param url   - The manifest URL, needed for MUX destroy-reload.
   */
  private _attachHlsErrorHandler(Hls: HlsConstructor, url: string): void {
    if (!this.hls) return;

    const on = this._activeEvents(this.hls);

    on(Hls.Events.ERROR, (_event, data: {
      fatal: boolean;
      type: string;
      details: string;
      error?: Error;
      /** The buffer that refused the data. */
      sourceBufferName?: string;
    } & NetworkFailure) => {
      if (this._recovery.takes(data)) return;

      if (!data.fatal) {
        // hls.js resets the MediaSource by itself for this one, and does not play on.
        if (data.details === 'mediaSourceRequiresReset') {
          this._restart.expect(this._restart.placeOf(this.element.currentTime));
        }

        if (data.details === 'bufferIncompatibleCodecsError') {
          // Keep the engine details for diagnostics only.
          const raw = data.error?.message ?? '';
          const codecMatch = /codecs=([^,;"]+(?:,[^,;"]+)*)/i.exec(raw);
          const rawCodec = codecMatch?.[1] ?? raw;
          const humanLabel = rawCodec
            ? humanCodec(rawCodec)
            : 'unknown codec';

          this.emit('stream:error', {
            details: 'media/codec-not-supported',
            fatal: false,
            reason: 'container_codec_pair_unsupported',
            message: `${data.details} (${humanLabel})`,
            rawCodec,
          });

          return;
        }

        this.emit('stream:error', {
          details: data.details,
          fatal: false,
        });

        return;
      }

      if (data.type === Hls.ErrorTypes['NETWORK_ERROR']) {
        this._rideOutNetworkError(data);
      } else if (data.type === Hls.ErrorTypes['MEDIA_ERROR']) {
        this._onMediaError(data.details, data.sourceBufferName);
      } else {
        this._reopen(url, data.details, data.type === Hls.ErrorTypes['KEY_SYSTEM_ERROR']
          ? 'source_protected'
          : 'source_corrupt');
      }
    });

    on(Hls.Events.MEDIA_ATTACHED, () =>
      this._restartAfterReset());

    on(Hls.Events.MANIFEST_LOADED, (_event, data: { levels?: HlsLevel[] }) => {
      this._parsedLevels = data?.levels ?? [];
    });

    // Reset net-retry counter on any successful fragment load — the stream
    // is healthy again, so prior retry attempts shouldn't count toward the cap.
    on(Hls.Events.FRAG_LOADED, (_event, data: FragLoadedData) => {
      if (data?.frag?.url && data.frag.stats?.loading) {
        const { start, end } = data.frag.stats.loading;

        const piece = {
          url: data.frag.url,
          durationMs: end - start,
        };

        if (this._state === 'loading') {
          this._openingPieces.push(piece);
        } else {
          this.emit('stream:fragment-loaded', piece);
        }
      }

      this._recovery.loaded();
      this._recoveringFromOutage = false;

      if (this._netRetryCount > 0) {
        this._netRetryCount = 0;
      }

      if (this._networkErrorEscalated) {
        this._networkErrorEscalated = false;
        this._isStopped = false;
        this._hadError = false;
        this._state = 'ready';

        // The switch that was open gave up with the network, and nothing else ends it.
        if (this._switch) {
          this._finishSwitch(this._switch);
        }
      }
    });
  }

  private _switch: LevelSwitch | undefined;
  /** Recovery empties the element, so what the viewer had is read before it. */
  private _beforeRecovery: LevelSwitch | undefined;

  private _viewerState(): LevelSwitch {
    return {
      seconds: this.element.currentTime,
      isPlaying: !this.element.paused || this._restart.isPlayWanted,
      audioTrack: this.hls?.audioTrack ?? -1,
      subtitleTrack: this.hls?.subtitleTrack ?? -1,
    };
  }

  /** The first load ended, so a failure from here on reaches nobody through `load()`. */
  private _isOpen = false;
  private _isStopped = false;
  private _isEndedByRecovery = false;
  private _stoppedWhileLoading: PlayerError | undefined;
  private _isScreenRefused = false;
  /** Where the source was opened again after broken data; the same place twice is the source. */
  private _reopenedAt: number | undefined;
  private _parsedLevels: HlsLevel[] = [];

  private readonly _sampler = new PlaybackSampler({
    element: () => this.element,
    source: () => this._watchedSource(),
    onResult: (result) => this._onMeasured(result),
  });

  private _watchedSource(): WatchedSource | undefined {
    if (!this._isOpen || this._isStopped || this._switch || this._recoveringFromOutage)
      return undefined;

    const { index, videoCodec, soundCodecs } = this._playingVariant();
    const version = this._versionAt(this.currentLevel());

    return {
      id: String(index),
      namesPicture: videoCodec !== undefined || version?.video !== undefined,
      namesSound: soundCodecs.length > 0 || Boolean(version?.sound.length),
    };
  }

  /** The level that plays. A plain file, or Safari's own player, is a playlist of one. */
  private _playingVariant(): AnsweredVariant {
    const level = this._judgedLevels()[this.currentLevel()];
    const { videoWidth: width, videoHeight: height } = this.element;

    return level ?? unansweredVariant({
      width,
      height,
    });
  }

  private _onMeasured(result: MeasuredResult): void {
    switch (result.reason) {
      case 'measured_smooth':
        if (!this._tellMeasured(result)) {
          this._variants.remember(this._playingVariant(), result);
        }

        return;
      case 'measured_dropped_frames':
        this._tellMeasured(result);
        this._playLighter(result);

        return;
      case 'measured_no_sound':
        // A silent picture is better than an error, so nothing stops here.
        if (!this._tellMeasured(result)) {
          this._failSource(result);
        }

        return;
      default:
        this._onFailedSource(result);
    }
  }

  /** `false` without an offer: then the levels of the playlist are all there is. */
  private _tellMeasured(result: MeasuredResult): boolean {
    if (!this._offered)
      return false;

    const id = this.playingVersion();

    this.emit('source:measured', {
      result,
      ...(id === undefined
        ? {}
        : { id }),
    });

    return true;
  }

  private _onFailedSource(failure: SourceFailure): void {
    const reason = this._failSource(failure);

    if (!reason) return;

    this._stop(new MediaFormatError({
      code: 'core:media/decode-fatal-all',
      scope: {
        kind: 'backend',
        id: 'html5',
      },
      message: 'No version of this source plays here.',
      reason,
    }), failure.isFromStart === undefined
      ? {}
      : { isFromStart: failure.isFromStart });
  }

  /** Lets automatic quality choose again. A level the viewer picked stays. */
  private _playLighter(result: MeasuredResult): void {
    if (!this.hls || this.hls.autoLevelEnabled === false) return;

    this._variants.remember(this._playingVariant(), result);
    void this._prepareLevels(this.hls);
  }

  /** Refuses the source that plays and goes on in the next. Gives the reason when it cannot. */
  private _failSource(
    failure: SourceFailure,
    state = this._viewerState(),
  ): ReasonCode | undefined {
    // With an offer the player knows the next source, and refuses this one itself.
    if (this._offered)
      return failure.reason;

    const url = this.currentUrl;
    const playing = this._playingVariant();
    const { hasNext, ...refusal } =
      this._variants.fail(playing, this.hls?.levels ?? [], {
        isFromStart: !this._hasPlayed,
        ...failure,
      });
    const { verdict } = refusal;

    this.emit('source:refused', {
      id: String(playing.index),
      ...refusal,
      atSeconds: failure.atSeconds,
    });

    if (!url || !hasNext)
      return verdict.reason;

    this._pickedLevel = undefined;
    this._sourceEvents.failed(playing.index, verdict);
    this._mediaRecoveryStartMs = 0;

    this._openAgain(url, {
      ...state,
      seconds: failure.atSeconds,
    }).catch((cause: unknown) => this._stop(cause));

    return undefined;
  }

  /** Opens the same source at the same second, with the tracks and the play state it had. */
  private async _openAgain(url: string, next: LevelSwitch): Promise<void> {
    this._restart.drop();
    this._switch = next;
    await this._open(url, { startTime: next.seconds });
    this._finishSwitch(next);
  }

  stopSource(cause: PlayerError): void {
    if (this._state === 'loading') {
      this._stoppedWhileLoading = cause;
    }

    this._stop(cause);
  }

  /** The source ends here: the player hears it once, whatever fails after it. */
  private _stop(
    cause: unknown,
    {
      atSeconds = this.currentTime(),
      level = this.currentLevel(),
      wasPlaying,
      isFromStart = !this._hasPlayed,
    }: StoppedPlace = {},
  ): void {
    if (!this._isOpen || this._isStopped) return;

    const id = this._versionAt(level)?.id;

    this._isStopped = true;
    this._recovery.reset();

    this.emit('source:stopped', {
      cause,
      atSeconds,
      isFromStart,
      ...(id === undefined
        ? {}
        : { id }),
      ...(wasPlaying === undefined
        ? {}
        : { wasPlaying }),
    });
  }

  private _onMediaError(details: string, buffer?: string): void {
    const isSecond = this._mediaRecoveryStartMs > 0 &&
      Date.now() - this._mediaRecoveryStartMs < REPEATED_ERROR_MS;
    const isPairRefused = details === 'bufferIncompatibleCodecsError';

    if (details === 'manifestIncompatibleCodecsError' && this.hls) {
      void this._refusePlaylist(this.hls);

      return;
    }

    const place = this._restart.placeOf(this.element.currentTime);

    if (!isPairRefused && this._skipBrokenPicture(details, place)) return;

    if (isPairRefused || isSecond) {
      const state = (isSecond && this._beforeRecovery) || this._viewerState();
      const atSeconds = this.element.currentTime || state.seconds;
      // Only the buffer that refused the data, or the browser's own words, name a part.
      const part = isPairRefused || buffer === 'audiovideo'
        ? undefined
        : damagedPartOf(buffer ?? this.element.error?.message ?? '');
      const reason = this._failSource({
        reason: isPairRefused
          ? 'container_codec_pair_unsupported'
          : 'measured_decode_error',
        atSeconds,
        ...(part
          ? { part }
          : {}),
      }, state);

      if (reason) {
        this._escalateHlsError(details, `HLS media error unrecoverable: ${details}`, {
          reason,
          ...(part
            ? { part }
            : {}),
        }, { atSeconds });
      }

      return;
    }

    this._beforeRecovery = this._viewerState();
    this._restart.expect(place);
    this._recoverMedia(details);
  }

  /** `true` when the picture that failed again is left out, as no other version can stand in. */
  private _skipBrokenPicture(details: string, place: number): boolean {
    const isOnlyVersion = !this._offered && (this.hls?.levels.length ?? 0) <= 1;

    if (!isOnlyVersion || !this._restart.isSamePlace(place))
      return false;

    const skipTo = this.hls?.levels[0]?.details?.fragments?.find(({ start }) => start > place)?.start ??
      this.hls?.liveSyncPosition;

    if (!skipTo || skipTo <= place)
      return false;

    this._restart.expectPast(place, skipTo);
    this._recoverMedia(details);

    return true;
  }

  private _restartAfterReset(): void {
    const restart = this._restart.take();

    if (!restart) return;

    if (restart.skipTo !== undefined) {
      this.hls?.startLoad(restart.skipTo);
      this.element.currentTime = restart.skipTo;
    }

    if (restart.isPlayWanted) {
      void this.play();
    }
  }

  private _recoverMedia(details: string): void {
    this._mediaRecoveryStartMs = Date.now();

    this.emit('stream:recovering', {
      details,
      attempt: 1,
      maxAttempts: 1,
    });

    try { this.hls?.recoverMediaError?.(); } catch { this._escalateHlsError(details, `HLS recoverMediaError threw: ${details}`, { reason: 'measured_decode_error' }); }
  }

  /** hls.js drops every level it has no decoder for, so the levels it read are asked about. */
  private async _refusePlaylist(hls: HlsInstance): Promise<void> {
    await this._variants.ask(this._parsedLevels);

    if (this.hls !== hls) return;

    const levels = this._variants.answered(this._parsedLevels);

    if (!this._offered) {
      refusedLevels(levels).forEach((refused) => {
        this.emit('source:refused', refused);
      });
    }

    const missing = levels.some(({ videoCodec }) => videoCodec)
      ? 'video_codec_missing'
      : 'sound_codec_missing';

    const first = levels[0];
    const reason = explanationOf(first?.answer.verdicts ?? {})?.verdict.reason ?? missing;
    const rawCodec = reason.startsWith('sound_')
      ? first?.soundCodecs.join(',')
      : first?.videoCodec;

    this._escalateHlsError('core:media/codec-unsupported', 'No level has a codec that plays here.', {
      reason,
      ...(rawCodec
        ? { rawCodec }
        : {}),
    });
  }

  /** Opens the source again where broken data stopped it, one time per place. */
  private _reopen(url: string, details: string, usual: ReasonCode): void {
    const reason = explanationOf(this._playingVariant().answer.verdicts)?.verdict.reason ?? usual;
    const next = { ...(this._switch ?? this._viewerState()) };
    const isSamePlace = this._reopenedAt !== undefined &&
      Math.abs(next.seconds - this._reopenedAt) < REPEATED_ERROR_MS / 1000;

    if (isSamePlace) {
      this._escalateHlsError(details, `HLS fatal after destroy-reload: ${details}`, { reason });

      return;
    }

    this.emit('stream:recovering', {
      details,
      attempt: 1,
      maxAttempts: 1,
    });

    this._destroyHls();
    this._reopenedAt = next.seconds;

    this._openAgain(url, next).catch(() => {
      this._escalateHlsError(details, `HLS fatal after destroy-reload: ${details}`, { reason });
    });
  }

  /** The viewer moves in a source that was ended: it is watched and can end again. */
  private _takeUpAgain(): boolean {
    if (!this._isEndedByRecovery)
      return false;

    this._isEndedByRecovery = false;
    this._isStopped = false;
    this._hadError = false;
    this._state = 'ready';
    this._recovery.loaded();
    this.hls?.startLoad();

    return true;
  }

  private _openAtViewer(): void {
    const url = this.currentUrl;

    if (!url) return;

    const next = { ...(this._switch ?? this._viewerState()) };

    this._destroyHls();

    this._openAgain(url, next).catch(() => {
      this._escalateHlsError('fragParsingError', 'The source did not open again.', { reason: 'engine_failed' });
    });
  }

  private _finishSwitch(next: LevelSwitch): void {
    // A newer load or another failed level took over.
    if (this._switch !== next) return;

    this._switch = undefined;

    if (!this.isLive() && this.element.currentTime !== next.seconds) {
      this.element.currentTime = next.seconds;
    }

    if (next.audioTrack >= 0) {
      this.setAudioTrack(next.audioTrack);
    }

    if (next.subtitleTrack === null || next.subtitleTrack >= 0) {
      this.setSubtitleTrack(next.subtitleTrack);
    }

    this.playbackRate(this._viewerRate);

    if (next.isPlaying) {
      void this.play();
    }
  }

  /**
   * Ask the device about every level of `hls`, then point its automatic choice at
   * the best ones and emit `levels`. Runs per hls.js instance, and when the device changes.
   */
  private async _prepareLevels(hls: HlsInstance): Promise<void> {
    this._classifyHdrLevels();
    await this._probeCodecCapabilities();

    if (this.hls === hls) {
      this._applyAbrConstraints(this._displayHdr);
    }
  }

  private _lastLevels: string | undefined;

  private _emitLevels(): void {
    const levels = this.qualityLevels();
    const snapshot = JSON.stringify(levels);

    if (snapshot === this._lastLevels) return;

    this._lastLevels = snapshot;
    this.emit('levels', { levels });
  }

  private _emitAudioTracks(): void {
    const tracks = this.audioTracks();

    if (tracks.length > 0) {
      this.emit('audioTracks', { tracks });
    }
  }

  // ── Display- and pane-aware ABR helpers ──

  /**
   * Consumer policy for an all-HDR item on an SDR display with no converter.
   * Pushed once by `NMVideoPlayer` right after construction — see `IVideoBackend`.
   */
  setHdrOnSdrFallback(fallback: HdrOnSdrFallback): void {
    this._hdrOnSdrFallback = fallback;
  }

  setDisplayRangeProbe(probe: DisplayRangeProbe): void {
    this._displayRangeProbe = probe;
    this._displayHdr = detectDisplayHdr(probe);
    this._onDisplayHdrChange(this._displayHdr);
  }

  /**
   * Wire a combined-query matchMedia listener once. The comma joins the two
   * queries as an OR at the CSS level, so one listener catches a change in
   * either signal; the boolean answer itself always comes from
   * `detectDisplayHdr`, which asks them in priority order (video plane
   * before page) rather than trusting whichever one the event fired for.
   */
  private _wireHdrMatchMedia(): void {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const mql = window.matchMedia('(video-dynamic-range: high), (dynamic-range: high)');

    this._displayHdr = detectDisplayHdr(this._displayRangeProbe);
    this._hdrMql = mql;

    const listener = (): void => {
      this._onDisplayHdrChange(detectDisplayHdr(this._displayRangeProbe));
    };

    this._hdrMqlListener = listener;
    mql.addEventListener('change', listener);
  }

  /**
   * Watch the media element's box so the pane ceiling follows the layout.
   *
   * The element rather than the container: `object-fit` letterboxing means the
   * container can be wider than the picture, and the picture is what a
   * rendition has to cover. A video without a size of its own fills the box
   * around it, so that one is watched too.
   */
  private _wirePaneResizeObserver(): void {
    if (typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      this._schedulePaneReapply();
    });

    observer.observe(this.element);

    if (this.element.parentElement) {
      observer.observe(this.element.parentElement);
    }

    this._paneObserver = observer;
  }

  private _schedulePaneReapply(): void {
    if (this._paneReapplyTimer !== undefined) return;

    this._paneReapplyTimer = setTimeout(() => {
      this._paneReapplyTimer = undefined;
      this._applyAbrConstraints(this._displayHdr);
    }, 0);
  }

  /** Disconnect the pane observer and drop a pending re-apply. Called from `dispose()`. */
  private _teardownPaneResizeObserver(): void {
    if (this._paneReapplyTimer !== undefined) {
      clearTimeout(this._paneReapplyTimer);
      this._paneReapplyTimer = undefined;
    }

    this._paneObserver?.disconnect();
    this._paneObserver = undefined;
  }

  /** Remove the matchMedia listener. Called from `dispose()`. */
  private _teardownHdrMatchMedia(): void {
    if (this._hdrMql && this._hdrMqlListener) {
      this._hdrMql.removeEventListener('change', this._hdrMqlListener);
    }

    this._hdrMql = undefined;
    this._hdrMqlListener = undefined;
  }

  /**
   * Build `_levelIsHdr[]` from the current HLS level list.
   * A level is HDR when its VIDEO-RANGE attribute is `PQ` or `HLG`.
   */
  private _classifyHdrLevels(): void {
    if (!this.hls?.levels?.length) {
      this._levelIsHdr = [];

      return;
    }

    this._levelIsHdr = this.hls.levels.map((level) => {
      const videoRange = (level.attrs?.['VIDEO-RANGE'] ?? '').toUpperCase();

      return videoRange === 'PQ' || videoRange === 'HLG';
    });
  }

  /**
   * Constrain HLS.js ABR to what this display and this pane can show. `HlsVariants`
   * does it when the browser answers; the rest here is for one that cannot.
   *
   * The pane ceiling applies on every branch, including the ones with no
   * dynamic-range cap to make: an SDR item in a 740px player is the ordinary
   * case, and it is the one that was pulling a 4K rendition.
   *
   * `as-is` (HDR display, or an ordinary SDR item with no HDR rungs to cap):
   *   - `autoLevelCapping` falls back to the pane ceiling, or `-1` when the
   *     pane is unmeasured or already as large as the ladder's best rung. If
   *     the current level is SDR and an HDR peer exists at the same
   *     resolution, prefer it via `nextLevel` (soft switch — the next fragment
   *     boundary picks it up, no stutter). The peer shares the current level's
   *     resolution, so it cannot violate the pane ceiling. A no-op on the
   *     SDR-only case: there is no HDR peer to find.
   *
   * `cap-to` (SDR display, an SDR rung exists):
   *   - Caps `autoLevelCapping` to the more restrictive of the dynamic-range
   *     rung and the pane rung, by raw manifest index. For interleaved
   *     manifests (HDR index < SDR index at the same resolution) the cap alone
   *     is insufficient — `nextLevel` also forces off any currently-playing
   *     HDR variant to its SDR peer.
   *
   * `tone-map` — never returned here; see `backendCanToneMap` below.
   *
   * `play-unconverted` — no SDR rung, no converter, consumer opted in: the
   *   dynamic range goes unconstrained on purpose, the pane ceiling still
   *   holds, no error.
   *
   * `refuse` — no SDR rung, no converter, consumer opted out: escalated
   *   through the same fatal-error channel HLS stream errors use.
   *
   * Announces changed levels so overlay plugins can update their menus.
   */
  private _applyAbrConstraints(displayHdr: boolean): void {
    this._displayHdr = displayHdr;

    if (!this.hls || this._levelIsHdr.length === 0) return;

    const levels = this.qualityLevels();
    const pane = panePixels(this.element);
    const sizeCeiling = sizeAbrCeiling(levels, pane.widthPx, pane.heightPx);
    const sizeCapIndex = sizeCeiling === null
      ? -1
      : sizeCeiling.index;

    // Neither hls.js nor any shipping <video> implementation performs an
    // HDR→SDR tone-map during decode — a platform fact, not unfinished work.
    const backendCanToneMap = false;
    const decision = hdrDecision(levels, displayHdr, backendCanToneMap, this._hdrOnSdrFallback ?? 'play');

    if (decision.kind !== 'refuse' &&
      this._variants.steer(this.hls, this._screen(), this._bandwidth())) {
      this._emitLevels();

      return;
    }

    switch (decision.kind) {
      case 'as-is': {
        this.hls.autoLevelCapping = sizeCapIndex;

        const playingIdx = this.currentLevel();

        const playingHeight = this.hls.levels[playingIdx]?.height ?? 0;
        const isTooLarge = playingHeight > (sizeCeiling?.height ?? Infinity);
        const hdrPeerIdx = this._levelIsHdr[playingIdx] || isTooLarge
          ? undefined
          : this._openRangePeer(playingIdx);

        if (hdrPeerIdx !== undefined) {
          // hls.js holds its own choice under the cap, and a peer of the same height sorts above it.
          if (sizeCapIndex >= 0) {
            this.hls.autoLevelCapping = Math.max(sizeCapIndex, hdrPeerIdx);
          }

          moveToLevel(this.hls, hdrPeerIdx);
        }

        break;
      }

      case 'cap-to': {
        const ceiling = abrCeiling(decision.level, sizeCeiling) ?? decision.level;

        this.hls.autoLevelCapping = ceiling.index;

        const playingIdx = this.currentLevel();

        if (this._levelIsHdr[playingIdx]) {
          moveToLevel(
            this.hls,
            this._openRangePeer(playingIdx) ?? ceiling.index,
          );
        }

        break;
      }

      case 'tone-map': {
        // Unreachable while `backendCanToneMap` is false above — handled
        // explicitly so a backend that DOES gain a converter can't fall
        // through this switch unnoticed.
        break;
      }

      case 'play-unconverted': {
        this.hls.autoLevelCapping = sizeCapIndex;
        break;
      }

      case 'refuse': {
        const err = mediaFormatError(
          'video:media/hdr-unplayable',
          'Every rendition in this manifest is HDR and the active display cannot render HDR.',
        );

        this._isScreenRefused = true;
        this.hls.stopLoad();
        this._escalateHlsError(err.code, err.message, { reason: 'screen_no_hdr' });
        break;
      }
    }

    // Re-emit the level list so overlay plugins can update their menus
    // to show or hide HDR variants without waiting for the next user action.
    this._emitLevels();
  }

  private _openRangePeer(playing: number): number | undefined {
    const levels = this.hls?.levels ?? [];

    return otherRangePeer(levels, playing, (index) =>
      !this._variants.isRefused(levels[index]));
  }

  private _screen(): VariantPane {
    return {
      ...panePixels(this.element),
      ...this._codecOrder,
      hdr: this._displayHdr,
    };
  }

  /** Called by the matchMedia listener when the display's HDR capability changes. */
  private _onDisplayHdrChange(displayNowHdr: boolean): void {
    this._applyAbrConstraints(displayNowHdr);
  }

  /**
   * Subscribe to HLS level-change signals on the current `this.hls` instance
   * and forward them as the backend's `level-switched` event. Must be called
   * after every HLS instance creation alongside `_attachHlsErrorHandler`.
   *
   * Listens to two HLS events for robustness:
   *  - `LEVEL_SWITCHED` — the "official" level change. Fires reliably for
   *    the initial pick and explicit setQuality() calls, but can go silent
   *    for ABR-driven sub-switches that happen at fragment boundaries.
   *  - `FRAG_CHANGED`   — every fragment swap. Carries `frag.level`, so when
   *    a fragment lands on a different level than the previous one, that's
   *    effectively a level switch. Catches the cases LEVEL_SWITCHED misses.
   *
   * Both paths dedupe through `lastLevel` so consumers never see two
   * `level-switched` emissions for the same actual level.
   */
  private _attachHlsLevelSwitchedHandler(Hls: HlsConstructor): void {
    if (!this.hls) return;

    const on = this._activeEvents(this.hls);
    let lastLevel = -1;

    const emitIfChanged = (level: number): void => {
      if (level < 0 || level === lastLevel) return;

      lastLevel = level;
      this._forgetFailedPick();
      this.emit('level-switched', { level });
      this._emitPlayingSource(level);
    };

    on(Hls.Events.LEVEL_SWITCHING, (_event, data: { level: number }) => {
      const levels = this.hls?.levels ?? [];

      this._sourceEvents.loading(this._judgedLevels(), levels, data.level, this._levelMeasure());
    });

    on(Hls.Events.LEVEL_SWITCHED, (_event, data: { level: number }) => {
      emitIfChanged(data.level);
    });

    on(Hls.Events.FRAG_CHANGED, (_event, data: { frag?: HlsReadPiece & { level?: number } }) => {
      this._recovery.entered(data?.frag ?? {});
      const level = data?.frag?.level;

      if (typeof level === 'number') {
        emitIfChanged(level);
      }
    });
  }

  /** hls.js gives a held level up by itself when that level does not load. */
  private _forgetFailedPick(): void {
    const level = this._pickedLevel;

    if (level === undefined || !this.hls?.autoLevelEnabled) return;

    this._pickedLevel = undefined;
    this.emit('quality:failed', { level });
  }

  private _judgedLevels(): AnsweredVariant[] {
    return this.hls
      ? this._variants.judged(this.hls, this._displayHdr, this._bandwidth())
      : [];
  }

  private _levelMeasure(): LevelMeasure {
    const { widthPx, heightPx } = panePixels(this.element);

    return {
      atSeconds: this.element.currentTime,
      line: this._bandwidth(),
      boxWidth: widthPx,
      boxHeight: heightPx,
    };
  }

  private _emitPlayingSource(level: number): void {
    const { chosen, switched } = this._sourceEvents.playing(this._judgedLevels(), level, {
      ...this._levelMeasure(),
      isPicked: this.hls?.autoLevelEnabled === false,
    });

    // The player tells which source of an offer it opened.
    if (chosen && !this._offered) {
      this.emit('source:chosen', chosen);
    }

    const change = switched && this._offered
      ? this._offered.withVersionIds(switched, this.hls?.levels ?? [])
      : switched;

    if (change) {
      this.emit('source:switched', change);
    }
  }

  private waitForLoadedMetadata(): Promise<void> {
    if (this.element.readyState >= 1 /* HAVE_METADATA */)
      return Promise.resolve();

    return new Promise<void>((resolve, reject) => {
      let onLoad: () => void;
      let onElementError: () => void;
      let onStreamError: (data?: BackendEventPayload['stream:error']) => void;

      const cleanup = (): void => {
        this.element.removeEventListener('loadedmetadata', onLoad);
        this.element.removeEventListener('error', onElementError);
        this.off('stream:error', onStreamError);
      };

      onLoad = (): void => { cleanup(); resolve(); };

      onElementError = (): void => {
        cleanup();
        reject(this.element.error ?? new Error('media element error'));
      };

      // HLS.js fatal errors (e.g. MANIFEST_INCOMPATIBLE_CODECS, network
      // exhaustion) are emitted on the backend's EventEmitter — they never
      // reach the DOM element's `error` event because they originate in the
      // HLS.js pipeline before any media element interaction. Without this
      // listener the waitForLoadedMetadata promise would hang indefinitely,
      // leaving load() suspended and the error invisible to the consumer.
      onStreamError = (data?: BackendEventPayload['stream:error']): void => {
        if (data?.fatal) {
          cleanup();

          reject(hlsFatalError(data));
        }
      };

      this.element.addEventListener('loadedmetadata', onLoad, { once: true });
      this.element.addEventListener('error', onElementError, { once: true });
      this.on('stream:error', onStreamError);
    });
  }
}

// ─────────────────────────────────────────────────────────────────────────
// Cue normalisation
// ─────────────────────────────────────────────────────────────────────────

/**
 * Keep only `<i>`, `<b>`, `<u>` so consumers never re-sanitise; same rule as
 *  core's `parseVttSubtitles`. A `<` that could still open a tag is dropped.
 */
const NON_INLINE_TAG_RE = /<(?!\/?[ibu]>)[^<>]*>/gi;
const STRAY_TAG_OPEN_RE = /<(?!\/?[ibu]>)(?=[a-z/!?])/gi;
const ALL_TAG_RE = /<[^>]+>/g;

/**
 * Translate a native `VTTCue` into the backend-agnostic `SubtitleCue`
 * shape. Aligns with the kit's `parseVttSubtitles` payload so consumers
 * (overlays, debug widgets, accessibility tools) don't need to branch on
 * cue origin. `cue.line` is `'auto'` or a percent number; we drop the
 * `'auto'` case (renderers fall back to safe-area positioning). `cue.size`
 * defaults to 100 per the WebVTT spec.
 */
function mergeCaptionRows(rows: VTTCue[]): SubtitleCue[] {
  if (rows.length === 0)
    return [];

  const ordered = rows
    .map((cue) => ({
      cue,
      line: typeof cue.line === 'number'
        ? cue.line
        : 0,
    }))
    .sort((upper, lower) => upper.line - lower.line)
    .map(({ cue }) => normaliseVttCue(cue));
  const text = ordered.map((cue) => cue.text).join('\n');
  const plainText = ordered.map((cue) => cue.plainText).join('\n');

  return [{
    text,
    plainText,
    align: 'center',
    size: 100,
  }];
}

function normaliseVttCue(cue: VTTCue): SubtitleCue {
  const raw = cue.text ?? '';
  const safe = raw.replace(NON_INLINE_TAG_RE, '').replace(STRAY_TAG_OPEN_RE, '');
  const plain = safe.replace(ALL_TAG_RE, '').trim();

  // `cue.line` is either a number or 'auto'. `cue.snapToLines` decides
  // whether that number is a LINE INDEX (CEA-608 style: line:1 = top
  // row, line:15 = bottom row of a 15-row grid) or a PERCENT (WebVTT
  // `line:NN%` style: 0 = top, 100 = bottom).
  //
  // The kit's `SubtitleCue.line` is a percentage. Convert when needed:
  //
  //   - snapToLines:false → already a percent, pass through.
  //   - snapToLines:true with positive N → row N of the 15-row CEA-608
  //     grid; map to (N - 1) * 100 / 14 so line:1 → 0% (top), line:15
  //     → 100% (bottom). Anything outside 1–15 clamps to that range.
  //   - snapToLines:true with negative N → count from the bottom;
  //     line:-1 → 100% (last row), line:-15 → 0% (first row).
  let line: number | undefined;
  const rawLine = cue.line;

  if (typeof rawLine === 'number') {
    if (cue.snapToLines === false) {
      if (rawLine >= 0 && rawLine <= 100) {
        line = rawLine;
      }
    } else {
      const ROWS = 15;
      const row = rawLine >= 0
        ? Math.max(1, Math.min(ROWS, rawLine))
        : Math.max(1, Math.min(ROWS, ROWS + 1 + rawLine));

      line = ((row - 1) * 100) / (ROWS - 1);
    }
  }

  let align: 'start' | 'center' | 'end' = 'center';
  const rawAlign = cue.align;

  if (rawAlign === 'start' || rawAlign === 'left') {
    align = 'start';
  } else if (rawAlign === 'end' || rawAlign === 'right') {
    align = 'end';
  }

  const size = typeof cue.size === 'number'
    ? cue.size
    : 100;

  // `cue.position` is `'auto'` (string) or a number 0–100. Surface
  // only when it's an explicit number so renderers can fall back to
  // align-derived defaults.
  let position: number | undefined;
  const rawPosition = cue.position;

  if (typeof rawPosition === 'number' && rawPosition >= 0 && rawPosition <= 100) {
    position = rawPosition;
  }

  return {
    text: safe,
    plainText: plain,
    ...(line !== undefined
      ? { line }
      : {}),
    align,
    size,
    ...(position !== undefined
      ? { position }
      : {}),
  };
}
