// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  AudioTrack,
  AuthConfig,
  BasePlaylistItem,
  Chapter,
  ComposedPlayerMethods,
  CurrentQualitySelection,
  FrameCount,
  HostState,
  IPlayer,
  IStreamSource,
  TimeState as KitTimeState,
  SpriteCue,
  SubtitleCueChange,
  SubtitleTrack,
} from '@nomercy-entertainment/nomercy-player-core';
import type { IChapterSource } from './adapters/chapter-source/IChapterSource';
import type { ISubtitleStyleStore } from './adapters/subtitle-style-store/ISubtitleStyleStore';
import type { IThumbnailSource } from './adapters/thumbnail-source/IThumbnailSource';
import type {
  BackendEvent,
  BackendEventPayload,
  IVideoBackend,
  VideoBackendKind,
} from './adapters/video-backend/IVideoBackend';
import type { SubtitleChoice } from './player/track-language-memory';
import type { VideoTrackCommands, VideoTrackMethods } from './track-methods';
import type {
  IVideoPlayer,
  SegmentBoundaryPayload,
  SegmentOptions,
  SidecarTracksInput,
  Stretching,
  VideoEventMap,
  VideoPlayerConfig,
  VideoPlaylistItem,
  VideoRect,
} from './types';
import {
  authFetch,
  bridgeBackendPlayState,
  browserPlatform,
  browserPlaybackHost,
  BrowserPolicyError,
  claimPlayerInstance,
  composeMixins,
  EventEmitter,
  GaplessTransitionStrategy,
  isHls,
  makePlayerErrorEvent,
  normalizeLanguage,
  NotImplementedError,
  parseSpriteVtt,
  playerCoreMethods,
  playsNativeHls,
  SourceJudge,
  stateError,
  wrapBackend,
} from '@nomercy-entertainment/nomercy-player-core';
import { cueFromFrame } from './adapters/thumbnail-source/vtt-sprite';
import { Html5VideoBackend } from './adapters/video-backend/html5';
import {
  canFloat,
  ownsFullscreen,
  ownsPip,
  setFullscreen,
  setPip,
} from './player/display';
import { FrameCounter } from './player/frameCounter';
import { readItemImage } from './player/itemImage';
import { NextItemWarmup } from './player/next-item-warmup';
import { normalizeVideoPlaylistItem } from './player/normalize-item';
import { VideoPreloadStrategy } from './player/preload';
import { withSidecarTracks } from './player/sidecar-tracks';
import { isValidStartTime, pickStartItem, resumeTimeOf } from './player/start-selection';
import {
  matchAudioTrack,
  matchSubtitleTrack,
  sameSubtitleTrack,
  SUBTITLES_OFF,
  TrackLanguageMemory,
} from './player/track-language-memory';
import { lookupCue, resolveSpriteUrl } from './plugins/desktop-ui/helpers/sprite';
import { titleTokenTranslations } from './plugins/desktop-ui/i18n/token-bundle';
import { VideoPreferencesPlugin } from './plugins/video-preferences';
import {
  AudioTrackState,
  FullscreenState,
  paintedRect,
  PipState,
  SubtitleState,
  TheaterState,
} from './types';

export type { IChapterSource } from './adapters/chapter-source/IChapterSource';
export { VttChapterSource } from './adapters/chapter-source/vtt-chapters';

export type { ISubtitleStyleStore } from './adapters/subtitle-style-store/ISubtitleStyleStore';
export { StorageBackedSubtitleStyleStore } from './adapters/subtitle-style-store/storage-backed';
export type { IThumbnailSource, ThumbnailFrame } from './adapters/thumbnail-source/IThumbnailSource';

export { VttSpriteThumbnailSource } from './adapters/thumbnail-source/vtt-sprite';
export { Html5VideoBackend } from './adapters/video-backend/html5';

// Adapter ports + default implementations.
export type {
  BackendEvent,
  BackendEventPayload,
  BackendLoaderState,
  BackendState,
  IVideoBackend,
  SubtitleCue,
  SubtitleCueChange,
  VideoBackendKind,
} from './adapters/video-backend/IVideoBackend';

export { VideoPreloadStrategy } from './player/preload';
export { VideoPreferencesPlugin };
// Plugins re-exported from the main barrel for ergonomic imports.
export { KeyHandlerPlugin } from './plugins/key-handler';
export { V1VideoCompatPlugin } from './plugins/v1-compat';

export type { VideoPreferencesOptions } from './plugins/video-preferences';

export type {
  AudioTrackRef,
  ChapterRef,
  FontTrackRef,
  HtmlPreloadMode,
  IVideoPlayer,
  SegmentBoundaryPayload,
  SegmentEndBehaviour,
  SegmentOptions,
  SidecarTracksInput,
  Stretching,
  SubtitleTrackRef,
  VideoBackendFactory,
  VideoEventMap,
  VideoPlayerConfig,
  VideoPlaylistItem,
  VideoRect,
  WatchProgress,
} from './types';

export { containedRect, paintedRect } from './types';

export {
  AudioTrackState,
  FullscreenState,
  PipState,
  PlayState,
  QualityState,
  RepeatState,
  ShuffleState,
  SubtitleState,
  TheaterState,
  VolumeState,
} from './types';

export type { QualityLevel } from './types';

/** Deprecated. Import from core. */
export { DEFAULT_RECOVERY_LIMITS } from '@nomercy-entertainment/nomercy-player-core';

/** Deprecated. Import from core. */
export type { FaultRecoveryOptions, LiveSyncOptions, RecoveryLimits } from '@nomercy-entertainment/nomercy-player-core';

export type {
  AudioTrack,
  Chapter,
  SidecarSubtitleInput,
  SubtitleTrack,
} from '@nomercy-entertainment/nomercy-player-core';

const _instances: Map<string, NMVideoPlayer<BasePlaylistItem>> = new Map();
const PREVIEW_TIMEOUT_MS = 5000;
const POSTER_TIMEOUT_MS = 15_000;

/**
 * Match a target language tag against a list of candidate tags.
 * Returns the index of the first exact match; falls back to the first
 * prefix match (e.g. `'en'` matches `'en-US'`, or vice-versa).
 * Returns `-1` when no match is found.
 */
function _matchLanguage(candidates: Array<string | undefined>, target: string): number {
  const lower = target.toLowerCase();
  const base = (tag: string): string | undefined => normalizeLanguage(tag.split('-')[0]);
  let prefixMatch = -1;
  let codeMatch = -1;

  for (let i = 0; i < candidates.length; i++) {
    const lang = candidates[i]?.toLowerCase();

    if (!lang) continue;

    if (lang === lower)
      return i;

    if (prefixMatch < 0 && (lang.startsWith(`${lower}-`) || lower.startsWith(`${lang}-`))) {
      prefixMatch = i;
    }

    // "en" and "eng" name one language: an account setting and a manifest may use either form.
    if (codeMatch < 0 && base(lang) === base(lower)) {
      codeMatch = i;
    }
  }

  return prefixMatch >= 0
    ? prefixMatch
    : codeMatch;
}

function isForcedSubtitle(track: SubtitleTrack): boolean {
  return track.forced === true || track.type === 'sign' || track.type === 'forced';
}

export interface NMVideoPlayer<T extends VideoPlaylistItem = VideoPlaylistItem> extends ComposedPlayerMethods<T>, VideoTrackMethods {}

/**
 * Headless video player. Plugin-driven, event-driven, no UI in core.
 *
 * Shared player logic (lifecycle, transport, queue, state, volume, time,
 * plugins, i18n, cue parsers, baseUrl, audioContext, experimental override
 * surface) is composed onto the prototype from `playerCoreMethods` exported by
 * `@nomercy-entertainment/nomercy-player-core` — the LOGIC lives there, not
 * here. NMVideoPlayer adds only:
 *
 *  - The per-library registry (own `_instances` Map)
 *  - The three-form factory constructor + the `videoElement` field
 *  - Library-typed method declarations (so consumers see `PlayState`, etc.,
 *    not the kit's internal string token — runtime impl comes from the mixin)
 *  - Video-specific stubs (fullscreen, pip, theater, subtitle toggles, etc.)
 */
// eslint-disable-next-line ts/no-unsafe-declaration-merging -- composeMixins sets these members at runtime
export class NMVideoPlayer<T extends VideoPlaylistItem = VideoPlaylistItem>
  extends EventEmitter<VideoEventMap<T>>
  implements IPlayer<VideoEventMap<T>>, IVideoPlayer<T>, VideoTrackCommands {
  playerId: string = '';
  container!: HTMLElement;
  videoElement: HTMLVideoElement | undefined;

  get id(): string {
    return this.playerId;
  }

  /**
   * Phantom brand — never assigned at runtime. Declared explicitly here so
   * `PlayerEventMap<NMVideoPlayer<T>>` resolves to `VideoEventMap<T>` without
   * TypeScript having to walk the `EventEmitter` inheritance chain (which
   * stalls in conditional-type inference for complex class hierarchies).
   */
  declare readonly __eventMap__: VideoEventMap<T>;

  declare options: VideoPlayerConfig<T>;

  // Kit-managed state fields — set by initPlayerCoreState, declared here
  // so class methods can access them without casts.
  private declare _onCanPlay: () => void;
  private declare _onPlaying: () => void;
  private declare _sourceJudge: SourceJudge;
  private declare _hostState: HostState | undefined;
  private declare _offered: { viewer?: unknown; isRequested?: boolean } | undefined;
  private declare _playState: string;

  // The methods composed from `playerCoreMethods` are typed by
  // `ComposedPlayerMethods`; only the video-typed entry point is declared here.
  declare setup: (config: VideoPlayerConfig<T>) => this;

  /** @internal */
  declare private _checkItemEndingSoon: (currentTime: number, duration: number) => void;
  /** @internal */
  declare private _timeStateAt: (position: number) => KitTimeState;
  declare private _syncDuration: (seconds: number) => void;
  /** @internal */
  declare private _mediaIsStale: (() => boolean) | undefined;
  /** @internal */
  declare private _itemStopped: ((
    cause: unknown,
    place?: { atSeconds?: number; id?: string },
  ) => void) | undefined;

  /** @internal */
  declare private _sourceMeasured: ((
    measured: BackendEventPayload['source:measured'],
  ) => void) | undefined;

  /** @internal */
  declare private _playerHost: () => HostState;
  /** @internal */
  declare private _swapSidecarTracks: (item: VideoPlaylistItem) => Promise<boolean>;
  /** @internal */
  declare private _audioTrackApplied: ((index: number) => void) | undefined;
  /** @internal */
  declare private _pendingAudioApply: { language?: string } | undefined;
  /** @internal */
  declare _chapterLoader: ((item: BasePlaylistItem) => Promise<Chapter[]>) | undefined;
  /** @internal */
  declare _chapterSource: IChapterSource | undefined;
  private declare _rawAuth: () => AuthConfig | undefined;
  private previewRequest: AbortController | undefined;
  private previewSource: IThumbnailSource | undefined;
  private previewLookup: ((seconds: number) => SpriteCue | null) | undefined;

  constructor(id?: string | number) {
    super();
    // The registry stores the base generic; concrete T is narrowed at retrieval.
    const existing = claimPlayerInstance(this as unknown as NMVideoPlayer<BasePlaylistItem>, id, _instances, 'NMVideoPlayer');

    if (existing) {
      return existing as unknown as this; /* mixin return-override: TS cannot narrow constructor return through the mixin chain */
    }

    // Asked before the first load too, when there is no backend yet.
    this._sourceJudge = new SourceJudge({
      host: () => browserPlaybackHost(playsNativeHls(
        document.createElement('video'),
        this.options?.preferHlsJs ?? false,
      ), this.audioContext(), this.options?.displayRangeProbe),
      measured: (source, track) => this._hostState?.memory.find(source, track),
      restrictions: () => this._hostState?.judgeOptions().restrictions() ?? [],
    });

    this.registerTitleTokens({
      S: 'plugin.desktop-ui.token.season',
      E: 'plugin.desktop-ui.token.episode',
    });

    this.on('item', (data) => {
      const item = data?.item;

      this._subtitlePickedOnItem = false;
      this._applyPosterForRaw(readItemImage(item));
      this._nextItemWarmup.onItemChange(item?.id);
      this.prepareThumbnails(item);

      if (this._backend) {
        this._recordFrames(this._frameCounter.restart(this._backend.mediaElement()));
      }
    });

    this.on('time', ({ time, duration }) => {
      this._nextItemWarmup.onTime(time, duration);
    });

    // Apply the incoming item's poster BEFORE backend.load() clears the
    // element src — this ensures the browser shows the new poster image
    // during the blank window between the old source being removed and the
    // first frame of the new source painting.
    this.on('beforeLoad', (event) => {
      const item: unknown = event?.data?.item;
      const raw = item
        ? readItemImage(item)
        : undefined;

      this._applyPosterForRaw(raw);
    });

    // Auto-advance on natural end — enabled by default, disabled when an
    // external orchestrator (Cast sync, WebSocket) drives next() instead.
    this.on('ended', () => {
      if (this.options?.autoAdvance === false) return;

      performance.mark('nm:auto-advance:ended');

      void this.next({ source: 'auto-advance' }).catch((err: unknown) => {
        this.options?.logger?.warn?.('[autoAdvance] next() failed on ended', err);
      });
    });

    // Auto-select default subtitle / audio language tracks once the
    // backend has populated its track lists (signalled by mediaReady).
    this.on('mediaReady', () => {
      this._applyDefaultTracks();
      this._emitVideoRect();
    });

    this.on('audioTrackState', ({ state }) => {
      if (state === AudioTrackState.DEFAULT) {
        this._automaticAudioIndex = null;
      }
    });

    this.on('audioTrack', ({ id }) => {
      if (id === null) return;

      if (id !== this._automaticAudioIndex) {
        this._automaticAudioIndex = null;
      }

      this.languageMemory.rememberAudio(this.audioTracks()[id]?.language);
      this._followSound();
    });

    this.on('subtitle', ({ track, itemChange }) => {
      // Neither a default nor the old index on a new item is the viewer's pick.
      if (this._selectingDefaults || itemChange) return;

      this._subtitlePickedOnItem = true;

      this.languageMemory.rememberSubtitle(
        track === null
          ? SUBTITLES_OFF
          : this.subtitles()[track],
      );
    });

    // Re-emit videoRect on signals that change the displayed content rect.
    this.on('duration', () => { this._emitVideoRect(); });
    this.on('fullscreen', () => { this._emitVideoRect(); });

    this.on('quality:requested', ({ level }) => {
      this.selectedLevel = level === 'auto'
        ? undefined
        : this.qualityLevels().find((entry) => entry.index === level);
    });

    // Apply defaultQuality once so a viewer's choice survives subsequent manifests.
    this.on('levels', () => {
      if (this._defaultQualityApplied) return;

      const quality = this.options?.defaultQuality;

      if (quality === undefined) return;

      this._defaultQualityApplied = true;

      try {
        this.quality(quality);
      } catch { /* backend may not be ready yet — ignore */ }
    });
  }

  readonly _nextItemWarmup = new NextItemWarmup({
    leadSeconds: () => this.options?.preloadLeadSeconds ?? 0,
    segments: () => this.options?.preloadSegments ?? 3,
    next: () => this.peekNext(),
    resolveUrl: async (item) => (await this.resolveUrl(item.url ?? '', 'media')).href,
    backend: () => this._backend,
    bufferedAhead: () =>
      this._backend
        ? this._backend.buffered() - this._backend.currentTime()
        : 0,
    environment: () => ({
      online: typeof navigator === 'undefined' || navigator.onLine !== false,
      saveData: typeof navigator !== 'undefined' && Reflect.get(Reflect.get(navigator, 'connection') ?? {}, 'saveData') === true,
    }),
  });

  private _languageMemoryInstance: TrackLanguageMemory | undefined;

  /**
   * Carries the viewer's chosen audio / subtitle language across items. Built
   * on first use — `options` is not assigned yet when fields initialise.
   */
  private get languageMemory(): TrackLanguageMemory {
    this._languageMemoryInstance ??= new TrackLanguageMemory(this.options?.storage);

    return this._languageMemoryInstance;
  }

  private _wantedPoster: string | null = null;
  private posterRequest: AbortController | undefined;
  private posterObjectUrl: string | undefined;
  private _defaultQualityApplied = false;
  private selectedLevel: CurrentQualitySelection['track'] | undefined;

  private releasePoster(): void {
    this.posterRequest?.abort();
    this.posterRequest = undefined;

    if (this.posterObjectUrl) {
      URL.revokeObjectURL(this.posterObjectUrl);
      this.posterObjectUrl = undefined;
    }
  }

  // The poster attribute sends same-origin cookies even on an anonymous video.
  private async loadAnonymousPoster(raw: string, request: AbortController): Promise<void> {
    const { signal } = request;
    const timeout = setTimeout(() => request.abort(), POSTER_TIMEOUT_MS);

    try {
      const { href } = await this.resolveUrl(raw, 'poster');
      const response = await fetch(href, {
        signal,
        credentials: 'omit',
      });

      if (!response.ok)
        throw new Error(`Poster request returned ${response.status}`);

      const image = await response.blob();

      if (signal.aborted) return;

      this.posterObjectUrl = URL.createObjectURL(image);
      this._wantedPoster = this.posterObjectUrl;
      this._applyPoster();
    } catch (error) {
      if (this.posterRequest === request) {
        this.options?.logger?.warn('Poster unavailable', error);
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  private _applyPosterForRaw(raw: string | undefined): void {
    this.releasePoster();

    if (!raw) {
      this._wantedPoster = null;
      this._applyPoster();

      return;
    }

    const request = new AbortController();

    this.posterRequest = request;

    if (this.auth()?.credentials === 'omit') {
      this._wantedPoster = null;
      this._applyPoster();
      void this.loadAnonymousPoster(raw, request);

      return;
    }

    const isAbsolute = /^[a-z][a-z\d+\-.]*:/iu.test(raw);

    if (isAbsolute) {
      this._wantedPoster = raw;
      this._applyPoster();

      return;
    }

    // Sync best-effort against baseImageUrl so the poster is on the element
    // the same tick beforeLoad fires.
    const base = this.options?.baseImageUrl ?? '';
    const syncGuess = base
      ? base + raw
      : raw;

    this._wantedPoster = syncGuess;
    this._applyPoster();

    // Then upgrade async — only commit if a custom urlResolver returned
    // something different from the basePath concat.
    void this.resolveUrl(raw, 'poster').then((resolved) => {
      if (request.signal.aborted || resolved.href === syncGuess) return;

      this._wantedPoster = resolved.href;
      this._applyPoster();
    });
  }

  private _applyPosterFromCurrentItem(): void {
    const item: unknown = this.item();
    const raw = readItemImage(item);

    this._applyPosterForRaw(raw);
  }

  private _applyPoster(): void {
    const queried = this.container?.querySelector?.('video');

    if (!(queried instanceof HTMLVideoElement)) return;

    const el = queried;
    const want = this._wantedPoster;

    if (want) {
      el.setAttribute('poster', want);
    } else {
      el.removeAttribute('poster');
    }
  }

  private _applyDefaultTracks(): void {
    const subtitle = this._defaultSubtitle();

    if (subtitle !== undefined) {
      this._selectOwnSubtitle(subtitle);
    }

    this._selectDefaultAudio();
  }

  /** True while the player picks a caption itself; such a pick is never remembered. */
  private _selectingDefaults = false;

  /** Core tells the selection after `beforeSubtitle`, so the mark stays until it did. */
  private _selectOwnSubtitle(index: number): void {
    const settle = (): void => {
      this._selectingDefaults = false;
      this.off('subtitle', settle);
      this.off('subtitlePrevented', settle);
    };

    this._selectingDefaults = true;
    this.on('subtitle', settle);
    this.on('subtitlePrevented', settle);
    void this.subtitle(index);
  }

  private _subtitlePickedOnItem = false;

  private _subtitleChoice(): SubtitleChoice | undefined {
    const restore = this.getPlugin(VideoPreferencesPlugin)?.opts?.restoreSubtitle !== false;
    const remembered = this._subtitlePickedOnItem || restore
      ? this.languageMemory.subtitleChoice()
      : undefined;

    if (remembered)
      return remembered;

    if (this.options?.defaultSubtitleLanguage)
      return { language: this.options.defaultSubtitleLanguage };

    return undefined;
  }

  private _followSound(): void {
    if (this._subtitleChoice()) return;

    const index = this._automaticSigns();

    if (index !== undefined) {
      this._selectOwnSubtitle(index);
    }
  }

  private _automaticSigns(): number | undefined {
    const language = this.audioTrack()?.track.language;

    if (!language)
      return undefined;

    const languages = this.subtitles().map((track) =>
      isForcedSubtitle(track)
        ? track.language
        : undefined);
    const index = _matchLanguage(languages, language);
    const current = this.subtitle();

    if (current?.index === index)
      return undefined;

    if (index >= 0)
      return index;

    return current && isForcedSubtitle(current.track)
      ? -1
      : undefined;
  }

  /** `-1` for off; `undefined` when nothing is wanted, or this list does not have it. */
  private _defaultSubtitle(): number | undefined {
    const wanted = this._subtitleChoice();

    if (!wanted)
      return this._automaticSigns();

    if (wanted === SUBTITLES_OFF)
      return -1;

    let tracks: SubtitleTrack[] = [];

    try { tracks = this.subtitles(); } catch { /* not yet available */ }

    const index = matchSubtitleTrack(tracks, wanted, _matchLanguage);

    return index >= 0
      ? index
      : undefined;
  }

  /** @internal */
  _restoreSubtitle(chosen: SubtitleTrack | undefined): void {
    const keepChoice = chosen && (!isForcedSubtitle(chosen) || this._subtitleChoice());
    const kept = keepChoice
      ? sameSubtitleTrack(this.subtitles(), chosen, _matchLanguage)
      : -1;

    this._selectOwnSubtitle(kept >= 0
      ? kept
      : this._defaultSubtitle() ?? -1);
  }

  // Core routes both kinds of switch through audioTrack(). Only defaults can be ranked again.
  private _automaticAudioIndex: number | null = null;

  private _selectDefaultAudio(): void {
    const pendingPick = this._pendingAudioApply;

    // A pick is remembered once it is applied; until then it goes before every default.
    if (pendingPick && !pendingPick.language) return;

    const remembered = this.getPlugin(VideoPreferencesPlugin)?.opts?.restoreAudio === false
      ? undefined
      : this.languageMemory.audioLanguage();
    const audioLang = pendingPick?.language ?? remembered ?? this.options?.defaultAudioLanguage;
    const selectedIdx = this.audioTrackMode() === AudioTrackState.MANUAL
      ? this.audioTrack()?.index ?? null
      : null;

    // Nothing to honour and no selection that could have gone stale — leave
    // the backend alone rather than reading its track list for no reason.
    if (!audioLang && selectedIdx === null) return;

    let audioTracks: AudioTrack[] = [];

    try { audioTracks = this.audioTracks(); } catch { /* not yet available */ }

    const viewerIndex = selectedIdx === this._automaticAudioIndex
      ? null
      : selectedIdx;
    const targetIdx = matchAudioTrack(audioTracks, audioLang, viewerIndex, this.videoElement);

    if (targetIdx !== undefined && targetIdx !== selectedIdx) {
      this._automaticAudioIndex = targetIdx;
      void this.audioTrack(targetIdx);
    }
  }

  /** Test-only: clear the registry. Not part of the public API. */
  static _resetRegistry(): void {
    _instances.clear();
  }

  // ── Stream registration ── composed in via `streamRegistrationMethods` mixin.
  declare resolveCustomStream: (url: string, contentType?: string) => IStreamSource | undefined;

  // ── Backend ──
  private _backend: IVideoBackend | undefined;

  /** @internal */
  _hasBackend(): boolean {
    return this._backend !== undefined;
  }

  live(): boolean {
    return this._backend?.isLive?.() ?? false;
  }

  /** Fetch the media around `seconds` of the current source into memory so a later seek there starts without waiting on the network. */
  async prefetchAt(seconds: number, opts?: { seconds?: number }): Promise<void> {
    await this._backend?.prefetchAt?.(seconds, opts);
  }

  /** Decode the first frame at `seconds` ahead on a hidden standby decoder, so a seek there shows it at once. Needs the `standbyDecoder` option; a no-op without it. */
  async prerollAt(seconds: number): Promise<void> {
    await this._backend?.prerollAt?.(seconds);
  }

  /** `true` when a seek to `seconds` shows its first frame at once. A prefetch alone is not enough: the frame still decodes from its keyframe. */
  isPrerolled(seconds: number): boolean {
    return this._backend?.isPrerolled?.(seconds) ?? false;
  }

  backend(): IVideoBackend;
  backend(kind: VideoBackendKind): Promise<void>;
  backend(kind?: VideoBackendKind): IVideoBackend | Promise<void> {
    if (kind === undefined) {
      if (this._backend)
        return this._backend;

      return this._createBackend('html5');
    }

    return Promise.resolve().then(() => {
      if (this._backend) {
        this._backend.dispose();
        this._backend = undefined;
      }

      this._createBackend(kind);
      this.emit('backend:changed', { kind });

      return this._audioOutputReady;
    });
  }

  /**
   * Construct + fully wire an `IVideoBackend` instance for `kind`, then store
   * it as the active backend. Only `'html5'` has a built-in implementation —
   * other kinds require `options.backendFactory` to supply one. Called
   * lazily by the `backend()` getter on first access, and again by the
   * `backend(kind)` setter after disposing the previous instance.
   */
  private _createBackend(kind: VideoBackendKind): IVideoBackend {
    const factory = this.options?.backendFactory;

    if (!factory && kind !== 'html5') {
      throw new NotImplementedError(
        `No built-in video backend for kind '${kind}'. Supply options.backendFactory to provide one.`,
        'video-backend',
      );
    }

    const instance = factory
      ? factory(kind, this.options)
      : new Html5VideoBackend(this.container);

    this._backend = instance;
    this.videoElement = instance.mediaElement();

    // Authenticated media servers need the Authorization header on every
    // hls.js manifest/segment request. The provider reads the auth config
    // lazily so getter-style tokens (Vue refs, stores) stay live.
    // Read per request rather than captured, so a consumer whose token or
    // rule changes mid-session is not answered from a stale closure.
    // Live config, not `options.auth`: setup seeds it and `player.auth()`
    // updates it, so a rule set after setup reaches media requests too.
    instance.setAuthHeaderProvider?.((url: string) =>
      this._mediaAuthorization(url));

    // Without this the stream registry is seeded and never asked, so
    // `registerStream` records a factory that no load path consults. Only
    // consumer-registered factories are offered: HLS and progressive files
    // stay on the backend's own path exactly as before.
    instance.setStreamResolver?.((url: string, contentType?: string) =>
      this.resolveCustomStream?.(url, contentType));

    // Consumer's HDR-on-SDR policy, read once here rather than normalized
    // into `options` — `hdrDecision`'s own default ('play') applies at the
    // point of use when this was never pushed at all.
    instance.setHdrOnSdrFallback?.(this.options?.hdrOnSdr ?? 'play');
    instance.setLiveSync?.(this.options?.liveSync ?? {});

    instance.setFaultRecovery?.({
      limits: this.options?.recoveryLimits,
      retryPolicy: this.options?.retryPolicy,
      fetch: this.options?.fetch,
      renewSignIn: () => this.refreshAuth(),
      isMadeNow: () => this.item()?.madeWhilePlaying === true || this._offered?.isRequested === true,
    });

    instance.setPreferHlsJs?.(this.options?.preferHlsJs ?? false);
    instance.setStartBitrateLimit?.(this.options?.startBitrateLimit);
    instance.setVideoCodecOrder?.(this.options?.videoCodecOrder);

    if (this.options?.displayRangeProbe) {
      instance.setDisplayRangeProbe?.(this.options.displayRangeProbe);
    }

    instance.setHostState?.(this._playerHost());
    instance.setStandbyDecoder?.(this.options?.standbyDecoder ?? false);

    // Mount the ResizeObserver that keeps videoRect() fresh. Done here so
    // the observer sees the real video element immediately after backend init.
    this._mountVideoRectObserver();

    // Seed muted state from config before any play() call to satisfy
    // the browser's autoplay-with-sound policy. The consumer can
    // always call unmute() after the first user gesture.
    if (this.options?.muted) {
      instance.mute();
    }

    // Native <video controls> — useful when no UI plugin is loaded.
    // Note: loading DesktopUiPlugin or TvKeyHandlerPlugin alongside controls:true
    // results in doubled UI; disable one or the other.
    if (this.options?.controls) {
      instance.mediaElement().controls = true;
    }

    // Ensure _wantedPoster is resolved before applying. queue() pre-positions
    // the cursor without emitting 'current', so _wantedPoster can be null even
    // when a valid current item exists. Read the item directly here.
    if (this._wantedPoster === null && !this.posterRequest) {
      this._applyPosterFromCurrentItem();
    }

    this._applyPoster();

    // Seed _aspectRatio from options.stretching when no explicit aspectRatio()
    // call has overridden it yet (i.e. still at the 'uniform' default).
    // This preserves any value the consumer set via player.aspectRatio(x)
    // before the first load — such calls store the value in _aspectRatio but
    // bail early because videoElement is not yet set.
    if (this.options?.stretching && this._aspectRatio === 'uniform') {
      this._aspectRatio = this.options.stretching;
    }

    this._applyObjectFit(this._aspectRatio);
    this._backendUnwire = [];
    this._wireBackend(instance);

    return instance;
  }

  /** Undo calls for the listeners `_wireBackend` put on the active backend. */
  private _backendUnwire: Array<() => void> = [];
  private readonly _frameCounter = new FrameCounter();

  private _recordFrames(count: FrameCount | null): void {
    if (!count) return;

    this.recordMetric('presentedFrames', count.presented);
    this.recordMetric('droppedFrames', count.dropped);
  }

  /** Put a backend in front of the active one (cast routing); the returned call puts it back. */
  /** @internal */
  _wrapBackend(wrap: (inner: IVideoBackend) => IVideoBackend): () => void {
    return wrapBackend(
      this.backend(),
      wrap,
      () => this._backend,
      (backend) => this._rewireBackend(backend),
    );
  }

  private _rewireBackend(next: IVideoBackend): void {
    for (const unwire of this._backendUnwire) {
      unwire();
    }

    this._backendUnwire = [];
    this._backend = next;
    this._wireBackend(next);
  }

  /** Bridge backend events to the player's phase and its `firstFrame` / `ended` events. */
  private _wireBackend(instance: IVideoBackend): void {
    this._restoreAudioOutput();

    const on = <E extends BackendEvent>(event: E, fn: (data?: BackendEventPayload[E]) => void): void => {
      instance.on(event, fn);
      this._backendUnwire.push(() => { instance.off(event, fn); });
    };

    on('elementswap', (data) => {
      if (data) {
        this.videoElement = data.element;
      }
    });

    on('canplay', () => {
      this._onCanPlay();
    });

    on('ended', () => {
      this.emit('subtitleCue', { cues: [] });
      this._endItem();
    });

    // Sync `_playState` with the actual element. Without this, every
    // natural pause (buffering stall, end-of-media, source swap during
    // load()) leaves `_playState='playing'` lying — `togglePlayback`
    // then sees `playing` and silently calls `pause()` again, so the
    // next user "play" click is a no-op.
    //
    // `pauseGuard` suppresses the transition when the element already
    // reached `ended` — browsers fire `pause` immediately before `ended`
    // at natural completion, and without the guard that produces a
    // spurious `pause` event right before `ended`. `resetEvents` covers
    // both a new source starting to load (`loadstart`) and the current
    // source being cleared (`emptied` — HMR re-mount, manual unload).
    bridgeBackendPlayState<BackendEventPayload>({ on }, {
      isPlaying: () => this._playState === 'playing',
      setPlaying: (playing) => {
        this._playState = playing
          ? 'playing'
          : 'paused';
      },
      onPlay: () => { this.emit('play', undefined); },
      onEncrypted: (payload) => { this.emit('stream:encrypted', payload); },
      onPlaying: () => { this._onPlaying(); },
      onBuffering: (event) => { this.emit(event, undefined); },
      onPause: () => { this.emit('pause', undefined); },
      onReset: () => {},
      pauseGuard: () => !instance.mediaElement().ended,
      resetEvents: ['loadstart', 'emptied'],
      hidden: {
        config: this.options,
        warn: (event) => { this.emit('warning', event); },
      },
    });

    // Bridge backend subtitle cue stream to the player's event
    // surface. Renderers (overlay plugins, debug widgets, a11y
    // tooling) consume this single channel without caring whether
    // the cue originated from a native HLS textTrack, a sidecar
    // VTT (kit-driven), or a future MSE/WebCodecs backend.
    on('subtitleCue', (data?: SubtitleCueChange) => {
      if (!data) return;

      this.emit('subtitleCue', data);
    });

    on('timeupdate', () => {
      // Between a `next()` and the incoming item's mount, this element is
      // still the OUTGOING item's — the cursor already moved. Publishing
      // its position here hands every listener the previous item's
      // position stamped with the new item's identity. Optional call:
      // the dependency range admits a core that predates the reader, and
      // an older core must degrade to the old behaviour, not throw on
      // every tick.
      if (this._mediaIsStale?.()) return;

      const currentTime = instance.currentTime();
      const duration = instance.duration();

      this._syncDuration(duration);

      // The payload is core's full TimeState snapshot, built from the
      // backend's fresh position — the internal slot syncs FROM this event.
      this.emit('time', this._timeStateAt(currentTime));

      // Fire `itemEndingSoon` when the threshold is crossed. The helper is
      // idempotent per item — it latches internally and resets on each load.
      this._checkItemEndingSoon(currentTime, duration);

      this._recordFrames(this._frameCounter.read(instance.mediaElement()));
    });

    on('stream:level-considered', (data) => {
      if (data) {
        this.emit('stream:level-considered', data);
      }
    });

    on('stream:fragment-loaded', (data) => {
      if (data) {
        this.emit('stream:fragment-loaded', data);
      }
    });

    on('loadedmetadata', (data) => {
      if (!data) return;

      if (data.url && (isHls(data.url) || data.manifest)) {
        this.emit('stream:manifest-loaded', { url: data.url });
      }

      // A stream says Infinity until its length is known; that is no length.
      if (Number.isFinite(data.duration) && data.duration > 0) {
        this.emit('duration', { duration: data.duration });
      }
    });

    // A title that does not play yet has no time tick to carry its length.
    on('durationchange', () => {
      if (this._mediaIsStale?.()) return;

      this._syncDuration(instance.duration());
    });

    on('subtitleTracks', () => {
      this.emit('subtitles', { tracks: this.subtitles() });
      this._followSound();
    });

    on('live', (data?: { live: boolean }) => {
      if (data) {
        this.emit('live', data);
      }
    });

    // Bridge buffering / readiness signals so overlay plugins can
    // show/hide the spinner via typed player events.
    on('canplay', () => { this.emit('canplay', undefined); });

    // Bridge track-list availability signals so overlay plugins can
    // update button visibility after the HLS manifest is parsed.
    on('levels', (data) => {
      if (!data) return;

      const selected = this.selectedLevel;

      if (selected) {
        const match = data.levels.find((level) =>
          level.bitrate === selected.bitrate &&
          level.height === selected.height &&
          level.width === selected.width &&
          level.dynamicRange === selected.dynamicRange);

        if (match?.index !== selected.index) {
          this.quality(match?.index ?? 'auto');
        }
      }

      this.emit('levels', data);
    });

    on('level-switched', (data) => {
      if (!data) return;

      const level = instance.qualityLevels({ includeUnsupported: true }).find((entry) => entry.index === data.level);

      this.emit('level-switched', data);

      if (level) {
        this.emit('stream:level-switched', {
          level: data.level,
          label: level.label,
        });
      }
    });

    on('quality:failed', () =>
      this.quality('auto'));

    on('source:chosen', (data) => {
      if (!data) return;

      this.emit('source:chosen', data);
    });

    on('source:refused', (data) => {
      if (!data) return;

      this.emit('source:refused', data);
    });

    on('warning', (data) => {
      if (data) {
        this.emit('warning', makePlayerErrorEvent(data.error, 'warning', data.error.scope));
      }
    });

    on('source:stopped', (data) => {
      this._itemStopped?.(data?.cause, data);
    });

    on('source:measured', (data) => {
      if (data) {
        this._sourceMeasured?.(data);
      }
    });

    on('source:switched', (data) => {
      if (!data) return;

      // The backend only goes to another level by itself, so a pick of the viewer is over.
      if (this.quality() !== 'auto') {
        this.quality('auto');
      }

      this.emit('source:switched', data);
    });

    // Optional call: an older core has no reader and announces the pick at once.
    on('audio-track-switched', (data) => {
      if (data) {
        this._audioTrackApplied?.(data.index);
      }
    });

    on('audioTracks', (data) => {
      if (!data) return;

      this.emit('audioTracks', data);

      // The list can arrive after mediaReady, when the defaults found nothing. While a
      // source of an offer opens, core puts the sound of the viewer back itself.
      if (!this._offered?.viewer) {
        this._selectDefaultAudio();
        this._followSound();
      }
    });
  }

  // ── Video-specific state ──

  private _fullscreenActive = false;

  fullscreen(): FullscreenState;
  fullscreen(state: FullscreenState | boolean): void;
  fullscreen(state?: FullscreenState | boolean): FullscreenState | void {
    const platform = this.platform();
    const ctrl = platform.fullscreen;

    if (state === undefined) {
      if (platform === browserPlatform && ctrl?.isSupported()) {
        return ownsFullscreen(this)
          ? FullscreenState.ON
          : FullscreenState.OFF;
      }

      return this._fullscreenActive || ctrl?.isActive()
        ? FullscreenState.ON
        : FullscreenState.OFF;
    }

    const wantActive = typeof state === 'boolean'
      ? state
      : state === FullscreenState.ON;

    if (!ctrl) {
      throw new BrowserPolicyError({
        code: 'core:policy/fullscreenUnsupported',
        severity: 'error',
        scope: { kind: 'core' },
        message: 'Fullscreen controller not configured. Pass `setup({ platform })` with a fullscreen controller, or use the default `browserPlatform`.',
      });
    }

    const browser = platform === browserPlatform;

    if (browser && !wantActive && !ownsFullscreen(this) && ctrl.isSupported()) return;

    if (!browser || !ctrl.isSupported()) {
      this._reportFullscreen(wantActive);
    }

    void setFullscreen(this, wantActive).catch((error: Error) => {
      this._reportFullscreen(browser
        ? ownsFullscreen(this)
        : ctrl.isActive());

      this.options?.logger?.warn('Fullscreen request failed', error);
    });
  }

  private _reportFullscreen(active: boolean): void {
    if (active === this._fullscreenActive) return;

    this._fullscreenActive = active;
    this.emit('fullscreen', { active });
  }

  private _pipActive = false;

  pip(): PipState;
  pip(state: PipState | boolean): void;
  pip(state?: PipState | boolean): PipState | void {
    const platform = this.platform();
    const ctrl = platform.pip;

    if (state === undefined) {
      if (platform === browserPlatform) {
        return ownsPip(this)
          ? PipState.ON
          : PipState.OFF;
      }

      return this._pipActive || ctrl?.isActive()
        ? PipState.ON
        : PipState.OFF;
    }

    const wantActive = typeof state === 'boolean'
      ? state
      : state === PipState.ON;

    if (!ctrl) {
      throw new BrowserPolicyError({
        code: 'core:policy/pipUnsupported',
        severity: 'error',
        scope: { kind: 'core' },
        message: 'PiP controller not configured. Pass `setup({ platform })` with a PiP controller, or use the default `browserPlatform`.',
      });
    }

    const active = this.pip() === PipState.ON;
    const browser = platform === browserPlatform;

    if (active === wantActive && (browser || active)) return;

    if (browser && wantActive && !canFloat(this.videoElement)) return;

    if (!browser) {
      this._reportPip(wantActive);
    }

    const action = wantActive
      ? setPip(this, this.backend().mediaElement())
      : ctrl.exit();

    void action.then(() => {
      if (browser) {
        this._reportPip(ownsPip(this));
      }
    }).catch((error: Error) => {
      this._reportPip(browser
        ? ownsPip(this)
        : ctrl.isActive());

      this.options?.logger?.warn('Picture-in-picture request failed', error);
    });
  }

  private _reportPip(active: boolean): void {
    if (active === this._pipActive) return;

    this._pipActive = active;
    this.emit('pip', { active });
  }

  private _theaterActive = false;

  theater(): TheaterState;
  theater(state: TheaterState | boolean): void;
  theater(state?: TheaterState | boolean): TheaterState | void {
    if (state === undefined) {
      return this._theaterActive
        ? TheaterState.ON
        : TheaterState.OFF;
    }

    const wantActive = typeof state === 'boolean'
      ? state
      : state === TheaterState.ON;

    this._theaterActive = wantActive;
    this.emit('theater', { active: wantActive });
  }

  /**
   * Whether any subtitle track is currently active.
   *
   * The canonical answer comes from the kit's selection (`subtitle()`)
   * because plugin-rendered subtitles (ASS via libass, image-based
   * VOBSUB / PGS, future formats) render to their own surfaces and never
   * appear in `videoElement.textTracks`. Falls back to scanning `textTracks`
   * for the case where a backend (HLS.js) toggled a native track without
   * routing through `subtitle()`.
   */
  subtitleState(): SubtitleState {
    const sel = this.subtitle();

    if (sel != null && typeof sel.index === 'number' && sel.index >= 0)
      return SubtitleState.ON;

    const tracks = this._backend?.mediaElement?.()?.textTracks;

    if (tracks) {
      for (let i = 0; i < tracks.length; i++) {
        if (tracks[i]!.mode === 'showing')
          return SubtitleState.ON;
      }
    }

    return SubtitleState.OFF;
  }

  // ── Video-specific actions ──
  toggleFullscreen(): void {
    const isActive = this.fullscreen() === FullscreenState.ON;

    this.fullscreen(!isActive);
  }

  togglePip(): void {
    const isActive = this.pip() === PipState.ON;

    this.pip(!isActive);
  }

  toggleTheater(): void {
    const isActive = this.theater() === TheaterState.ON;

    this.theater(!isActive);
  }

  cycleSubtitles(): void {
    let list: SubtitleTrack[] = [];

    try { list = this.subtitles(); } catch { /* tracks API not implemented yet — treat as empty */ }

    if (!list || list.length === 0) return;

    let current = -1;

    try {
      const sel = this.subtitle();

      if (sel != null && typeof sel.index === 'number' && sel.index >= 0) {
        current = sel.index;
      }
    } catch { /* state unavailable — start from off */ }

    // Walk: -1 (off) → 0 → 1 → ... → list.length-1 → -1 (off)
    const next = current >= list.length - 1
      ? -1
      : current + 1;

    this.subtitle(next === -1
      ? null
      : next);
  }

  // cycleAudioTracks — composed in via `mediaTracksMethods` mixin (core, shared with music).

  private _aspectRatio: Stretching = 'uniform';

  private static readonly _OBJECT_FIT_MAP: Record<Stretching, string> = {
    uniform: 'contain',
    fill: 'fill',
    exactfit: 'cover',
    none: 'none',
  };

  aspectRatio(): Stretching;
  aspectRatio(value: Stretching): void;
  aspectRatio(value?: Stretching): Stretching | void {
    if (value === undefined)
      return this._aspectRatio;

    this._aspectRatio = value;
    this._applyObjectFit(value);
    this.emit('aspectRatio', { value });
    this._emitVideoRect();
  }

  cycleAspectRatio(): void {
    const order: Stretching[] = ['uniform', 'fill', 'exactfit', 'none'];
    const idx = order.indexOf(this._aspectRatio);
    const next = order[(idx + 1) % order.length]!;

    this._aspectRatio = next;
    this._applyObjectFit(next);
    this.emit('aspectRatio', { value: next });
    this._emitVideoRect();
  }

  private _applyObjectFit(value: Stretching): void {
    const el = this.videoElement;

    if (!el || !el.style) return;

    el.style.objectFit = NMVideoPlayer._OBJECT_FIT_MAP[value];
  }

  // ── Video geometry ──

  private _videoRectObserver: ResizeObserver | null = null;

  /**
   * The painted picture clipped to the player container, following the
   * current `aspectRatio()` mode. Unchanged for Fit; Stretch and Crop give the
   * container; True size gives the native size, centered and clipped.
   *
   * Returns `null` when the video has no loaded metadata yet.
   * Changes are signalled by the `'videoRect'` event — fired on `mediaReady`,
   * `duration`, `fullscreen`, `aspectRatio`, and a `ResizeObserver` on the
   * container and video element.
   */
  videoRect(): VideoRect | null {
    const video = this.videoElement;

    if (!video) {
      return null;
    }

    const container = this.container;
    const rect = paintedRect(
      this._aspectRatio,
      video.videoWidth,
      video.videoHeight,
      container.clientWidth,
      container.clientHeight,
    );

    return rect;
  }

  private _emitVideoRect(): void {
    const rect = this.videoRect();

    this.emit('videoRect', { rect });
  }

  private _mountVideoRectObserver(): void {
    if (this._videoRectObserver) {
      return;
    }

    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    const observer = new ResizeObserver(() => { this._emitVideoRect(); });

    observer.observe(this.container);

    const video = this.videoElement;

    if (video) {
      observer.observe(video);
    }

    this._videoRectObserver = observer;
  }

  private _teardownVideoRectObserver(): void {
    this._videoRectObserver?.disconnect();
    this._videoRectObserver = null;
  }

  // ── Browser display state ──

  private _platformUnsubscribers: Array<() => void> = [];

  /** Re-emit fullscreen and PiP from the browser's own change events, so the real state wins over the requested one. */
  /** @internal */
  _mountPlatformSubscriptions(): void {
    if (this._platformUnsubscribers.length > 0) {
      return;
    }

    const platform = this.platform();

    if (typeof platform.fullscreen?.subscribe === 'function') {
      this._platformUnsubscribers.push(platform.fullscreen.subscribe((active) => {
        this._reportFullscreen(platform === browserPlatform
          ? ownsFullscreen(this)
          : active);
      }));
    }

    if (typeof platform.pip?.subscribe === 'function') {
      this._platformUnsubscribers.push(platform.pip.subscribe((active) => {
        this._reportPip(platform === browserPlatform
          ? ownsPip(this)
          : active);
      }));
    }
  }

  private _teardownPlatformSubscriptions(): void {
    for (const unsubscribe of this._platformUnsubscribers) {
      unsubscribe();
    }

    this._platformUnsubscribers = [];
  }

  // ── Segment / window playback ──

  private _segmentUnlisten: (() => void) | null = null;

  /**
   * Seek to `opts.startSec` and begin watching for `opts.endSec` on every
   * `'time'` event. When the boundary is reached:
   *
   *   - `'segmentBoundary'` is always emitted first.
   *   - `'loop'`    → seeks back to `startSec`.
   *   - `'hold'`    → pauses at `endSec`.
   *   - `'advance'` → no extra action; playback continues naturally.
   *
   * Replaces any previously active segment window immediately.
   */
  playSegment(opts: SegmentOptions): void {
    this._clearSegmentInternal();

    const { startSec, endSec, onEnd = 'advance' } = opts;

    void this.time(startSec);

    const onTime = ({ time }: { time: number }): void => {
      if (time < endSec) {
        return;
      }

      const payload: SegmentBoundaryPayload = {
        startSec,
        endSec,
        onEnd,
      };

      this.emit('segmentBoundary', payload);

      if (onEnd === 'loop') {
        void this.time(startSec);
      } else {
        if (onEnd === 'hold') {
          if (time > endSec) {
            void this.time(endSec);
          }

          void this.pause();
        }

        this._clearSegmentInternal();
      }
    };

    this.on('time', onTime);

    this._segmentUnlisten = (): void => {
      this.off('time', onTime);
    };
  }

  /** Stop watching the active segment window without seeking or pausing. */
  clearSegment(): void {
    this._clearSegmentInternal();
  }

  private _clearSegmentInternal(): void {
    this._segmentUnlisten?.();
    this._segmentUnlisten = null;
  }

  /**
   * Built-in wire-format adapter, called by the kit's queue ingest pipeline
   * on every item. Accepts the v1 / NoMercy server playlist format (`file`,
   * ms-based `chapters`, `{time, date}` progress, `tracks[]`) and reshapes
   * to the canonical `VideoPlaylistItem` — idempotently, so canonical items
   * pass through unchanged. Consumers reshape app-specific fields with the
   * `transformPlaylistItem` config callback instead of overriding this.
   */
  normalizePlaylistItem(item: BasePlaylistItem): BasePlaylistItem {
    return normalizeVideoPlaylistItem(item);
  }

  thumbnailAt(timeSeconds: number): SpriteCue | null {
    const desktop = this.getPluginById<Pick<IVideoPlayer, 'thumbnailAt'>>('desktop-ui');

    return desktop?.thumbnailAt?.(timeSeconds) ?? this.previewLookup?.(timeSeconds) ?? null;
  }

  /** @internal */
  clearThumbnails(): void {
    this.previewRequest?.abort();
    this.previewSource?.unload();
    this.previewLookup = undefined;
    this.previewSource = undefined;
    this.previewRequest = undefined;
  }

  private prepareThumbnails(item?: VideoPlaylistItem): void {
    this.clearThumbnails();

    if (!item || this.getPluginById('desktop-ui')) return;

    const source = this.options?.thumbnailSource?.();
    const url = resolveSpriteUrl(item);

    if (!source && !url) return;

    this.previewSource = source;
    this.previewRequest = new AbortController();
    const { signal } = this.previewRequest;

    void this.loadThumbnails(item, signal, source, url).catch(() => {
      if (!signal.aborted) {
        this.options?.logger?.warn?.('Thumbnail source could not be loaded');
      }
    });
  }

  private async loadThumbnails(item: VideoPlaylistItem, signal: AbortSignal, source?: IThumbnailSource, url?: string): Promise<void> {
    if (source) {
      if (await source.load(item) && !signal.aborted) {
        this.previewLookup = (time) => cueFromFrame(source.lookup(time));
      }

      return;
    }

    if (!url) return;

    const spriteUrl = (await this.resolveUrl(url, 'image')).href;
    const auth = this._rawAuth();
    const { fetch, baseUrl } = this.options;
    const text = await authFetch<string>({
      url: spriteUrl,
      signal,
      ...(auth
        ? { auth }
        : {}),
      ...(fetch
        ? { fetch }
        : {}),
      ...(baseUrl
        ? { baseUrl }
        : {}),
      responseType: 'text',
      timeoutMs: this.options.chapterFetchTimeoutMs ?? PREVIEW_TIMEOUT_MS,
    });

    if (signal.aborted) return;

    const cues = parseSpriteVtt(text, spriteUrl);

    this.previewLookup = (time) => lookupCue({
      cues,
      spriteUrl,
    }, time);
  }

  /** Rejects with `core:media-tracks/no-active-item` when no item is loaded. */
  async replaceSidecarTracks(input: SidecarTracksInput): Promise<void> {
    const item = this.item();

    if (!item)
      throw stateError('core:media-tracks/no-active-item', 'replaceSidecarTracks() called with no active item.');

    if (await this._swapSidecarTracks(withSidecarTracks(item, input))) {
      this.prepareThumbnails(this.item() ?? undefined);
      this.emit('previews', { url: this.item()?.previewSpriteUrl });
    }
  }

  /** @internal */
  declare _mediaAuthorization: (url: string) => string | undefined;

  _disposeBackend(): void {
    this.releasePoster();
    this._clearSegmentInternal();
    this._teardownVideoRectObserver();
    this._teardownPlatformSubscriptions();

    try { this._backend?.dispose?.(); } catch { /* defensive — kit must still finish disposing */ }

    this._backend = undefined;
    this.videoElement = undefined;
    _instances.delete(this.playerId);
  }
}

// Compose every shared player method onto the prototype. The kit's logic
// gets wired into the class here — no inheritance, no per-library duplication.
composeMixins(NMVideoPlayer.prototype, ...playerCoreMethods);

// Wrap the kit-composed `dispose` so the video backend (and any HLS
// instance it holds) tears down with the player. The kit's dispose
// is backend-agnostic by design — releasing IO surfaces is the player
// class's responsibility. Without this, every player.dispose() leaks
// an Hls instance that keeps polling fragments against the orphaned
// MediaSource, surfaced as `segment_0.ts` requested thousands of
// times after a single playlist switch in HMR-heavy dev sessions.
//
// The composed (kit) `dispose()` now dispatches the cancellable
// `beforeDispose` hook before it does anything else — a plugin may
// `preventDefault()` and leave the player fully alive. Backend teardown
// MUST wait until that dispatch has actually resolved AND the kit confirms
// it proceeded (phase reached 'disposed'); tearing the backend down
// unconditionally first (as before) would kill playback even when a
// plugin blocked the disposal.
{
  const composedDispose: () => Promise<void> = NMVideoPlayer.prototype.dispose;

  NMVideoPlayer.prototype.dispose = async function (this: NMVideoPlayer<BasePlaylistItem>): Promise<void> {
    // The container id is released before the first await, not after the
    // teardown resolves. Consumers re-create on the same container in the
    // same tick — a responsive view handing `#player1` from its desktop
    // variant to its mobile one does exactly that — and the registry still
    // held this player, so they were given back the very instance they had
    // just asked to dispose. `setup()` then threw `already-setup`, and the
    // throw left that player attached and playing with nobody holding a
    // reference to stop it.
    const claimedId: string = this.playerId;

    _instances.delete(claimedId);

    await composedDispose.call(this);

    if (this.phase() !== 'disposed') {
      // beforeDispose was prevented — the player is still alive, so it
      // takes its id back and the backend stays intact.
      _instances.set(claimedId, this);

      return;
    }

    if (ownsPip(this)) {
      await this.platform().pip?.exit().catch((error: Error) => {
        this.options?.logger?.warn('Could not close picture-in-picture', error);
      });
    }

    this._nextItemWarmup.dispose();
    this._chapterSource?.unload();
    this.clearThumbnails();
    this._disposeBackend();
  };
}

// Wrap setup() to re-seed the title-token translations into the translator
// immediately after _initTranslator() runs (which happens synchronously inside
// the composed setup). This guarantees %S/%E tokens resolve at queue ingest
// regardless of whether DesktopUiPlugin has been added, and regardless of
// which plugin translation bundles have loaded asynchronously.
{
  type _SetupFn<T extends VideoPlaylistItem> = (config: VideoPlayerConfig<T>) => NMVideoPlayer<T>;
  const composedSetup: _SetupFn<VideoPlaylistItem> = NMVideoPlayer.prototype.setup;

  NMVideoPlayer.prototype.setup = function (this: NMVideoPlayer<BasePlaylistItem>, config: VideoPlayerConfig<BasePlaylistItem>): NMVideoPlayer<BasePlaylistItem> {
    const result = composedSetup.call(this, config);

    this.addTranslations(titleTokenTranslations);

    return result;
  };
}

{
  // `quality` is an overloaded method; flatten it to one call signature to wrap it.
  type _KitQualityFn = (idx?: number | 'auto') => CurrentQualitySelection | 'auto' | void;
  const kitQuality = NMVideoPlayer.prototype.quality as _KitQualityFn;

  const wrapped: _KitQualityFn = function (this: NMVideoPlayer<BasePlaylistItem>, idx?: number | 'auto'): CurrentQualitySelection | 'auto' | void {
    if (idx === undefined) {
      return kitQuality.call(this);
    }

    kitQuality.call(this, idx);
    this.emit('quality:requested', { level: idx });
  };

  Object.defineProperty(NMVideoPlayer.prototype, 'quality', {
    value: wrapped,
    writable: true,
    configurable: true,
  });
}

function adoptChapterSource(player: NMVideoPlayer<VideoPlaylistItem>, config: VideoPlayerConfig<VideoPlaylistItem>): void {
  if (player._chapterSource || !config.chapterSource) return;

  const source = config.chapterSource();

  player._chapterSource = source;
  player._chapterLoader = (item) => source.load(item);
}

/** Restores the stored style once the player is ready and saves every change after. */
function keepSubtitleStyle(player: NMVideoPlayer<VideoPlaylistItem>, store: ISubtitleStyleStore): void {
  const warn = (error: unknown): void => {
    player.options?.logger?.warn?.('[subtitleStyleStore] failed', error);
  };

  void player.ready()
    .then(async () => {
      const stored = player.getPlugin(VideoPreferencesPlugin)?.opts?.restoreSubtitleStyle === false
        ? undefined
        : await store.load();

      if (stored && player.phase() !== 'disposed') {
        player.subtitleStyle(stored);
      }

      player.on('subtitleStyle', (style) => {
        void store.save(style).catch(warn);
      });
    })
    .catch(warn);
}

// Wrap the kit-composed `setup` with the video-domain behavior every entry
// point must get — strategy defaults, autoPlay, theaterDefault. This lives on
// the class, not in a factory, so `nmplayer()` and `new NMVideoPlayer()`
// both behave identically.
{
  type _KitSetupFn = (config: VideoPlayerConfig<VideoPlaylistItem>) => NMVideoPlayer<VideoPlaylistItem>;
  const kitSetup: _KitSetupFn = NMVideoPlayer.prototype.setup;

  const wrappedSetup: _KitSetupFn = function (this: NMVideoPlayer<VideoPlaylistItem>, config: VideoPlayerConfig<VideoPlaylistItem>): NMVideoPlayer<VideoPlaylistItem> {
    // Video defaults to a hard cut between items (no crossfade) while still
    // preloading so the next item starts instantly. Consumer-supplied
    // strategies always win — only inject when absent.
    const leadSeconds = config.preloadLeadSeconds ?? 60;
    const enrichedConfig: VideoPlayerConfig<VideoPlaylistItem> = {
      crossfadeEnabled: false,
      ...config,
      preloadLeadSeconds: leadSeconds,
      preloadStrategy: config.preloadStrategy ?? new VideoPreloadStrategy(leadSeconds),
      transitionStrategy: config.transitionStrategy ?? new GaplessTransitionStrategy(),
    };

    // Before kitSetup, so the first item already reads from it.
    adoptChapterSource(this, enrichedConfig);

    const result = kitSetup.call(this, enrichedConfig);

    // Controls need a mounted video on first use. Custom backends own their surface.
    if (!enrichedConfig.backendFactory && this.container) {
      this.backend();
    }

    if (enrichedConfig.subtitleStyleStore) {
      keepSubtitleStyle(this, enrichedConfig.subtitleStyleStore);
    }

    // Every setup with a non-empty playlist primes the first item — loads
    // it so the player never mounts blank, regardless of autoPlay.
    // Progress-aware: items carrying `progress` resume at the most recent
    // position, >90% watched rolls over to the next item. autoPlay only
    // decides whether the primed item also plays; setup() only arms the
    // queue and play() does not lazy-load, so waiting for mediaReady here
    // would deadlock.
    const wantsAutoplay = enrichedConfig.autoPlay ?? false;

    void this.ready()
      .then(() => {
        if (this.phase() !== 'disposed') {
          this._mountPlatformSubscriptions();
        }

        const items = this.queue();

        if (items.length === 0) return;

        // A consumer that pre-picked an item between setup() and
        // ready() keeps its choice — no progress override. The
        // queue cursor DEFAULTS to item 0 the moment items exist,
        // so `item()` alone can't tell a real choice from the
        // default; only an explicit `item(target)` navigation
        // bumps `_currentEpoch`. Without this gate every session
        // "preselected" item 0 and resume never ran.
        const preselected = this._currentEpoch
          ? this.item()
          : undefined;

        if (preselected) {
          const startAt = isValidStartTime(this._pickedStartAt)
            ? this._pickedStartAt
            : resumeTimeOf(preselected);

          this.item(preselected, {
            autoplay: wantsAutoplay,
            source: 'auto-play',
            ...(startAt !== undefined
              ? { startAt }
              : {}),
          });

          return;
        }

        // `startAt` rides the load down to the backend (hls.js
        // `startPosition`), so resume begins AT the offset — the
        // old firstFrame-then-seek approach downloaded and decoded
        // the start of the stream just to discard it.
        const { index, resumeTime } = pickStartItem(items);

        this.item(index, {
          autoplay: wantsAutoplay,
          source: 'auto-play',
          ...(resumeTime !== undefined
            ? { startAt: resumeTime }
            : {}),
        });
      })
      .catch(() => { /* setup failed — error surfaced via the 'error' event */ });

    if (enrichedConfig.theaterDefault) {
      this.theater(true);
    }

    return result;
  };

  Object.defineProperty(NMVideoPlayer.prototype, 'setup', {
    value: wrappedSetup,
    writable: true,
    configurable: true,
  });
}

/**
 * Create (or look up) a video player bound to a container element. Returns the
 * existing instance for a given id, or mounts a fresh one.
 *
 * ```ts
 * import nmplayer from '@nomercy-entertainment/nomercy-video-player';
 * nmplayer('my-div').setup({ ... });
 * ```
 */
export function nmplayer<T extends BasePlaylistItem = VideoPlaylistItem>(id?: string | number): NMVideoPlayer<T> {
  return new NMVideoPlayer<T>(id);
}

export default nmplayer;

export { NotImplementedError } from '@nomercy-entertainment/nomercy-player-core';

export type { SubtitleStyle } from '@nomercy-entertainment/nomercy-player-core';
