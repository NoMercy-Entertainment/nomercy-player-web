// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { FragBufferedData, FragParsedData, LevelLoadedData } from 'hls.js';
import type { BackendParts } from './backend-parts';
import type {
  HlsConstructor,
  HlsFragmentData,
  HlsInstance,
  HlsLevelData,
} from './hls-instance';
import { drainCaptionCache, finishCaptionFragment, pruneCaptions } from './hls-caption-drain';
import { refusedLevels } from './hls-source-events';
import { moveToLevel, openingPosition } from './hls-variants';
import { malformedResolution } from './hls-warm-cache';

const DEFAULT_LIVE_FORWARD_BUFFER = 12;
const FROZEN_REFRESHES = 3;

export type HlsWiringParts = Pick<
  BackendParts,
  'host' |
  'session' |
  'connection' |
  'audioTracks' |
  'liveEdge' |
  'recovery' |
  'variants' |
  'levelLimits' |
  'quality' |
  'report' |
  'sourceEvents'
>;

/** Listens to one hls.js instance while it plays, and starts it on the best level. */
export class HlsWiring {
  constructor(private readonly _parts: HlsWiringParts) {}

  /** Listeners of `stream` that stay silent once another instance took over. */
  activeEvents(stream: HlsInstance): HlsInstance['on'] {
    return (event, handle) => stream.on(event, (name, data) => {
      if (this._parts.host.hls() === stream) {
        handle(name, data);
      }
    });
  }

  wire(Hls: HlsConstructor, hlsInstance: HlsInstance, warmedLevelUrl: string | undefined): void {
    const on = this.activeEvents(hlsInstance);

    this._parts.connection.watch(hlsInstance);

    on(Hls.Events.MANIFEST_PARSED, () => {
      performance.mark('nm:backend:manifest-parsed');
      this._parts.audioTracks.announce();
      void this._startOnBestVariant(hlsInstance, warmedLevelUrl);
    });

    on(Hls.Events.FRAG_PARSED, (_event, data: FragParsedData) => {
      if (data?.frag?.type === 'main') {
        finishCaptionFragment(hlsInstance, data.frag.end);
      }
    });

    on(Hls.Events.BUFFER_APPENDED, (_event, data) => {
      if (data?.frag?.byteRangeEndOffset) {
        this._parts.liveEdge.alignFirstRange(hlsInstance);
      }

      if (data?.type === 'audiovideo') {
        drainCaptionCache(hlsInstance);
      }
    });

    // hls.js adds its bandwidth sample on this event, before this listener runs.
    on(Hls.Events.FRAG_BUFFERED, (_event, data: FragBufferedData) => {
      if (data?.frag?.type === 'main') {
        if (data.frag.endList) {
          this._parts.liveEdge.finalPictureEnd = data.frag.elementaryStreams?.video?.endPTS;
        }

        this._parts.recovery.placed(data.frag);
      }

      this._parts.variants.moveUp(hlsInstance, this._parts.levelLimits.screen());
    });

    on(Hls.Events.LEVEL_LOADED, (_event, data: LevelLoadedData) => {
      this._parts.recovery.listed(data?.details?.fragments ?? []);
      const live = Boolean(data?.details?.live);

      this._parts.liveEdge.setLive(live);

      if (live) {
        const start = data.details.fragments?.[0]?.start;

        if (start !== undefined && start !== this._parts.session.liveStart) {
          this._parts.session.liveStart = start;
          pruneCaptions(this._parts.host.element().textTracks, start);
        }

        const frozen = data.details.misses >= FROZEN_REFRESHES &&
          data.level === hlsInstance.currentLevel;

        if (frozen && hlsInstance.levels.length > 1) {
          moveToLevel(hlsInstance, (data.level + 1) % hlsInstance.levels.length);
        }

        hlsInstance.config.maxBufferLength = this._parts.liveEdge.liveSync().forwardBuffer ?? DEFAULT_LIVE_FORWARD_BUFFER;
      }
    });

    on(Hls.Events.AUDIO_TRACKS_UPDATED, () => {
      this._parts.audioTracks.announce();
    });

    // The payload id is manifest-wide; `audioTrack` is the index setAudioTrack takes.
    on(Hls.Events.AUDIO_TRACK_SWITCHED, () => {
      this._parts.host.backend.emit('audio-track-switched', { index: hlsInstance.audioTrack });
    });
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
  wireLevelSwitches(Hls: HlsConstructor): void {
    const hls = this._parts.host.hls();

    if (!hls) return;

    const on = this.activeEvents(hls);
    let lastLevel = -1;

    const emitIfChanged = (level: number): void => {
      if (level < 0 || level === lastLevel) return;

      lastLevel = level;
      this._parts.quality.forgetFailedPick();
      this._parts.host.backend.emit('level-switched', { level });
      this._parts.report.emitPlayingSource(level);
    };

    on(Hls.Events.LEVEL_SWITCHING, (_event, data: HlsLevelData) => {
      const levels = this._parts.host.hls()?.levels ?? [];
      const { report, sourceEvents } = this._parts;

      sourceEvents.loading(report.judgedLevels(), levels, data.level, report.levelMeasure());
    });

    on(Hls.Events.LEVEL_SWITCHED, (_event, data: HlsLevelData) => {
      emitIfChanged(data.level);
    });

    on(Hls.Events.FRAG_CHANGED, (_event, data: HlsFragmentData) => {
      this._parts.recovery.entered(data?.frag ?? {});
      const level = data?.frag?.level;

      if (typeof level === 'number') {
        emitIfChanged(level);
      }
    });
  }

  private async _startOnBestVariant(
    hls: HlsInstance,
    warmedLevelUrl: string | undefined,
  ): Promise<void> {
    const { host, session } = this._parts;

    // Drop bad variants before matching levels and starting the first request.
    for (let i = hls.levels.length - 1; i >= 0 && hls.levels.length > 1; i--) {
      if (malformedResolution(hls.levels[i]?.attrs)) {
        hls.removeLevel(i);
      }
    }

    session.offered?.match(hls.levels);
    await this._parts.levelLimits.prepare(hls);

    // A source that the screen refuses loads nothing.
    if (host.hls() !== hls || session.isScreenRefused) return;

    if (!session.switching && !session.offered) {
      refusedLevels(this._parts.report.judgedLevels()).forEach((refused) => {
        host.backend.emit('source:refused', refused);
      });
    }

    // The warmed level has its playlist and segments in memory.
    const warmedLevel = warmedLevelUrl
      ? hls.levels.findIndex((level) => level.uri === warmedLevelUrl)
      : -1;
    const bandwidth = this._parts.connection.bandwidth() ?? hls.bandwidthEstimate ?? 0;
    const startLevel = this._parts.variants.startLevel(warmedLevel, hls, bandwidth) ?? warmedLevel;

    if (startLevel >= 0 && hls.autoLevelEnabled !== false) {
      hls.startLevel = startLevel;
    }

    this._parts.quality.holdPick(hls);

    // hls.js reads this again when the media element is attached anew.
    hls.config.autoStartLoad = true;
    hls.startLoad(openingPosition(hls, hls.config.startPosition));
  }
}
