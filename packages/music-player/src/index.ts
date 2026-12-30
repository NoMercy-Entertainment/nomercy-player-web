// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  ActionOptions,
  BasePlaylistItem,
  BeforeDispatchOutcome,
  ComposedPlayerMethods,
  IPlayer,
  IPlayerMediaList,
  TimeState as KitTimeState,
  LoadOptions,
  PlayerPhase,
} from '@nomercy-entertainment/nomercy-player-core';
import type { BackendEventPayload, IAudioBackend } from './adapters/audio-backend/IAudioBackend';
import type { MediaSessionPlugin } from './plugins/media-session';
import type {
  AudioBackendKind,
  CrossfadeCurve,
  CrossfadeOptions,
  IMusicPlayer,
  MusicEventMap,
  MusicPlayerConfig,
  MusicPlaylistItem,
  SimilarityQueryOptions,
} from './types';
import {
  bridgeBackendPlayState,
  claimPlayerInstance,
  composeMixins,
  CROSSFADE_SECONDS,
  CrossfadeTransitionStrategy,
  EventEmitter,
  makePlayerErrorEvent,
  MediaFormatError,
  parseDurationSeconds,
  playerCoreMethods,
  setPlayerAudioContext,
  StateError,
  wrapBackend,
} from '@nomercy-entertainment/nomercy-player-core';
import { AudioElementBackend } from './adapters/audio-backend/html5-audio';
import { WebAudioBackend } from './adapters/audio-backend/web-audio';
import { MusicPreloadStrategy } from './player/preload';
import { PlayState } from './types';

const SOURCE_MOUNT_ID = 'nm:source';

export { MusicPreloadStrategy } from './player/preload';

export { V1MusicCompatPlugin } from './plugins/v1-compat';

export type {
  AudioBackendFactory,
  AudioBackendKind,
  CrossfadeCurve,
  CrossfadeOptions,
  IMusicPlayer,
  ISimilarityEngine,
  MusicEventMap,
  MusicPlayerConfig,
  MusicPlaylistItem,
  SimilarityQueryOptions,
  TimeState,
} from './types';

export {
  AudioTrackState,
  PlayState,
  QualityState,
  RepeatState,
  ShuffleState,
  VolumeState,
} from './types';

export { NotImplementedError } from '@nomercy-entertainment/nomercy-player-core';

const _instances = new Map<string, NMMusicPlayer<MusicPlaylistItem>>();

function incomingPositionMs(options?: CrossfadeOptions): number | undefined {
  return options?.startAtMs ?? options?.startAt;
}

/**
 * Narrow view of the composed kit internals accessed by `_wireBackend`.
 * These fields are written onto the instance by playerCoreMethods via
 * composeMixins — they exist at runtime but are not declared on the class
 * (they live on the Internals interface in the kit). The cast is isolated
 * inside `_wireBackend`; all mutations go through the declared helpers or
 * direct assignment on the typed surface.
 *
 * `_dispatchBefore` is the shared cancellable-`before*`-event primitive
 * (`core/mixins/player-state.ts`) — used by `crossfadeTo()` to dispatch
 * `beforeCrossfade` the same way every kit-composed `before*` hook does.
 */
interface WireInternals {
  _phase: PlayerPhase;
  _playState: PlayState;
  _transitionPhase: (next: PlayerPhase) => void;
  _dispatchBefore: <TData>(beforeEvent: string, data: TData) => Promise<BeforeDispatchOutcome<TData>>;
}

export interface NMMusicPlayer<T extends MusicPlaylistItem = MusicPlaylistItem> extends ComposedPlayerMethods<T> {}

/**
 * Headless music player. Plugin-driven, event-driven, no UI in core.
 *
 * The shared player core (lifecycle, transport, queue, state, volume, time,
 * plugins, i18n, cue parsers, baseUrl, audioContext, experimental override
 * surface) is composed onto the prototype from `playerCoreMethods` exported by
 * `@nomercy-entertainment/nomercy-player-core` — the LOGIC lives there, not
 * here. NMMusicPlayer adds only:
 *
 *  - The per-library registry (own `_instances` Map)
 *  - The three-form factory constructor
 *  - Library-typed method declarations (so consumers see `PlayState`, not
 *    the kit's internal string token — the runtime impl comes from the mixin)
 *  - Music-specific stubs (backends, crossfade, audio output devices, etc.)
 */
// eslint-disable-next-line ts/no-unsafe-declaration-merging -- composeMixins sets these members at runtime
export class NMMusicPlayer<T extends MusicPlaylistItem = MusicPlaylistItem>
  extends EventEmitter<MusicEventMap<T>>
  implements IPlayer<MusicEventMap<T>>, IMusicPlayer<T> {
  readonly playerId: string = '';
  container!: HTMLElement;

  get id(): string {
    return this.playerId;
  }

  /**
   * Phantom brand — never assigned at runtime. Declared explicitly here so
   * `PlayerEventMap<NMMusicPlayer<T>>` resolves to `MusicEventMap` without
   * TypeScript having to walk the `EventEmitter` inheritance chain (which
   * stalls in conditional-type inference for complex class hierarchies).
   */
  declare readonly __eventMap__: MusicEventMap<T>;

  declare options: MusicPlayerConfig<T>;

  // The methods composed from `playerCoreMethods` are typed by
  // `ComposedPlayerMethods`; only the music-typed entry point is declared here.
  declare setup: (config: MusicPlayerConfig<T>) => this;

  constructor(id?: string | number) {
    super();
    // The registry stores the base item type; a subclass is assignment-compatible.
    const existing = claimPlayerInstance(this as unknown as NMMusicPlayer<MusicPlaylistItem>, id, _instances, 'NMMusicPlayer');

    if (existing) {
      return existing as unknown as this; // polymorphic return: resolved instance IS this subclass
    }

    this._wireAutomaticCrossfade();
  }

  /** Test-only: clear the registry. Not part of the public API. */
  static _resetRegistry(): void {
    _instances.clear();
  }

  async similar(options?: SimilarityQueryOptions): Promise<T[]> {
    const seed = (this as IMusicPlayer<T>).item();
    const engine = this.options?.similarityEngine;

    return seed && engine
      ? engine.findSimilar(seed, options)
      : [];
  }

  // ── Backend ──
  // The active audio backend. `_isTransitioning` flips true during a crossfade
  // so that simultaneous calls are rejected. The crossfade dual-buffer logic
  // lives inside each backend implementation (loadSecondary / crossfade / etc.).
  private _backend?: IAudioBackend | undefined;
  private _isTransitioning = false;
  private declare _queueList: IPlayerMediaList<T>;
  private declare _mountedItemId: string | number;
  private declare _itemEndingSoonEmitted: boolean;
  private _crossfadeGeneration = 0;
  private _fadeIsAutomatic = false;
  private _automaticCrossfadeWired = false;

  /** @internal */
  _hasBackend(): boolean {
    return this._backend !== undefined;
  }

  private _createBackend(kind: AudioBackendKind, opts: MusicPlayerConfig<T> | undefined): IAudioBackend {
    const factory = opts?.backendFactory;

    if (factory)
      return factory(kind, opts as MusicPlayerConfig<BasePlaylistItem>);

    if (kind === 'webaudio')
      return new WebAudioBackend(this.container);

    return new AudioElementBackend(this.container);
  }

  backend(): IAudioBackend;
  backend(kind: AudioBackendKind): Promise<void>;
  backend(kind?: AudioBackendKind): IAudioBackend | Promise<void> {
    if (kind === undefined) {
      if (!this._backend) {
        const opts = this.options as MusicPlayerConfig<T> | undefined;
        const configKind = opts?.backend ?? 'audio-element';

        this._backend = this._createBackend(configKind, opts);
        this._wireBackend(this._backend);
      }

      return this._backend;
    }

    return Promise.resolve().then(() => {
      if (this._backend) {
        if (this._backend.audioContext?.() === this.audioContext() && this.audioContext()) {
          setPlayerAudioContext(this, undefined);
        }

        this._backend.dispose();
        this._backend = undefined;
      }

      const opts = this.options as MusicPlayerConfig<T> | undefined;

      this._backend = this._createBackend(kind, opts);
      this._wireBackend(this._backend);
      this.emit('backend:changed', { kind });

      return this._audioOutputReady;
    });
  }

  /** Undo calls for the listeners `_wireBackend` put on the active backend. */
  private _backendUnwire: Array<() => void> = [];

  /** @internal */
  _wrapBackend(wrap: (inner: IAudioBackend) => IAudioBackend): () => void {
    return wrapBackend(
      this.backend(),
      wrap,
      () => this._backend,
      (backend) => this._rewireBackend(backend),
    );
  }

  private _rewireBackend(next: IAudioBackend): void {
    for (const unwire of this._backendUnwire) {
      unwire();
    }

    this._backend = next;
    this._wireBackend(next);
  }

  private declare _onCanPlay: () => void;
  private declare _onPlaying: () => void;
  private declare _checkItemEndingSoon: (currentTime: number, duration: number) => void;
  private declare _timeStateAt: (position: number) => KitTimeState;
  private declare _syncDuration: (seconds: number) => void;
  private declare _itemStopped: (
    cause: Error,
    place: BackendEventPayload['source:stopped'],
  ) => void;

  private declare _mediaIsStale: (() => boolean) | undefined;

  private _makeTimeupdateHandler(instance: IAudioBackend): () => void {
    return () => {
      // The cursor can move before the backend switches to the selected track.
      if (this._mediaIsStale?.()) return;

      const currentTime = instance.currentTime();
      const duration = this._trackDuration(instance);

      this._syncDuration(duration);
      this.emit('time', this._timeStateAt(currentTime));
      this._checkItemEndingSoon(currentTime, duration);
    };
  }

  private _trackDuration(instance: IAudioBackend): number {
    const measured = instance.duration();

    if (Number.isFinite(measured) && measured > 0)
      return measured;

    const duration = this.item()?.duration;
    const seconds = typeof duration === 'string'
      ? parseDurationSeconds(duration)
      : duration;

    return seconds && Number.isFinite(seconds) && seconds > 0
      ? seconds
      : 0;
  }

  private _makeLoadedMetadataHandler(instance: IAudioBackend): () => void {
    return () => {
      const duration = this._trackDuration(instance);

      if (duration > 0) {
        this.emit('duration', { duration });
      }
    };
  }

  private _outgoingTrackIsOver(): boolean {
    const backend = this.backend();
    const duration = backend.duration();

    return duration > 0 && backend.currentTime() >= duration;
  }

  private _makePlayStateHandlers(instance: Pick<IAudioBackend, 'on'>): void {
    const internals = this as unknown as WireInternals; // accesses private phase fields not on the public type

    instance.on('canplay', () => {
      this._onCanPlay();
    });

    bridgeBackendPlayState<BackendEventPayload>(instance, {
      isPlaying: () => internals._playState === PlayState.PLAYING,
      setPlaying: (playing) => {
        internals._playState = playing
          ? PlayState.PLAYING
          : PlayState.PAUSED;
      },
      // A browser pauses an element right before it ends; the incoming track of the fade plays on.
      pauseGuard: () => !(this._isTransitioning && this._outgoingTrackIsOver()),
      onPlay: () => { this.emit('play', undefined); },
      onEncrypted: (payload) => { this.emit('stream:encrypted', payload); },
      onPlayEvent: () => {
        if (internals._phase === 'starting') {
          internals._transitionPhase('playing');
        }
      },
      onPlaying: () => { this._onPlaying(); },
      onBuffering: (event) => { this.emit(event, undefined); },
      onPause: () => { this.emit('pause', undefined); },
      hidden: {
        config: this.options,
        warn: (event) => { this.emit('warning', event); },
      },
      onReset: () => {},
    });

    instance.on('ended', () => {
      // The outgoing track of a crossfade may end before the swap; the incoming one plays on.
      if (this._isTransitioning) return;

      // A non-item source (crossfadeToSource) ending is not the item's end.
      if (this._mountedItemId === SOURCE_MOUNT_ID) return;

      this._endItem();
    });
  }

  private _wireBackend(instance: IAudioBackend): void {
    // Authenticated media servers need the Authorization header on every
    // hls.js manifest/segment request. The provider reads the auth config
    // lazily so getter-style tokens (Vue refs, stores) stay live.
    // Read per request rather than captured, so a consumer whose token or
    // rule changes mid-session is not answered from a stale closure.
    // Live config, not `options.auth`: setup seeds it and `player.auth()`
    // updates it, so a rule set after setup reaches media requests too.
    instance.setAuthHeaderProvider?.((url: string) =>
      this._mediaAuthorization(url));

    instance.setFaultRecovery?.({
      limits: this.options?.recoveryLimits,
      retryPolicy: this.options?.retryPolicy,
      fetch: this.options?.fetch,
      renewSignIn: () => this.refreshAuth(),
      isMadeNow: () => this.item()?.madeWhilePlaying === true,
    });

    // AudioElementBackend has no audioContext(); only WebAudioBackend does.
    // Registering it here keeps AudioGraphPlugin on the one shared context.
    if (typeof instance.audioContext === 'function') {
      setPlayerAudioContext(this, instance.audioContext());
    } else {
      this._restoreAudioOutput();
    }

    // Native <audio controls> — useful when no UI plugin is loaded. Re-applied
    // on every backend (re)creation, including runtime `backend(kind)` swaps.
    if (this.options?.controls) {
      instance.mediaElement().controls = true;
    }

    const unwire: Array<() => void> = [];
    const source: Pick<IAudioBackend, 'on'> = {
      on: (event, fn) => {
        instance.on(event, fn);
        unwire.push(() => { instance.off(event, fn); });
      },
    };

    this._backendUnwire = unwire;
    this._makePlayStateHandlers(source);

    source.on('source:stopped', (data) => {
      if (data) {
        this._itemStopped(data.cause, data);
      }
    });

    source.on('warning', (data) => {
      if (!data) return;

      const warning = makePlayerErrorEvent(data.error, 'warning', data.error.scope);

      this.emit('warning', warning);
    });

    source.on('timeupdate', this._makeTimeupdateHandler(instance));
    source.on('loadedmetadata', this._makeLoadedMetadataHandler(instance));

    // A track that does not play yet has no time tick to carry its length.
    source.on('durationchange', () => {
      if (this._mediaIsStale?.()) return;

      this._syncDuration(this._trackDuration(instance));
    });

    this._wireAutomaticCrossfade();
  }

  // Inside a track the file only changes when it may not play on.
  /** @internal */
  _holdsBetterSource(): boolean {
    return true;
  }

  /**
   * The kit's transition runner reports the overlap window and ramps the
   * secondary gain, but it never loads a secondary, so on its own the gain
   * writes to an empty slot and one track cuts to the next.
   *
   * `crossfadeTo` is the path that loads, primes and ramps, so the automatic
   * window hands off to it. Its own in-flight guard makes a second caller a
   * no-op, which is what keeps this from stacking with an auto-advance plugin
   * that crossfades on its own.
   */
  private _wireAutomaticCrossfade(): void {
    if (this._automaticCrossfadeWired) return;

    this._automaticCrossfadeWired = true;

    this.on('transitionStart', ({ incoming }) => {
      if (this.options?.crossfadeEnabled === false) return;

      if (!incoming?.url) return;

      if (!this.backend().supportsCrossfade()) return;

      if (this._isTransitioning) {
        // A person's fade runs: the window's ramp would write onto its slot. After the runner has its handle.
        queueMicrotask(() => (this as unknown as { _cancelTransition?: (reason: string) => void })._cancelTransition?.('superseded'));

        return;
      }

      const duration = this.options?.crossfadeDefaults?.duration ?? CROSSFADE_SECONDS;

      void this.crossfadeTo(incoming as T, {
        duration,
        source: 'auto-advance',
      }).catch(() => {
        // crossfadeTo reports its own failures through the error channel.
      });
    });
  }

  // ── Crossfade — dual-element implementation ──
  /**
   * Fade the active element out while a second element fades in, then swap
   * them. Ignored while a crossfade is already in flight. Dispatches
   * `beforeCrossfade` first; a listener may `preventDefault()` to cancel, in
   * which case `crossfadePrevented` fires and no buffers are touched.
   *
   * The gain trajectory resolves per-call `opts.curve` first, then
   * `crossfadeDefaults.curve` from the config, then linear. Throws
   * `StateError('core:player/crossfade-unsupported')` when the active
   * backend reports `supportsCrossfade() === false`.
   */
  async crossfadeTo(item: T, opts?: CrossfadeOptions & ActionOptions): Promise<void> {
    // Stacked fades are refused, except a person's over the automatic one.
    const automatic = opts?.source === 'auto-advance';
    const refused = (): boolean => this._isTransitioning && (automatic || !this._fadeIsAutomatic);

    if (refused()) return;

    const durationMs = ((opts?.duration ?? this.options?.crossfadeDefaults?.duration ?? CROSSFADE_SECONDS) * 1000);
    const curve = opts?.curve ?? this.options?.crossfadeDefaults?.curve;

    if (!item.url) {
      throw new MediaFormatError({
        code: 'core:media/missing-url',
        severity: 'error',
        scope: { kind: 'core' },
        message: 'crossfadeTo(item) requires `item.url` to be present.',
        context: { id: item.id },
      });
    }

    const backend = this.backend();

    if (!backend.supportsCrossfade()) {
      throw new StateError({
        code: 'core:player/crossfade-unsupported',
        severity: 'error',
        scope: { kind: 'core' },
        message: 'crossfadeTo() requires a backend with dual-playback support — the active backend returned supportsCrossfade() === false.',
        context: { backend: backend.kind },
      });
    }

    const fromItem = this.item?.() ?? null;
    const queued = this.queueIndexOf(item.id) >= 0;
    const followsQueue = automatic && this.peekNext()?.id === item.id;

    const stillWanted = (target: T): boolean => {
      if (this.item()?.id !== fromItem?.id)
        return false;

      if (target.id !== item.id || !queued)
        return true;

      return followsQueue
        ? this.peekNext()?.id === target.id
        : this.queueIndexOf(target.id) >= 0;
    };

    const internals = this as unknown as WireInternals; // accesses the kit-composed _dispatchBefore, not on the public type
    const result = await internals._dispatchBefore<{
      from: T | null;
      to: T;
      duration: number;
      readonly durationSeconds: number;
    }>('beforeCrossfade', {
      from: fromItem,
      to: item,
      duration: durationMs,
      durationSeconds: durationMs / 1000,
    });

    if (result.prevented) {
      this.emit('crossfadePrevented', {
        reason: result.reason ?? 'listener-prevented',
        cause: result.cause,
      });

      return;
    }

    // Re-validate — a listener may have swapped `data.to` for a different item.
    const targetItem = result.data.to;
    const targetDurationMs = result.data.duration;
    const url = targetItem.url;

    if (!url) {
      throw new MediaFormatError({
        code: 'core:media/missing-url',
        severity: 'error',
        scope: { kind: 'core' },
        message: 'crossfadeTo(item) requires `item.url` to be present.',
        context: { id: targetItem.id },
      });
    }

    // Another call may have started a fade or removed its partner while the listeners ran.
    if (refused() || !stillWanted(targetItem)) return;

    if (!automatic) {
      this._endAutomaticFade();
    }

    this._isTransitioning = true;
    this._fadeIsAutomatic = automatic;
    const generation = ++this._crossfadeGeneration;

    const onQueueChange = (): void => {
      if (generation === this._crossfadeGeneration && !stillWanted(targetItem)) {
        this._endAutomaticFade();
      }
    };

    this.on('queue:mutated', onQueueChange);
    this.on('item', onQueueChange);

    try {
      this.emit('crossfadeStart', {
        from: result.data.from,
        to: targetItem,
        duration: targetDurationMs,
        durationSeconds: targetDurationMs / 1000,
      });

      await this._fillSecondary(url, generation, incomingPositionMs(opts));

      if (generation !== this._crossfadeGeneration) return;

      await this._previewTrack(targetItem);

      if (generation !== this._crossfadeGeneration) return;

      await this._backendCrossfade(targetDurationMs, curve, opts?.at);
    } catch (err) {
      // A replaced fade fails because its slot was taken; that is no error.
      if (generation !== this._crossfadeGeneration) return;

      this._isTransitioning = false;
      void this._previewTrack(this.item());
      throw err;
    } finally {
      this.off('queue:mutated', onQueueChange);
      this.off('item', onQueueChange);
    }

    if (generation !== this._crossfadeGeneration) return;

    this._adoptPlayingItem(targetItem);

    this._isTransitioning = false;
    this.emit('crossfadeComplete', { item: targetItem });
  }

  private _previewTrack(item: T | undefined): Promise<void> | undefined {
    if (!item) return;

    return this.getPluginById<MediaSessionPlugin<T>>('media-session')?.preview?.(item);
  }

  /** @internal */
  _adoptPlayingItem(item: T): void {
    // A swapped backend or receiver already plays this item. Loading would restart it.
    this._itemEndingSoonEmitted = false;
    this._queueList.setCurrent(item);
    this._mountedItemId = item.id;
    this._makeTimeupdateHandler(this.backend())();
  }

  /** Fade to `url`, a non-item file: cursor stays, no `item`, positions dropped; `source-late` if not ready by `at`. */
  async crossfadeToSource(url: string, opts: CrossfadeOptions): Promise<void> {
    const backend = this.backend();
    const generation = ++this._crossfadeGeneration;

    this._fadeIsAutomatic = false;
    await this._fillSecondary(url, generation, incomingPositionMs(opts));

    if (generation !== this._crossfadeGeneration) return;

    if (opts.at !== undefined && this.audioClock() > opts.at) {
      backend.disposeSecondary();

      throw new StateError({
        code: 'core:player/source-late',
        severity: 'warning',
        scope: { kind: 'core' },
        message: 'crossfadeToSource(): the source was not ready by the planned start.',
        context: {
          at: opts.at,
          clock: this.audioClock(),
        },
      });
    }

    await this._backendCrossfade(opts.duration * 1000, opts.curve, opts.at);

    if (generation !== this._crossfadeGeneration) return;

    // A mount id no item has: every position and the end of the file read as stale.
    this._mountedItemId = SOURCE_MOUNT_ID;
  }

  /** Drop a planned or running crossfade: the secondary is released and the cursor stays. */
  cancelCrossfade(): void {
    this._crossfadeGeneration += 1;
    this._isTransitioning = false;
    void this._previewTrack(this.item());
    this.backend().disposeSecondary();
  }

  /** A person's fade replaces the automatic one: its ramp stops and its slot is freed. */
  private _endAutomaticFade(): void {
    // The transition runner is a core mixin member; it is not on the public class type.
    const kit = this as unknown as { _transitionRafHandle?: number; _cancelTransition?: (reason: string) => void };

    if (kit._transitionRafHandle !== undefined) {
      kit._cancelTransition?.('superseded');
    }

    if (this._isTransitioning) {
      this.cancelCrossfade();
    }
  }

  private async _fillSecondary(url: string, generation: number, startAtMs?: number): Promise<void> {
    const backend = this.backend();
    const resolvedUrl = (await this.resolveUrl(url, 'media')).href;

    if (generation !== this._crossfadeGeneration) return;

    await backend.loadSecondary(resolvedUrl);

    if (generation !== this._crossfadeGeneration) return;

    await backend.primeSecondary(startAtMs);
  }

  /** `load(item, { slot: 'next' })`: the item waits, silent and paused, until a normal load names it. */
  async _loadNextSlot(item: T): Promise<void> {
    if (!item.url || this._isTransitioning || !this.backend().supportsCrossfade()) return;

    try {
      await this._fillSecondary(item.url, this._crossfadeGeneration);
    } catch (error) {
      this.emit('preloadError', {
        item,
        error,
      });

      throw error;
    }
  }

  /** The clock `CrossfadeOptions.at` is read on, in seconds. */
  audioClock(): number {
    return this.backend().audioContext?.()?.currentTime ?? performance.now() / 1000;
  }

  isTransitioning(): boolean {
    return this._isTransitioning;
  }

  private _backendCrossfade(durationMs: number, curve: CrossfadeCurve | undefined, at: number | undefined): Promise<void> {
    const backend = this.backend();

    // The curve and at arguments are left out when unset, so old backends see the old call.
    if (at !== undefined)
      return backend.crossfade(durationMs, curve, at);

    return curve === undefined
      ? backend.crossfade(durationMs)
      : backend.crossfade(durationMs, curve);
  }

  /** @internal */
  declare _mediaAuthorization: (url: string) => string | undefined;
}

// Compose every shared player method onto the prototype. The kit's logic
// gets wired into the class here — no inheritance, no per-library duplication.
composeMixins(NMMusicPlayer.prototype, ...playerCoreMethods);

{
  const composedLoad = NMMusicPlayer.prototype.load;

  NMMusicPlayer.prototype.load = function (
    this: NMMusicPlayer<MusicPlaylistItem>,
    item: MusicPlaylistItem,
    opts?: LoadOptions,
  ): Promise<void> {
    return opts?.slot === 'next'
      ? this._loadNextSlot(item)
      : composedLoad.call(this, item, opts);
  };
}

{
  const composedDispose: () => Promise<void> = NMMusicPlayer.prototype.dispose;

  // The composed (kit) `dispose()` now dispatches the cancellable
  // `beforeDispose` hook before it does anything else — a plugin may
  // `preventDefault()` and leave the player fully alive. Teardown of the
  // music-specific backend + registry entry MUST wait until that dispatch
  // has actually resolved AND the kit confirms it proceeded (phase reached
  // 'disposed'); tearing the backend down unconditionally first (as before)
  // would kill playback even when a plugin blocked the disposal.
  NMMusicPlayer.prototype.dispose = async function (this: NMMusicPlayer<MusicPlaylistItem>): Promise<void> {
    // The container id is released before the first await, not after the
    // teardown resolves. A consumer re-creating on the same container in the
    // same tick was handed back the very player it had just asked to
    // dispose, and `setup()` then threw `already-setup` — leaving that
    // player attached and playing with nobody holding a reference.
    const claimedId: string = this.playerId;

    _instances.delete(claimedId);

    await composedDispose.call(this);

    if (this.phase() !== 'disposed') {
      // beforeDispose was prevented — the player is still alive, so it
      // takes its id back and the backend stays intact.
      _instances.set(claimedId, this);

      return;
    }

    const self = this as unknown as { _backend?: IAudioBackend | undefined }; // dispose needs write access to the private _backend field

    try { self._backend?.dispose?.(); } catch { /* defensive — kit must still finish disposing */ }

    self._backend = undefined;
    _instances.delete(this.playerId);
  };
}

// Wrap the kit-composed `setup` with the music-domain defaults every entry
// point must get — crossfade defaults + first-track priming. This lives on
// the class, not in a factory, so `nmplayer()` and `new NMMusicPlayer()`
// both behave identically.
{
  type _KitSetupFn = (config: MusicPlayerConfig<MusicPlaylistItem>) => NMMusicPlayer<MusicPlaylistItem>;
  const kitSetup: _KitSetupFn = NMMusicPlayer.prototype.setup as _KitSetupFn;

  const wrappedSetup: _KitSetupFn = function (this: NMMusicPlayer<MusicPlaylistItem>, config: MusicPlayerConfig<MusicPlaylistItem>): NMMusicPlayer<MusicPlaylistItem> {
    // Music defaults to crossfading between tracks. Consumer-supplied
    // strategies always win — only inject when absent.
    const leadSeconds = config.preloadLeadSeconds ?? 10;
    const crossfadeLeadSeconds = config.crossfadeLeadSeconds ?? 3;
    const crossfadeTailSeconds = config.crossfadeTailSeconds ?? 3;
    const itemEndingSoonThreshold = config.itemEndingSoonThreshold;

    const enrichedConfig: MusicPlayerConfig<MusicPlaylistItem> = {
      crossfadeEnabled: true,
      ...config,
      preloadLeadSeconds: leadSeconds,
      crossfadeLeadSeconds,
      crossfadeTailSeconds,
      ...(itemEndingSoonThreshold !== undefined
        ? { itemEndingSoonThreshold }
        : {}),
      preloadStrategy: config.preloadStrategy ?? new MusicPreloadStrategy(leadSeconds),
      transitionStrategy: config.transitionStrategy ?? new CrossfadeTransitionStrategy({
        leadSeconds: crossfadeLeadSeconds,
        tailSeconds: crossfadeTailSeconds,
        curve: config.crossfadeDefaults?.curve ?? 'equal-power',
      }),
    };
    const instance = kitSetup.call(this, enrichedConfig);

    // Every setup with a non-empty playlist primes the first track —
    // loads it so the player never mounts blank. Music has no autoPlay
    // config knob (unlike video), so the prime never plays; setup() only
    // arms the queue and play() does not lazy-load, so waiting for
    // mediaReady here would deadlock.
    void this.ready()
      .then(() => {
        const items = this.queue();

        if (items.length === 0) return;

        // A consumer that pre-picked a track between setup() and
        // ready() keeps its choice — the queue cursor DEFAULTS to
        // item 0 the moment items exist, so only an explicit
        // `item(target)` navigation (which bumps `_currentEpoch`)
        // counts as a real preselection.
        const preselected = this._currentEpoch
          ? this.item()
          : undefined;

        this.item(preselected ?? 0, {
          autoplay: false,
          source: 'auto-play',
        });
      })
      .catch(() => { /* setup failed — error surfaced via the 'error' event */ });

    return instance;
  };

  Object.defineProperty(NMMusicPlayer.prototype, 'setup', {
    value: wrappedSetup,
    writable: true,
    configurable: true,
  });
}

/**
 * Canonical v2 entry point.
 *
 * Returns an `NMMusicPlayer` instance — no compat shims, the fully typed v2
 * surface and nothing else.
 *
 * ```ts
 * import nmplayer from '@nomercy-entertainment/nomercy-music-player';
 * nmplayer('my-div').setup({ ...config });
 * ```
 */
export function nmplayer<T extends MusicPlaylistItem = MusicPlaylistItem>(id?: string | number): NMMusicPlayer<T> {
  return new NMMusicPlayer<T>(id);
}

/**
 * Default export is the canonical `nmplayer` factory — clean v2, no v1 baggage.
 */
export default nmplayer;
