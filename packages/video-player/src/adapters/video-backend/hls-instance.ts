// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { HlsReadPiece } from '@nomercy-entertainment/nomercy-player-core';
import type { AbrController, Events } from 'hls.js';
import type { HlsSubtitleTrack } from './caption-tracks';
import type { HlsLevel, HlsLevelChoice } from './hls-variants';
import type { HlsLoaderConstructor } from './hls-warm-cache';
import type { NetworkFailure } from './outage-recovery';
import type { HlsAudioTrack } from './sound-tracks';

export interface HlsConstructor {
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

export interface HlsInstance extends HlsLevelChoice {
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

/** What `Hls.Events.ERROR` carries. */
export interface HlsErrorData extends NetworkFailure {
  fatal: boolean;
  type: string;
  details: string;
  error?: Error;
  /** The buffer that refused the data. */
  sourceBufferName?: string;
}

/** What `Hls.Events.MANIFEST_LOADED` carries. */
export interface HlsManifestData {
  levels?: HlsLevel[];
}

/** What `Hls.Events.LEVEL_SWITCHING` and `LEVEL_SWITCHED` carry. */
export interface HlsLevelData {
  level: number;
}

/** What `Hls.Events.FRAG_CHANGED` carries. */
export interface HlsFragmentData {
  frag?: HlsReadPiece & { level?: number };
}
