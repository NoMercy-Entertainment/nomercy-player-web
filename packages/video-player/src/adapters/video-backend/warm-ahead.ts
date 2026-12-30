// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { AuthHeaderProvider } from '@nomercy-entertainment/nomercy-player-core';
import type { HlsInstance } from './hls-instance';
import type { PrefetchFragment } from './hls-seek-prefetch';
import type { WarmEntries } from './hls-warm-cache';
import { isHls } from '@nomercy-entertainment/nomercy-player-core';
import { SeekPrefetch } from './hls-seek-prefetch';
import { HlsWarmCache } from './hls-warm-cache';

/** Cap on bytes the next-item warmup may hold in memory. */
const WARM_MAX_BYTES = 24 * 1024 * 1024;

export interface WarmAheadOptions {
  hls: () => HlsInstance | undefined;
  currentLevel: () => number;
  useNativeHls: () => boolean;
  authHeader: () => AuthHeaderProvider | undefined;
}

/** Fetches the next source and the seek target ahead of time, so the switch or the seek is quick. */
export class WarmAhead {
  private readonly _warmCache = new HlsWarmCache();
  private _seekPrefetch = new SeekPrefetch();

  constructor(private readonly _options: WarmAheadOptions) {}

  /** The warmed source for this URL, if one was prepared. */
  takeWarmed(url: string) {
    return this._warmCache.take(url);
  }

  /** Drops the seek prefetch of the last source and starts one with the warmed entries. */
  resetSeekPrefetch(entries: WarmEntries | undefined): void {
    this._seekPrefetch.clear();
    this._seekPrefetch = new SeekPrefetch(entries);
  }

  seekEntries(): WarmEntries {
    return this._seekPrefetch.entries;
  }

  clearSeekPrefetch(): void {
    this._seekPrefetch.clear();
  }

  cancel(): void {
    this._warmCache.cancel();
  }

  async warm(url: string, opts?: { segments?: number }): Promise<void> {
    if (!isHls(url) || this._options.useNativeHls()) return;

    const playingHeight = this._options.hls()?.levels[this._options.currentLevel()]?.height;
    const authHeader = this._options.authHeader();

    await this._warmCache.warm(url, {
      segments: opts?.segments ?? 3,
      ...(playingHeight !== undefined
        ? { preferredHeight: playingHeight }
        : {}),
      maxBytes: WARM_MAX_BYTES,
      ...(authHeader
        ? { authHeader }
        : {}),
    });
  }

  async prefetchAt(seconds: number, opts?: { seconds?: number }): Promise<void> {
    const hls = this._options.hls();

    if (!hls) return;

    const video = hls.levels[this._options.currentLevel()]?.details?.fragments;
    const audio = hls.audioTracks[hls.audioTrack]?.details?.fragments;
    const streams = [video, audio].filter((frags): frags is PrefetchFragment[] => Array.isArray(frags));
    const authHeader = this._options.authHeader();

    await this._seekPrefetch.prefetch(streams, seconds, {
      seconds: opts?.seconds ?? 10,
      ...(authHeader
        ? { authHeader }
        : {}),
    });
  }
}
