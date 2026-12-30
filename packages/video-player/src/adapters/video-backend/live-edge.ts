// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { LiveSyncOptions } from '@nomercy-entertainment/nomercy-player-core';
import type { HlsInstance } from './hls-instance';
import type { BackendEventPayload } from './IVideoBackend';
import type { SourceSession } from './source-session';

const DEFAULT_MAX_CATCH_UP_RATE = 1.05;

export interface LiveEdgeOptions {
  element: () => HTMLVideoElement;
  hls: () => HlsInstance | undefined;
  session: SourceSession;
  isLive: () => boolean;
  /** Sets the viewer's speed again through the backend, so the element and hls.js agree. */
  reapplyRate: (rate: number) => void;
  tellLive: (change: BackendEventPayload['live']) => void;
}

/** Live catch-up and the viewer's speed: hls.js may move the element's rate while live. */
export class LiveEdge {
  finalPictureEnd: number | undefined;
  aligningStart = false;

  private _liveSync: LiveSyncOptions = {};
  /** The speed the viewer chose; hls.js catch-up may move the element's own rate off it while live. */
  private _viewerRate = 1;

  constructor(private readonly _options: LiveEdgeOptions) {}

  liveSync(): LiveSyncOptions {
    return this._liveSync;
  }

  viewerRate(): number {
    return this._viewerRate;
  }

  setLiveSync(options: LiveSyncOptions): void {
    this._liveSync = options;

    if (this._options.hls()) {
      this._options.reapplyRate(this._viewerRate);
    }
  }

  setLive(live: boolean): void {
    const { session } = this._options;

    if (live === session.live) return;

    session.live = live;
    this._options.tellLive({ live });
  }

  maxCatchUpRate(): number {
    return this._liveSync.maxCatchUpRate ?? DEFAULT_MAX_CATCH_UP_RATE;
  }

  /** Remembers the speed the viewer picked; the backend sets it on the element. */
  chooseRate(rate: number): void {
    this._viewerRate = rate;
  }

  /** hls.js resets the element's rate to 1 whenever it is not catching up, so it must stand down while the viewer picks a speed. */
  applyToHls(rate: number): void {
    const hls = this._options.hls();

    if (hls) {
      hls.config.maxLiveSyncPlaybackRate = rate === 1
        ? this.maxCatchUpRate()
        : 1;
    }
  }

  /** Where a seek lands: not past the live point, and not past the last picture while paused. */
  seekTarget(seconds: number): number {
    const element = this._options.element();

    if (this._options.isLive()) {
      const ranges = element.seekable;

      if (ranges.length && seconds >= ranges.end(ranges.length - 1)) {
        const edge = ranges.end(ranges.length - 1);
        const sync = this._options.hls()?.liveSyncPosition;

        seconds = typeof sync === 'number' && sync >= ranges.start(0)
          ? Math.min(sync, edge)
          : edge;
      }
    }

    if (this.finalPictureEnd && element.paused && seconds >= this.finalPictureEnd) {
      const millisecond = 0.001;

      seconds = Math.max(0, this.finalPictureEnd - millisecond);
    }

    return seconds;
  }

  alignFirstRange(stream: HlsInstance): void {
    const element = this._options.element();
    const { buffered, currentTime } = element;

    const opening = !this.aligningStart && currentTime === 0 && buffered.length > 0;

    if (!opening) return;

    if (stream.config.startPosition !== -1 || this._options.isLive()) return;

    const first = buffered.start(0);

    if (first <= 0) return;

    // Let the seek to the first picture settle before the next range can be canceled.
    this.aligningStart = true;
    stream.pauseBuffering?.();
    element.currentTime = first;
  }
}
