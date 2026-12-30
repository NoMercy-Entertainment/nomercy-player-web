// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  BaseEventMap,
  BasePlaylistItem,
  IPlayer,
  WithCurrentItem,
} from '../../types';
import { Plugin } from '../../core/plugin';
import { CastSenderPlugin } from '../cast-sender';

/** A position that does not move: the smallest rate `setPositionState` accepts in practice. */
const STANDING_RATE = 0.000001;

/** MIME type inferred from a URL's lowercase file extension. */
const MIME_BY_EXT: Readonly<Record<string, string>> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  svg: 'image/svg+xml',
} as const;

/**
 * Infer a `MediaImage` MIME type from the URL's extension.
 * Returns `'image/jpeg'` when the extension is absent or unrecognised — the
 * browser will follow `Content-Type` regardless, so this is advisory only.
 */
function mimeFromUrl(url: string): string {
  const ext = url.split('?')[0]?.split('.').pop()
    ?.toLowerCase() ?? '';

  return MIME_BY_EXT[ext] ?? 'image/jpeg';
}

/** Options for {@link MediaSessionPlugin}. Currently empty — reserved for future options. */
export interface MediaSessionOptions {}

/** Metadata fields pushed to the OS `MediaSession` API. */
export interface MediaSessionMetadata {
  /** Track or episode title shown on the lock screen / Now Playing widget. */
  title?: string;

  /** Artist or creator name. */
  artist?: string;

  /** Album or series name. */
  album?: string;

  /** Backdrop image URL; the cast receiver shows it. The browser MediaMetadata ignores it. */
  backdrop?: string;

  /** CSS color the cast receiver uses as its accent. The browser MediaMetadata ignores it. */
  themeColor?: string;

  /**
   * Artwork images for the lock screen. The browser picks the closest size
   * match from the array. Each entry follows the `MediaImage` shape.
   */
  artwork?: Array<{
    src: string;
    sizes?: string;
    type?: string;
  }>;
}

/** Events emitted by {@link MediaSessionPlugin} (namespaced `plugin:media-session:<event>`). */
export interface MediaSessionEvents {
  /** `metadata(meta)` wrote new now-playing metadata; other plugins (cast) follow it. */
  metadata: MediaSessionMetadata;
}

/** Action handler keys we may register via `setActionHandler`. */
type Action =
  | 'play' |
  'pause' |
  'stop' |
  'seekto' |
  'seekbackward' |
  'seekforward' |
  'previoustrack' |
  'nexttrack';

/**
 * Browser `navigator.mediaSession` integration. Bridges the player's transport
 * state to the operating system — lock-screen artwork, hardware media keys,
 * Bluetooth remote controls, and OS Now Playing widgets.
 *
 * **What it wires automatically on `use()`:**
 * - `current` item event → calls `getMetadata(item)` and pushes the result to the OS.
 * - `play` / `pause` / `ended` → updates `navigator.mediaSession.playbackState`.
 * - `stop` → clears metadata (via `clearMetadata()`) AND sets `playbackState`
 *   to `'none'`. This is the genuine session-end signal — unlike `ended`,
 *   which is typically followed by auto-advance to the next item, `stop`
 *   means playback is over and the OS lock screen should go blank rather
 *   than keep showing stale artwork for a track that is no longer playing.
 * - `time` + `seek` → calls `setPositionState` so the lock-screen scrubber
 *   tracks the current position.
 * - `waiting` / `stalled` hold the position at a standing rate until `playing`.
 * - `metadata(meta)` also emits `plugin:media-session:metadata` (typed
 *   {@link MediaSessionEvents}), so the cast sender can follow the now-playing text.
 * - OS action handlers: `play`, `pause`, `stop`, `previoustrack`, `nexttrack`,
 *   `seekbackward`, `seekforward`, `seekto`.
 *
 * **Browser quirks to be aware of:**
 * - `setPositionState` is silently skipped when `duration` is zero, `NaN`,
 *   `Infinity`, or a non-finite number — some browsers throw on those inputs.
 * - `setActionHandler` for `stop` is not supported in all browsers. The plugin
 *   catches the `TypeError` and continues without it.
 * - Safari requires the `autoplay` attribute on the `<iframe>` (when embedded)
 *   for MediaSession to activate. Without it, OS-level controls never appear.
 * - JSDOM and headless environments do not implement `navigator.mediaSession`.
 *   The plugin guards every call and silently no-ops in those environments.
 *
 * **Customising metadata extraction:**
 * Override `getMetadata(item)` to map your playlist item shape to text metadata
 * (`title`, `artist`, `album`). Artwork is resolved automatically from the item's
 * `image`, `poster`, `thumbnail`, or `cover` field via the player's `urlResolver`.
 *
 * **Swapping for a native bridge:**
 * To target a native shell (Capacitor, Electron, or a custom WebView bridge),
 * subclass with the same `static id` and override `setMetadata`,
 * `setActionHandler`, and `setPlaybackState` to route calls to the native API
 * instead of `navigator.mediaSession`.
 */
export class MediaSessionPlugin<
  I extends BasePlaylistItem = BasePlaylistItem,
  P extends IPlayer<BaseEventMap> & WithCurrentItem<I> = IPlayer<BaseEventMap> & WithCurrentItem<I>,
> extends Plugin<P, MediaSessionOptions, MediaSessionEvents> {
  static override readonly id: string = 'media-session';
  static override readonly version: string = '2.0.0';
  static override readonly description: string = 'Browser MediaSession bridge — OS lock screen / hardware keys';

  /** Actions we registered, so we can null them out in `dispose()`. */
  private registeredActions: Set<Action> = new Set();

  /** Last metadata passed to `metadata(meta)`, for the reader overload. */
  private _lastMetadata: MediaSessionMetadata | undefined;
  private device: string | undefined;

  /** Last position pushed, so a wait can hold it still. */
  private _lastPosition = 0;
  private _titleId: BasePlaylistItem['id'] | undefined;
  private waiting = false;

  /** Bumped by every push and clear; a push that resolves late is dropped. */
  private _pushToken = 0;

  /**
   * Wires all player transport events to `navigator.mediaSession` and registers
   * OS action handlers.
   *
   * Silently no-ops in environments where `navigator.mediaSession` is absent
   * (Node, JSDOM, older WebViews). All event listeners registered here are
   * cleaned up automatically when the plugin disposes.
   */
  override use(): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;

    this.on(CastSenderPlugin, 'cast:connected', this.onConnected);
    this.on(CastSenderPlugin, 'cast:disconnected', this.onDisconnected);

    this.on('item' as keyof BaseEventMap, ((data: BaseEventMap['item']) => {
      if (data?.item === undefined) return;

      // The same title with new words plays on from where it is.
      const isNewTitle = data.item?.id !== this._titleId;

      this._titleId = data.item?.id;

      if (isNewTitle && this._lastPosition !== 0) {
        this._lastPosition = 0;
        navigator.mediaSession.setPositionState?.({});
      }

      if (data.item === null) {
        this.clearMetadata();

        return;
      }

      void this._pushMetadata(data.item as I);
    }) as never);

    this.on('playPending', this.onPlayPending);

    this.on('play' as keyof BaseEventMap, (() => {
      this.setPlaybackState('playing');
    }) as never);

    this.on('pause' as keyof BaseEventMap, (() => {
      this.setPlaybackState('paused');
    }) as never);

    this.on('ended' as keyof BaseEventMap, (() => {
      this.setPlaybackState('none');
    }) as never);

    this.on('stop' as keyof BaseEventMap, (() => {
      this.clearMetadata();
      this.setPlaybackState('none');
    }) as never);

    this.on('time' as keyof BaseEventMap, ((data: BaseEventMap['time']) => {
      this.updatePositionState(data?.time ?? 0);
    }) as never);

    this.on('seek' as keyof BaseEventMap, ((data: BaseEventMap['seek']) => {
      this.updatePositionState(data?.time ?? 0);
    }) as never);

    // A wait for data stands still; browsers refuse a rate of exactly 0.
    for (const waitEvent of ['waiting', 'stalled']) {
      this.on(waitEvent as keyof BaseEventMap, (() => {
        this.waiting = true;
        this.refreshPosition();
      }) as never);
    }

    this.on('duration', this.refreshPosition);
    this.on('playing', this.onPlaying);

    this.addPlaybackActions();
    this.addNavigationActions();
    this.addSeekActions();

    // Seed metadata from the player's existing current item. When the
    // consumer wires the plugin AFTER queue() + current() have already
    // fired (the common pattern: registry.applyToPlayer + queue + current
    // runs synchronously in one tick, but addPlugin's `use()` resolves on
    // a microtask), the initial `current` event lands before this listener
    // is attached. Without this seed the OS lock screen / Now Playing
    // widget stays empty until the user manually triggers a track change.
    const existing = this._readItemFn()?.();

    if (existing) {
      void this._pushMetadata(existing);
    }
  }

  /**
   * Clears `navigator.mediaSession.metadata` and removes every registered
   * action handler. Safe to call in environments that don't implement
   * `navigator.mediaSession`.
   */
  override dispose(): void {
    this._pushToken++;

    const actions = this.registeredActions;

    this.registeredActions = new Set();

    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;

    try {
      navigator.mediaSession.metadata = null;
    } catch {
      // JSDOM / older browsers may throw on metadata assignment.
    }

    for (const action of actions) {
      try {
        navigator.mediaSession.setActionHandler(action, null);
      } catch {
        // Action unsupported on this UA — safe to ignore.
      }
    }
  }

  /**
   * Return the player's `item()` accessor bound to the player, or `undefined`
   * when the player does not satisfy `WithCurrentItem<I>` at runtime.
   * `item()` is declared on the `WithCurrentItem<I>` capability interface and
   * satisfied structurally by both `NMMusicPlayer` and `NMVideoPlayer` via the
   * shared `withCurrentItemMixin`. This is the single typed boundary for seeding
   * initial metadata when the plugin attaches after the first `current` event.
   */
  private _readItemFn(): (() => I | undefined) | undefined {
    if (typeof this.player.item !== 'function')
      return undefined;

    return (this.player.item as () => I | undefined).bind(this.player);
  }

  /**
   * Read or write the active `MediaSession` metadata.
   *
   * **Read** — `metadata()` returns the last `MediaSessionMetadata` object
   * pushed via the writer, or `undefined` if none has been set yet.
   *
   * **Write** — `metadata(meta)` constructs a `MediaMetadata` object and
   * assigns it to `navigator.mediaSession.metadata`. The OS lock screen and
   * Now Playing widget update within one repaint cycle. No-ops when
   * `MediaMetadata` is not available in the current environment.
   */
  metadata(): MediaSessionMetadata | undefined;
  metadata(meta: MediaSessionMetadata): void;
  metadata(meta?: MediaSessionMetadata): MediaSessionMetadata | undefined | void {
    if (meta === undefined) {
      return this._lastMetadata;
    }

    this._lastMetadata = meta;
    this.emit('metadata', meta);
    this.publish(meta);
  }

  private readonly onConnected = ({ deviceName }: { deviceName: string }): void => {
    this.device = deviceName;

    if (this._lastMetadata) {
      this.publish(this._lastMetadata);
    }
  };

  private readonly onDisconnected = (): void => {
    this.device = undefined;

    if (this._lastMetadata) {
      this.publish(this._lastMetadata);
    }
  };

  private publish(meta: MediaSessionMetadata): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;

    if (typeof MediaMetadata === 'undefined') return;

    const artist = this.device ?? meta.artist;

    navigator.mediaSession.metadata = new MediaMetadata({
      ...(meta.title !== undefined
        ? { title: meta.title }
        : {}),
      ...(artist !== undefined
        ? { artist }
        : {}),
      ...(meta.album !== undefined
        ? { album: meta.album }
        : {}),
      ...(meta.artwork !== undefined
        ? { artwork: meta.artwork }
        : {}),
    });
  }

  /**
   * Clear the OS MediaSession metadata. Hides artwork and title from the lock
   * screen and Now Playing widget. Called automatically when the current item
   * clears (i.e. the `item` event fires with no item) and when the player's
   * transport emits `stop` (genuine session end, as opposed to `ended`, which
   * is normally followed by an auto-advance `item` event).
   */
  clearMetadata(): void {
    this._pushToken++;
    this._lastMetadata = undefined;

    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;

    navigator.mediaSession.metadata = null;
  }

  /**
   * Push a playback state to `navigator.mediaSession.playbackState`.
   *
   * Valid values are `'playing'`, `'paused'`, and `'none'`. Called
   * automatically by the `play`, `pause`, and `ended` player event listeners.
   * Override to route to a native bridge instead.
   */
  protected setPlaybackState(state: MediaSessionPlaybackState): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;

    try {
      navigator.mediaSession.playbackState = state;
    } catch {
      // JSDOM may not implement the setter.
    }
  }

  private readonly refreshPosition = (): void => {
    this.updatePositionState(this._lastPosition);
  };

  private readonly onPlaying = (): void => {
    this.waiting = false;
    this.setPlaybackState('playing');
    this.refreshPosition();
  };

  protected updatePositionState(position: number, rate?: number): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;

    this._lastPosition = position;

    const duration = typeof this.player.duration === 'function'
      ? this.player.duration()
      : undefined;
    const playbackRate = typeof this.player.playbackRate === 'function'
      ? this.player.playbackRate()
      : 1;

    if (typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0) return;

    const activeRate = rate ?? (typeof playbackRate === 'number'
      ? playbackRate
      : 1);

    try {
      navigator.mediaSession.setPositionState({
        duration,
        position: Math.max(0, Math.min(position, duration)),
        playbackRate: this.waiting
          ? STANDING_RATE
          : activeRate,
      });
    } catch {
      // setPositionState rejects invalid combos in some browsers — drop silently.
    }
  }

  /**
   * Resolve metadata from a playlist item and push it to the OS MediaSession.
   * Async because the image URL goes through `this.resolveUrl('poster')` so
   * custom resolvers (CDN signing, auth tokens) apply transparently.
   *
   * Called by the `current` event handler. Not intended for direct use outside
   * the plugin; override `getMetadata` to customise the metadata shape instead.
   */
  protected async _pushMetadata(item: I): Promise<void> {
    const token = ++this._pushToken;
    const base = this.getMetadata(item);
    const rawUrl = this._pickImageUrl(item);

    if (!rawUrl) {
      this.metadata(base);

      return;
    }

    const resolved = await this.resolveUrl(rawUrl, 'poster');

    if (token !== this._pushToken) return;

    const src = resolved.href;

    this.metadata({
      ...base,
      artwork: [
        {
          src,
          sizes: '512x512',
          type: mimeFromUrl(src),
        },
      ],
    });
  }

  /**
   * Pick the first non-empty image URL from the item's known image fields.
   * Priority: `image` → `poster` → `thumbnail` → `cover`.
   *
   * `image` / `poster` / `thumbnail` match `VideoPlaylistItem`; `cover` matches
   * `MusicPlaylistItem`. This order mirrors the precedence documented on
   * `VideoPlaylistItem`.
   */
  private _pickImageUrl(item: I): string | undefined {
    const candidate = item as I & {
      image?: string;
      poster?: string;
      thumbnail?: string;
      cover?: string;
    };

    return candidate.image ?? candidate.poster ?? candidate.thumbnail ?? candidate.cover;
  }

  /**
   * Extract text metadata fields from a playlist item.
   *
   * Override in subclasses to map custom item shapes to the `MediaSessionMetadata`
   * text fields. The base implementation reads `.title`, `.artist`, and `.album`.
   * Artwork resolution is handled separately by `_pushMetadata` so overriding
   * this method does not need to touch the `artwork` array.
   */
  protected getMetadata(item: I): MediaSessionMetadata {
    const candidate = item as I & {
      title?: string;
      artist?: string;
      album?: string;
    };

    return {
      ...(candidate.title !== undefined
        ? { title: candidate.title }
        : {}),
      ...(candidate.artist !== undefined
        ? { artist: candidate.artist }
        : {}),
      ...(candidate.album !== undefined
        ? { album: candidate.album }
        : {}),
    };
  }

  /**
   * Register `play`, `pause`, and `stop` OS action handlers. Called by `use()`.
   * Override to add or remove playback action handlers.
   */
  protected addPlaybackActions(): void {
    this.registerAction('play', () => {
      void this.player.play?.();
    });

    this.registerAction('pause', () => {
      void this.player.pause?.();
    });

    this.registerAction('stop', () => {
      void this.player.stop?.();
    });
  }

  /**
   * Register `previoustrack` and `nexttrack` OS action handlers. Called by
   * `use()`. Override to wire custom previous/next logic (e.g. chapter
   * navigation instead of playlist navigation).
   */
  protected addNavigationActions(): void {
    this.registerAction('previoustrack', () => {
      void this.player.previous?.();
    });

    this.registerAction('nexttrack', () => {
      void this.player.next?.();
    });
  }

  /**
   * Register `seekbackward`, `seekforward`, and `seekto` OS action handlers.
   * Called by `use()`. Override to adjust seek offsets or block scrubbing.
   *
   * `seekbackward` / `seekforward` use `details.seekOffset` when provided by
   * the browser; without it the player's own skip applies. `seekto` passes
   * `details.seekTime` directly to the player's `time` setter.
   */
  protected addSeekActions(): void {
    this.registerAction('seekbackward', (details: MediaSessionActionDetails) => {
      this.player.rewind?.(details?.seekOffset);
    });

    this.registerAction('seekforward', (details: MediaSessionActionDetails) => {
      this.player.forward?.(details?.seekOffset);
    });

    this.registerAction('seekto', (details: MediaSessionActionDetails) => {
      const time = details?.seekTime;

      if (typeof time !== 'number') return;

      if (typeof this.player.time === 'function') {
        try {
          this.player.time(time);
        } catch {
          // Player may not support the setter form — drop silently.
        }
      }
    });
  }

  private readonly onPlayPending = (pending: boolean): void => {
    this.setPlaybackState(pending
      ? 'playing'
      : 'paused');
  };

  /** Skip OS actions the current browser does not support. */
  private registerAction(action: Action, handler: MediaSessionActionHandler): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;

    try {
      const actions = this.registeredActions;

      const handleIfActive: MediaSessionActionHandler = (details) => {
        if (this.registeredActions === actions && this.enabled()) {
          handler(details);
        }
      };

      navigator.mediaSession.setActionHandler(action, handleIfActive);
      this.registeredActions.add(action);
    } catch {
      // Browser doesn't support this action — keep going.
    }
  }
}

/** Plugin alias for {@link MediaSessionPlugin}. Pass to `addPlugin(mediaSessionPlugin)`. */
export const mediaSessionPlugin = MediaSessionPlugin;
