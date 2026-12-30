// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  ActionOptions,
  BasePlayerConfig,
  BasePlaylistItem,
  CrossfadeCurve,
  IPlayer,
  ITransitionStrategy,
  LoadOptions,
} from '@nomercy-entertainment/nomercy-player-core';
import type { AudioBackendKind, IAudioBackend } from './adapters/audio-backend/IAudioBackend';
import type { ISimilarityEngine, SimilarityQueryOptions } from './adapters/similarity-engine';
import type { MusicEventMap } from './event-map';

export type { AudioBackendKind } from './adapters/audio-backend/IAudioBackend';

/**
 * Default music playlist item shape. Consumers extend with their own
 * fields via the generic on `nmplayer<T>('id')`.
 */
export interface MusicPlaylistItem extends BasePlaylistItem {
  favorite?: boolean;
  link?: string;
  name: string;
  /**
   * Legacy cover-art field, superseded by the inherited `image` field — the
   * cross-library canonical cover art / poster URL declared on
   * `BasePlaylistItem`. Music reads `image` first and falls back to `cover`
   * when `image` is absent, so existing consumers keep working; new code
   * should populate `image`. `null` is accepted as a sentinel for "no art
   * available" so that consumers that store `cover: string | null` (common
   * with database nullable columns) compile without changes.
   */
  cover?: string | null;
  /** Plain artist name string. Consumers with linked-entity data join or pick the primary. */
  artist?: string;
  /** Plain album name string. Consumers with linked-entity data join or pick the primary. */
  album?: string;
  url?: string;
  lyricsUrl?: string;
  /**
   * Track duration in seconds. Also accepts a human-readable string
   * (e.g. `'3:42'`) so consumer item types that declare `duration: string`
   * satisfy this constraint without source changes.
   */
  duration?: number | string;
}

export type { ISimilarityEngine, SimilarityQueryOptions } from './adapters/similarity-engine';

/** Music-specific events on top of `BaseEventMap`, generated from the player contract. */
export type { MusicEventMap } from './event-map';

/** Re-exported from kit — canonical definition lives in nomercy-player-core. */
export {
  AudioTrackState,
  PlayState,
  QualityState,
  RepeatState,
  ShuffleState,
  VolumeState,
} from '@nomercy-entertainment/nomercy-player-core';

/** Aggregated time state — re-exported from the kit. */
export type { TimeState } from '@nomercy-entertainment/nomercy-player-core';

export type { CrossfadeCurve };

export interface CrossfadeOptions {
  duration: number;
  curve?: CrossfadeCurve;
  /** Incoming position in milliseconds. */
  startAtMs?: number;
  /** Deprecated. Use startAtMs. This value remains in milliseconds. */
  startAt?: number;
  /** Fade start in seconds on `player.audioClock()`; omitted or past = now. */
  at?: number;
}

/**
 * Custom backend factory. Receives the resolved backend kind and the player
 * options; returns an `IAudioBackend` impl. Use this to inject WebCodecs,
 * native-shell bridges (Capacitor `<audio>`), or experimental backends without
 * subclassing the player.
 */
export type AudioBackendFactory = (
  kind: AudioBackendKind,
  config: MusicPlayerConfig<BasePlaylistItem>,
) => IAudioBackend;

/**
 * Library-specific player contract. Consumers who accept either music or video
 * players but need music-specific methods (crossfade, backend swap) should type
 * their parameter as `IMusicPlayer` rather than `IPlayer<MusicEventMap>`.
 */
export interface IMusicPlayer<T extends MusicPlaylistItem = MusicPlaylistItem>
  extends IPlayer<MusicEventMap<T>> {
  backend(): IAudioBackend;
  backend(kind: AudioBackendKind): Promise<void>;
  crossfadeTo(item: T, opts?: CrossfadeOptions & ActionOptions): Promise<void>;
  /** Fade to a file that is not a queue item; the cursor stays and no `item` fires. */
  crossfadeToSource(url: string, opts: CrossfadeOptions): Promise<void>;
  /** Drop a planned or running crossfade: the secondary is released and the cursor stays. */
  cancelCrossfade(): void;
  /** The clock `CrossfadeOptions.at` is read on, in seconds. */
  audioClock(): number;
  isTransitioning(): boolean;
  /** Items like the current one, from `similarityEngine`; empty without an engine or a current item. */
  similar(options?: SimilarityQueryOptions): Promise<T[]>;

  /** Swap the transition strategy (crossfade / gapless / cut) at runtime. */
  setTransitionStrategy(strategy: ITransitionStrategy): void;

  // ── Item cursor & queue (T-typed; `IPlayer` is item-type-agnostic, so the
  // concrete item shape is declared here, mirroring `IVideoPlayer`) ──

  item(): T | undefined;
  item(target: T | string | number, opts?: LoadOptions): void;

  /**
   * Read or replace the queue.
   * `queue()` — current items as a readonly array.
   * `queue(items)` — replace queue contents.
   */
  queue(): ReadonlyArray<T>;
  queue(items: T[], opts?: ActionOptions): void;

  /** What `next()` would load, without moving the cursor. */
  peekNext(): T | undefined;

  /** What `previous()` would load, without moving the cursor. */
  peekPrevious(): T | undefined;
}

/** Music player configuration. */
export interface MusicPlayerConfig<T extends BasePlaylistItem = MusicPlaylistItem> extends BasePlayerConfig {
  backend?: AudioBackendKind;
  /**
   * Custom backend factory. When supplied, overrides the kit's default
   * `audio-element` / `webaudio` resolution. Receives the resolved kind so
   * factories can branch on it (or ignore it and return a single impl).
   */
  backendFactory?: AudioBackendFactory;
  /** Answers `player.similar()`, e.g. from your recommendation endpoint. */
  similarityEngine?: ISimilarityEngine<T>;
  /** Default crossfade applied to every `crossfadeTo` unless overridden per-call. */
  crossfadeDefaults?: { duration: number; curve?: CrossfadeCurve };
  /** Initial playlist — items inline, or a URL fetched and parsed at setup. */
  playlist?: T[] | string;
}
