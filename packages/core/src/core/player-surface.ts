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
  CastState,
  CastTarget,
  DeviceCapabilities,
  ICueParser,
  IPlatform,
  IPlayer,
  IPreloadStrategy,
  IStreamFactory,
  ITransitionStrategy,
  IUrlResolver,
  LoadOptions,
  NetworkState,
  PlaybackMetrics,
  PlayerExperimental,
  PlayerReport,
  Plugin,
  PluginCtorWithId,
  ResolvedUrl,
  SetupState,
  Translations,
  UrlCategory,
  VisibilityState,
} from '../index';
import type { PlaybackMethods } from './playback-methods';
import type { QualityMethods } from './quality-methods';
import type { QueueMethods } from './queue-methods';
import type { TrackMethods } from './track-methods';

/** Type-only view of what `playerCoreMethods` composes onto a player; a per-library class merges it with an interface of its own name. */
export interface ComposedPlayerMethods<T extends BasePlaylistItem = BasePlaylistItem>
  extends PlaybackMethods, QueueMethods<T>, TrackMethods, QualityMethods {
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
  platform: () => IPlatform;

  baseUrl: {
    (): string | undefined;
    (url: string): void;
  };

  audioContext: () => AudioContext | undefined;
  experimental: PlayerExperimental;
  errorText: IPlayer['errorText'];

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

  registerCueParser: (parser: ICueParser, prepend?: boolean) => void;
  unregisterCueParser: (id: string) => void;
  resolveCueParser: (url: string) => ICueParser | undefined;

  registerTitleTokens: (tokens: Record<string, string>) => void;

  bumpActivity: () => void;
  activityTracking: {
    (): boolean;
    (enabled: boolean): void;
  };

  addPlugin: <P extends Plugin<any, any, any>>(PluginClass: PluginCtorWithId & (new () => P), opts?: P['opts']) => this;
  getPlugin: <P extends object>(PluginClass: PluginCtorWithId & (new () => P)) => P | undefined;
  getPluginById: <P extends object = object>(id: string) => P | undefined;
  removePlugin: <P extends Plugin<any, any, any>>(PluginClass: PluginCtorWithId & (new () => P)) => void;
  removePluginById: (id: string) => void;
  plugins: () => ReadonlyArray<Plugin>;
  enabledPlugins: () => ReadonlyArray<Plugin>;

  registerStream: (factory: IStreamFactory, prepend?: boolean) => this;
  unregisterStream: (id: string) => this;
  streams: () => ReadonlyArray<string>;
  getStreamFactory: (id: string) => IStreamFactory | undefined;

  load: (item: T, opts?: LoadOptions) => Promise<void>;
  loadQueue: (url: string, parser?: (raw: string) => T[]) => Promise<void>;

  bufferState: () => BufferState;
  networkState: () => NetworkState;
  streamState: () => string;
  visibilityState: () => VisibilityState;
  isTv: () => boolean;
  isMobile: () => boolean;
  isDesktop: () => boolean;
  device: () => DeviceCapabilities;

  audioOutputs: () => Promise<MediaDeviceInfo[]>;
  selectAudioOutput: () => Promise<MediaDeviceInfo | null>;
  audioOutput: {
    (): Promise<string | null>;
    (deviceId: string): Promise<void>;
  };

  castState: () => CastState;
  transferTo: (target: CastTarget) => Promise<void>;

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
