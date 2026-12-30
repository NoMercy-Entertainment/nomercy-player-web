// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

export type { ICueParser } from './adapters/cue-parser/ICueParser';
export type { ICueParserRegistry } from './adapters/cue-parser/ICueParserRegistry';
export { parseLrc } from './adapters/cue-parser/lrc';
export type { LrcPayload } from './adapters/cue-parser/lrc';

export { CueParserRegistry } from './adapters/cue-parser/registry';

export { parseSpriteVtt } from './adapters/cue-parser/sprite';

export type { SpriteCue } from './adapters/cue-parser/sprite';

export {
  parseDurationSeconds,
  parseTimestamp,
} from './adapters/cue-parser/timestamp';

export {
  parseVtt,
  parseVttSprite,
  parseVttSubtitles,
} from './adapters/cue-parser/vtt';

export type {
  VttCueSettings,
  VTTSpritePayload,
  VTTSubtitlePayload,
} from './adapters/cue-parser/vtt';

// DOM helpers
export {
  addClasses,
  createButton,
  createElement,
  createSVG,
  removeClasses,
} from './adapters/element-factory';

export type {
  AddClasses,
  AppendTo,
  CreateElement,
} from './adapters/element-factory';

export { domElementFactory } from './adapters/element-factory';
export type { IElementFactory } from './adapters/element-factory';
// Primitives
export { EventEmitter } from './adapters/event-bus/default';
export type { EventHandler, FirehoseHandler, IPlayerEventBus } from './adapters/event-bus/IEventBus';
export { MapEventBus } from './adapters/event-bus/map';
export type { IFetch } from './adapters/fetch/IFetch';
// Language matcher (BCP-47 fallback chain — swap for a custom matching strategy)
export { bcp47FallbackChain } from './adapters/language-matcher';
export type { ILanguageMatcher } from './adapters/language-matcher';
export { LifecycleRegistry } from './adapters/lifecycle-registry/default';

export type { ILifecycleRegistry } from './adapters/lifecycle-registry/ILifecycleRegistry';

export { Logger } from './adapters/logger/default';

export type { ILogger, LoggerOptions } from './adapters/logger/ILogger';

// Media-element backend substrate (shared by audio and video backends)
export {
  attachDomBridgesTo,
  attachHlsOrFallback,
  captureStreamFromElement,
  createAuthorizationXhrSetup,
  createSecondaryAudioElement,
  destroyHlsInstance,
  getMediaKeysFromElement,
  getSinkIdFromElement,
  isHls,
  playsNativeHls,
  primeSecondaryElement,
  resetMediaElement,
  resolveOrCreateMediaElement,
  setMediaKeysOnElement,
  setSinkIdOnElement,
  supportsNativeHls,
  untilAborted,
  waitForMediaElementMetadata,
} from './adapters/media-element';

export type {
  BackendId,
  DomBridgeHandler,
  HlsHandle,
  HlsLoaderConfig,
} from './adapters/media-element';

export {
  BACKEND_LOADER_STATE,
  BACKEND_STATE,
  bridgeBackendPlayState,
  MediaElementBackend,
} from './adapters/media-element';

export type {
  AuthHeaderProvider,
  BackendLifecycleBridgeOptions,
  BackendLifecycleSource,
  BackendLoaderState,
  BackendState,
  HiddenPauseHost,
  MinimalBackendEventPayload,
} from './adapters/media-element';

export type { IMediaBackend, MediaBackendEvents } from './adapters/media-element/IMediaBackend';

// Media list (cursor-aware list — both libs' queue surface delegates here)
export { MediaList } from './adapters/media-list/default';

export type { MediaListEvent } from './adapters/media-list/default';

export type { IMediaList } from './adapters/media-list/IMediaList';

export type { IPlayerMediaList, MediaListEventMap } from './adapters/media-list/IMediaList';

// Platform bundle (wake-lock, network, visibility, capabilities, fullscreen, pip)
export { browserPlatform } from './adapters/platform/browser';

export type {
  DecodeCapability,
  DecodeProfile,
  ICapabilitiesProbe,
  IFullscreenController,
  INetworkMonitor,
  IPipController,
  IPlatform,
  IVisibilityMonitor,
  IWakeLock,
  NetworkType,
} from './adapters/platform/browser';

export { PluginRegistry } from './adapters/plugin-registry/default';

export type { IPluginRegistry, PluginRegistryEntry } from './adapters/plugin-registry/IPluginRegistry';

// Preload + transition strategy interfaces and default implementations
export {
  CrossfadeTransitionStrategy,
  DefaultPreloadStrategy,
  GaplessTransitionStrategy,
} from './adapters/preload/default';

export type {
  CrossfadeCurve,
  IPreloadStrategy,
  ITransitionBackend,
  ITransitionStrategy,
  PreloadAsset,
  PreloadContext,
  TransitionContext,
} from './adapters/preload/default';

export type { VideoCodec } from './adapters/quality/codec-strings';
export { browserDisplayRangeProbe, detectDisplayHdr } from './adapters/quality/display-range';
export type { DisplayRangeProbe } from './adapters/quality/display-range';
export { hdrAbrCeiling, hdrDecision, isHdrUnplayable } from './adapters/quality/hdr-policy';
export type { HdrDecision, HdrOnSdrFallback } from './adapters/quality/hdr-policy';
export { HostState } from './adapters/quality/host-state';
export type { MeasuredMemoryOptions } from './adapters/quality/measured-memory';
export { browserOutputNames } from './adapters/quality/output-names';
export type { OutputNames } from './adapters/quality/output-names';
export type { NamedVerdicts, PlaybackCapabilities } from './adapters/quality/playback-capabilities';
export { browserMediaSupportProbe, browserPlaybackHost } from './adapters/quality/playback-host';
export type { MediaSupportProbe, PlaybackHost } from './adapters/quality/playback-host';
export { PlaybackWatch } from './adapters/quality/playback-watch';

export type { PlaybackSample } from './adapters/quality/playback-watch';

export { abrCeiling, panePixels, sizeAbrCeiling } from './adapters/quality/size-policy';

export { refusalOf, switchReason, unexplainedVerdict } from './adapters/quality/source-events';

export type { SourceChosen, SourceRefused, SourceSwitched } from './adapters/quality/source-events';

export { explanationOf, failureRefusal, measuredPartOf } from './adapters/quality/source-failure';

export type { SourceFailure } from './adapters/quality/source-failure';

export { DEFAULT_LOAD_SIZE_LIMIT, measuredVerdict, SourceJudge } from './adapters/quality/source-judge';

export type {
  JudgedVerdicts,
  MeasuredPart,
  MeasuredResult,
  MeasuredResults,
  SoundFailure,
} from './adapters/quality/source-judge';

export type {
  Container,
  RequestableSource,
  RequestedSource,
  SoundFacts,
  SourceOffer,
  SourceRequest,
  SourceRequester,
  SourceRequestReason,
  SourceVersion,
  VideoFacts,
  VideoRange,
} from './adapters/quality/source-offer';

export { isUnplayable } from './adapters/quality/source-ranking';

export { VariantCapabilities, variantSource } from './adapters/quality/variant-capabilities';

export type {
  VariantCapabilitiesOptions,
  VideoVariant,
} from './adapters/quality/variant-capabilities';

export {
  adaptationVariants,
  BANDWIDTH_SHARE_TO_MOVE_UP,
  BANDWIDTH_SHARE_TO_STAY,
  bandwidthShareToMoveUp,
  bandwidthShareToStay,
  betterVariants,
  bufferToKeep,
  DEFAULT_START_BITRATE_LIMIT,
  isSameCodec,
  isSameFamily,
  judgedNow,
  playsAsWellAs,
  rankVariants,
  startingVariants,
  variantsForNewScreen,
} from './adapters/quality/variant-ranking';

export type { AnsweredVariant, VariantPane } from './adapters/quality/variant-ranking';

export { ERROR_PARTS, REASON_CODES, reasonTextKey } from './adapters/quality/verdicts';

export type {
  ErrorPart,
  Part,
  ReasonCode,
  Verdict,
  Verdicts,
} from './adapters/quality/verdicts';

export type {
  IRealtimeChannel,
  RealtimeFactory,
  RealtimeFactoryOptions,
} from './adapters/realtime/IRealtimeChannel';

// Realtime channel abstraction (WebSocket / SignalR / Socket.IO via factory)
export { nativeWebSocketAdapter } from './adapters/realtime/websocket';

export * from './adapters/recovery/decode-restart';

export * from './adapters/recovery/hls-fault-recovery';
export * from './adapters/recovery/plain-file-fault';

export * from './adapters/recovery/playlist-retry';

export * from './adapters/recovery/probe-signal';

export * from './adapters/recovery/recovery-limits';
export * from './adapters/recovery/source-outage';

export * from './adapters/recovery/stall-watch';

// Shuffle strategy (pluggable queue permutation — swap via setup({ shuffleStrategy }))
export {
  FisherYatesShuffle,
  fisherYatesShuffle,
} from './adapters/shuffle-strategy/default';

export type { IShuffleStrategy } from './adapters/shuffle-strategy/IShuffleStrategy';

export {
  IndexedDBBackend,
  LocalStorageBackend,
  MemoryStorageBackend,
} from './adapters/storage';

export type { IStorage } from './adapters/storage';

// Streams (re-exported here too for convenience; subpath imports also work)
export { HLS_EXT_RE } from './adapters/stream/hls';

export type { IPlayerStreamRegistry, IStreamRegistry } from './adapters/stream/IStreamRegistry';

export type {
  IStreamFactory,
  IStreamSource,
  StreamCapabilities,
  StreamEvent,
  StreamFactoryOptions,
  StreamInterceptor,
  StreamLevel,
  StreamSourceState,
} from './adapters/stream/IStreamSource';

export { StreamRegistry } from './adapters/stream/registry';
export { buildSubtitleFragment } from './adapters/subtitle-renderer/dom';
export type { ISubtitleRenderer } from './adapters/subtitle-renderer/ISubtitleRenderer';

export { createNetworkTranslationLoader } from './adapters/translator/loaders/translation-loader';

export type {
  NetworkTranslationLoader,
  NetworkTranslationLoaderOptions,
} from './adapters/translator/loaders/translation-loader';

export { getLazyTranslationLoader, translationsFromGlob } from './adapters/translator/loaders/translations-glob';
export type { GlobModule } from './adapters/translator/loaders/translations-glob';

// Translator (i18n engine — swap for i18next / FormatJS / custom)
export { DefaultTranslator } from './adapters/translator/translator';

export type {
  DefaultTranslatorOptions,
  ITranslator,
} from './adapters/translator/translator';

// Player core — shared logic composed onto NMMusicPlayer + NMVideoPlayer
// prototypes via `composeMixins`. Lives here so neither library can drift
// from the spec; one fix lands once and applies everywhere.
export {
  authMethods,
  baseUrlAudioContextMethods,
  containerClassEmitMethods,
  cueParserMethods,
  experimentalDescriptor,
  i18nMethods,
  initPlayerCoreState,
  KIT_VERSION,
  lifecycleMethods,
  playerCoreMethods,
  playerStateMethods,
  playQueueMethods,
  pluginError,
  pluginRegistrationMethods,
  queueMethods,
  resolvePlayerConstructor,
  resourceError,
  setPlayerAudioContext,
  stateError,
  stateMethods,
  timeMethods,
  transportMethods,
  volumeMethods,
} from './base-player';

export { claimPlayerInstance } from './base-player';
export type { PlayerCtorResolution, PlayerMountTarget } from './base-player';
export { preloadStrategyMethods } from './base-player';

// URL-param auth helper for non-HLS / native-HLS-fallback element.src paths
export { appendAuthTokenParam } from './core/append-auth-token-param';
// Auth-aware fetch (shared between Plugin.fetch and the player core's setup-time loads)
export { authFetch, isAuthError, isNetworkError } from './core/auth-fetch';

export type { AuthFetchOptions } from './core/auth-fetch';

export { computeBackoff } from './core/auth-fetch/attempt';

export { retryConfigFor } from './core/auth-fetch/policy';

// "en", "eng" and "ger"/"deu" forms of one language compare equal after this.
export { BufferBudget } from './core/bufferBudget';

export type { BufferConfig } from './core/bufferBudget';

// Malformed-chapter safety net — gap-fills a Chapter[] against a known duration
export { CHAPTER_GAP_EPSILON_SECONDS, fillChapterGaps } from './core/chapters/fill-gaps';

export type { ChapterGapFillResult } from './core/chapters/fill-gaps';
export { CHAPTER_GRACE_SECONDS } from './core/chapters/grace';

// Mixin + factory
export { composeMixins } from './core/compose';

export { mergeConfig } from './core/config-merge';
// Cues
export { createCueList, createMutableCueList } from './core/cues/cue';

export type { Cue, CueList, MutableCueList } from './core/cues/cue';

export { CueTracker } from './core/cues/tracker';

export type { CueTrackerOptions } from './core/cues/tracker';

// Shared cancellable-event dispatcher (used by both kit transport mixins and Plugin.dispatchBefore)
export { runDispatchBefore } from './core/dispatch';

export type {
  BeforeDispatchOutcome,
  DispatchBeforeOpts,
  DispatchTarget,
} from './core/dispatch';

// Generic format / escape / clamp utilities (shared across all player packages)
export {
  clampVolume,
  escapeHtml,
  formatDuration,
  formatSeconds,
} from './core/format';

export { chapterTimes, DEFAULT_SUBTITLE_STYLE } from './core/mixins/media-tracks';
export { normalizeLanguage } from './core/mixins/sidecar-util';

export { CROSSFADE_SECONDS, SKIP_SECONDS } from './core/playback-methods';
export type { PlatformLie, PlayerReport } from './core/playback-report';
// Plugin runtime
export type { ComposedPlayerMethods } from './core/player-surface';

export type { AnyPlugin } from './core/plugin';

export { Plugin, PluginThrow } from './core/plugin';

export type {
  BeforeDispatchResult,
  DispatchBeforeOptions,
  FetchOptions,
  PluginRecoveryAction,
  PluginState,
  ThrowPayload,
} from './core/plugin';

export { buildResolvedUrl, joinPrefix } from './core/resolved-url';

// Title-token interpolation engine (generic %<LETTER><digits> → t() resolver)
export { interpolateTitleTokens } from './core/title-tokens';

export type { TokenRegistry } from './core/title-tokens';

export { CHAPTER_RESTART_SECONDS } from './core/track-methods';
export { installV1TranslationShims, isV1TranslationEntryList, v1DeprecationMessage } from './core/v1-compat';

export type { V1TranslationEntry, V1TranslationShimTarget } from './core/v1-compat';

// Perceptual volume curve — maps linear 0..1 slider position to gain amplitude
export { perceptualGain } from './core/volume-curve';

// Errors
export {
  AuthError,
  browserPolicyError,
  BrowserPolicyError,
  DEFAULT_RETRY_POLICY,
  DrmError,
  formatCode,
  makeCode,
  mediaFormatError,
  MediaFormatError,
  NetworkError,
  NotImplementedError,
  parseCode,
  PlayerError,
  PluginError,
  ResourceError,
  SEVERITY,
  SEVERITY_LEVEL,
  StateError,
  StreamError,
  VENDOR,
} from './errors';

export type {
  CodeFields,
  ErrorScope,
  IRetryPolicy,
  PlayerErrorEvent,
  PlayerErrorInit,
  RetryConfig,
  Severity,
} from './errors';

export { makePlayerErrorEvent } from './errors';

export { partOfReason, reasonOfStatus } from './errors/reason';

// i18n — default English bundle + Dutch bundle (audit I7)
export { defaultTranslations, enTranslations } from './i18n/en';
export { nlTranslations } from './i18n/nl';
// Audio-graph + canvas plugins (opt-in, layered) — every Web Audio / canvas
// plugin builds on these. Apps that don't add them pay zero AudioContext /
// canvas / RAF cost.
export { audioGraphPlugin, AudioGraphPlugin } from './plugins/audio-graph';

export type {
  AudioGraphEvents,
  AudioGraphOptions,
} from './plugins/audio-graph';

export { canvasPlugin, CanvasPlugin } from './plugins/canvas';

export type {
  CanvasEvents,
  CanvasOptions,
  CanvasRenderFn,
} from './plugins/canvas';

export {
  CastError,
  CastErrorCodes,
  castSenderPlugin,
  CastSenderPlugin,
} from './plugins/cast-sender';

export type {
  CastConnection,
  CastLaunch,
  CastMediaInfo,
  CastMediaMetadata,
  CastReceiverSettings,
  CastRemoteChange,
  CastRemoteSession,
  CastRoute,
  CastSenderEvents,
  CastSenderIdentity,
  CastSenderOptions,
  ChromeCastMediaCtors,
} from './plugins/cast-sender';

export { CastBackend, wrapBackend } from './plugins/cast-sender/castBackend';
export { drmPlugin, DrmPlugin } from './plugins/drm';
export type { DrmEvents, DrmOptions } from './plugins/drm';
export { embedPlugin, EmbedPlugin } from './plugins/embed';

export type {
  EmbedCommand,
  EmbedEventMessage,
  EmbedOptions,
} from './plugins/embed';

export { equalizerPlugin, EqualizerPlugin } from './plugins/equalizer/index';

export type {
  EqBand,
  EqPreset,
  EqualizerEvents,
  EqualizerOptions,
} from './plugins/equalizer/index';

export { mixerPlugin, MixerPlugin } from './plugins/mixer';

export type { MixerEvents, MixerOptions } from './plugins/mixer';

export { spectrumPlugin, SpectrumPlugin } from './plugins/spectrum';
export type { SpectrumOptions } from './plugins/spectrum';
// Shared pieces of the v1 compatibility plugins
export { V1CompatPlugin } from './plugins/v1-compat';
export type { V1CompatMethods } from './plugins/v1-compat';
export { FrameDataTexture, GpuSurface, VisualizationPlugin } from './plugins/visualization';

export type {
  GpuSurfaceOptions,
  VisualizationFrame,
  VisualizationOptions,
} from './plugins/visualization';

export { volumeMemoryPlugin, VolumeMemoryPlugin } from './plugins/volume-memory';
export type { VolumeMemoryOptions } from './plugins/volume-memory';

// Core types
export type {
  ActionOptions,
  ActionSource,
  AriaLiveLevel,
  AudioTrack,
  AuthConfig,
  AuthHeaderValue,
  BaseEventMap,
  BasePlayerConfig,
  BasePlaylistItem,
  BeforeEvent,
  CanPlayResult,
  CastConfig,
  CastCredentials,
  CastTarget,
  Chapter,
  CueEventPayload,
  CurrentAudioTrackSelection,
  CurrentQualitySelection,
  CurrentSubtitleSelection,
  DeviceCapabilities,
  DrmConfig,
  IPlayer,
  IPlayerBackend,
  IUrlResolver,
  LoadOptions,
  LogLevel,
  LogSink,
  PlaybackMetrics,
  PlaybackSnapshot,
  PlayerConstructorId,
  PlayerExperimental,
  PlayerPhase,
  PluginAdvisory,
  PluginCtorWithId,
  PluginSpec,
  PreventedReason,
  QualityLevel,
  RequireSpec,
  ResolvedUrl,
  SidecarSubtitleInput,
  SubtitleCue,
  SubtitleCueChange,
  SubtitleStyle,
  SubtitleTrack,
  TimeState,
  TranslationLoader,
  Translations,
  UrlCategory,
  UrlResolverContext,
  WithCurrentItem,
  WithOptions,
} from './types';

export {
  AudioTrackState,
  BufferState,
  CastState,
  NetworkState,
  PlayState,
  QualityState,
  RepeatState,
  SetupState,
  ShuffleState,
  VisibilityState,
  VolumeState,
} from './types';

export type { FrameCount, LiveSyncOptions, PlayingLevel } from './types/stream';
