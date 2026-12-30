// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  AriaLiveLevel,
  AuthConfig,
  BasePlaylistItem,
  BufferState,
  DeviceCapabilities,
  ICueParser,
  IPreloadStrategy,
  IStreamFactory,
  ITransitionStrategy,
  IUrlResolver,
  LoadOptions,
  PlaybackMetrics,
  PlayerExperimental,
  PlayerReport,
  PluginCtorWithId,
  ResolvedUrl,
  SetupState,
  Translations,
  UrlCategory,
} from '../index';
import type { CastMethods } from './cast-methods';
import type { ErrorMethods } from './error-methods';
import type { PlaybackMethods } from './playback-methods';
import type { PluginMethods } from './plugin-methods';
import type { QualityMethods } from './quality-methods';
import type { QueueMethods } from './queue-methods';
import type { TrackMethods } from './track-methods';
import type { ViewMethods } from './view-methods';

/** Type-only view of what `playerCoreMethods` composes onto a player; a per-library class merges it with an interface of its own name. */
export interface ComposedPlayerMethods<T extends BasePlaylistItem = BasePlaylistItem>
  extends PlaybackMethods, QueueMethods<T>, TrackMethods, QualityMethods, CastMethods, ViewMethods, PluginMethods, ErrorMethods {
  /** Bumped only by `item(target)` navigations — distinguishes a real consumer preselection from the queue's default cursor. */
  _currentEpoch: number | undefined;
  /** `startAt` of the last `item()` pick; the setup priming loads that pick again. */
  _pickedStartAt?: number | undefined;
  /** Called by the library when its backend reports the end. */
  _endItem: () => void;

  ready: () => Promise<void>;
  dispose: () => Promise<void>;
  setupState: () => SetupState;
  dispatching: () => ReadonlyArray<string>;

  baseUrl: {
    (): string | undefined;
    (url: string): void;
  };

  audioContext: () => AudioContext | undefined;
  /** Called by the library when it has a new backend; puts the chosen sound output back. */
  _restoreAudioOutput: () => void;
  /** Settles when the last switch of the sound output is done. */
  _audioOutputReady?: Promise<void>;
  experimental: PlayerExperimental;
  t: {
    (key: string, vars?: Record<string, string>): string;
    (PluginClass: PluginCtorWithId, key: string, vars?: Record<string, string>): string;
  };

  language: {
    (): string;
    (lang: string): Promise<void>;
  };

  addTranslations: (bundle: Translations) => void;
  translation: {
    (lang: string, key: string): string | undefined;
    (lang: string, key: string, value: string): void;
  };

  removeTranslations: (prefix: string, lang?: string) => void;

  resolveCueParser: (url: string) => ICueParser | undefined;

  registerTitleTokens: (tokens: Record<string, string>) => void;

  streams: () => ReadonlyArray<string>;
  getStreamFactory: (id: string) => IStreamFactory | undefined;

  load: (item: T, opts?: LoadOptions) => Promise<void>;
  loadQueue: (url: string, parser?: (raw: string) => T[]) => Promise<void>;

  bufferState: () => BufferState;
  isTv: () => boolean;
  isMobile: () => boolean;
  isDesktop: () => boolean;
  device: () => DeviceCapabilities;

  auth: {
    (): Readonly<AuthConfig> | undefined;
    (config: AuthConfig): void;
    (partial: Partial<AuthConfig>): void;
    (clear: null): void;
  };

  refreshAuth: () => Promise<void>;
  resolveUrl: (url: string, category?: UrlCategory) => Promise<ResolvedUrl>;
  urlResolver: {
    (): IUrlResolver | undefined;
    (resolver: IUrlResolver | undefined): void;
  };

  metrics: () => PlaybackMetrics;
  playbackReport: () => Promise<PlayerReport>;
  recordMetric: (name: string, value: number) => void;
  now: () => number;
  announce: (text: string, level?: AriaLiveLevel) => void;

  setPreloadStrategy: (strategy: IPreloadStrategy) => void;
  setTransitionStrategy: (strategy: ITransitionStrategy) => void;
  preloadStrategy: () => IPreloadStrategy;
  transitionStrategy: () => ITransitionStrategy;
}
