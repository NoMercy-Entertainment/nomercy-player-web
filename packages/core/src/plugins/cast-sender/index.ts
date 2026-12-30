// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  BaseEventMap,
  BasePlayerConfig,
  BasePlaylistItem,
  CastConfig,
  CastCredentials,
  IPlayer,
  Translations,
  WithCurrentItem,
} from '../../types';
import type { MediaSessionMetadata } from '../media-session';
import type { CastChoiceMedia, CastChoicesHost, CastReceiverSettings } from './choices';
import type {
  CastConnection,
  CastLaunch,
  CastRoute,
  CastSenderIdentity,
} from './route';
import type { CastSubtitleTracks } from './sidecar';
import { elementsFor } from '../../adapters/element-factory/dom';
import {
  askCastCredentials,
  castReceiverAppId,
  configureCastContext,
  DEFAULT_CAST_RECEIVER_APP_ID,
  isCastStartAbandoned,
  prepareCastStart,
  requestCastSession,
  withinCastWait,
} from '../../core/cast-start';
import { ensureCastSdkLoaded } from '../../core/mixins/cast';
import { itemSubtitleFiles } from '../../core/mixins/media-tracks';
import { receiverLevels } from '../../core/mixins/volume';
import { Plugin } from '../../core/plugin';
import { joinPrefix } from '../../core/resolved-url';
import { BrowserPolicyError, PlayerError } from '../../errors';
import { PlayState } from '../../types';

import { MediaSessionPlugin } from '../media-session';
import { CastChoices } from './choices';
import { CastError, CastErrorCodes, castStatus } from './errors';
import enBundle from './i18n/en';
import nlBundle from './i18n/nl';
import { claim, wakeRoute } from './route';
import { addSubtitles, castSubtitleTracks, keepSubtitles } from './sidecar';

export { DEFAULT_CAST_RECEIVER_APP_ID } from '../../core/mixins/cast';
export type { CastReceiverSettings } from './choices';

/**
 * Cast sender — Chromecast Web Sender SDK bridge for player ↔ receiver.
 *
 * **This is the shared base class.** Both `nomercy-music-player-v2` and
 * `nomercy-video-player-v2` ship a thin subclass that overrides only the
 * media-type-specific bits:
 *
 *   - {@link CastSenderPlugin.defaultContentType `defaultContentType()`}
 *     — `'audio/mpeg'` for music, `'video/mp4'` for video.
 *   - {@link CastSenderPlugin.buildMetadata `buildMetadata(item, ctors)`} —
 *     constructs a `chrome.cast.media.*MediaMetadata` from the item.
 *
 * Everything else — SDK probe, session lifecycle, RemotePlayer event mirror,
 * forward* helpers, resume-on-disconnect, URL transform — lives here.
 *
 * Player → Cast: forward `current` (loadMedia), `play`/`pause`/`stop`, `seek`,
 * `volume`, `mute` to the active session via the RemotePlayerController.
 *
 * Now playing: a `media-session` `metadata(meta)` write updates the cast item in
 * place (`queueUpdateItems`, no reload). Override `nowPlayingMetadata()` to map it.
 *
 * Cast → Player: subscribe to RemotePlayerController events and mirror the
 * receiver's state back as player events tagged `{source: 'cast', silent: true}`
 * so re-broadcast loops are blocked.
 *
 * In environments without the Cast SDK (JSDOM, Firefox, every non-Chromium UA)
 * the bridge stays passive — `connect()` raises `BrowserPolicyError` and all
 * forwarders no-op gracefully. Listeners are still attached so the consumer UI
 * can wire `cast:*` events before the SDK loads.
 */

export { CastError, CastErrorCodes } from './errors';

export type {
  CastConnection,
  CastLaunch,
  CastRoute,
  CastSenderIdentity,
} from './route';

/** The custom message namespace of the library's cast receiver (`@nomercy-entertainment/nomercy-cast-receiver`). */
export const CAST_RECEIVER_NAMESPACE = 'urn:x-cast:entertainment.nomercy.player';

/** Branding for the library receiver, passed in `customData.brand` on load. */
export interface CastBrand {
  name?: string;
  logoUrl?: string;
  /** A plain CSS color. */
  accent?: string;
}

/** One timed entry the receiver applies on its media clock. `at` and `range` are media seconds. */
export interface CastFeedEntry {
  at?: number;
  title?: string;
  artist?: string;
  album?: string;
  cover?: string;
  backdrop?: string;
  themeColor?: string;
  range?: { start: number; end: number };
  /** The small "up next" line. */
  next?: { title?: string; cover?: string };
}

/** Options for {@link CastSenderPlugin}. */
export interface CastSenderOptions {
  /** Resume the receiver's saved series position on the initial handoff. */
  resume?: boolean;
  serverId?: string;
  sender?: CastSenderIdentity;
  /** Chromecast app id. */
  chromecastAppId?: string;
  /** Whether AirPlay is allowed (Safari only). */
  enableAirPlay?: boolean;
  /** Custom receiver namespace for messages. Default {@link CAST_RECEIVER_NAMESPACE}. */
  customReceiverNamespace?: string;
  /** Ask the receiver for its screen right after the session starts: `true` on, `false` dark. Default: send nothing. */
  screen?: boolean;
  /** Branding the library receiver shows small (name, logo) and uses as the accent when no theme color is set. Sent with every load. */
  brand?: CastBrand;
  /**
   * Resume local playback after the receiver disconnects, restoring the
   * receiver's last `currentTime` and play/pause state. Default `true`.
   */
  resumeLocalOnDisconnect?: boolean;
  /**
   * Default content type when the playlist item doesn't carry `mime`.
   * Defaults to the value of `defaultContentType()` on the subclass.
   */
  defaultContentType?: string;
  /**
   * Treat the source as a live (unbounded) stream. Default `false` — VOD/buffered.
   */
  live?: boolean;
  /** Load the Cast SDK in Chromium when the plugin mounts. Default `true`; off: the page loads it. */
  autoLoad?: boolean;
}

/** What a receiver reports: its clock moved, it paused or played, or the media ended. */
export type CastRemoteChange = 'time' | 'paused' | 'ended';

/** One cast session, seen from the player; a subclass that routes playback drives the receiver through it. */
export interface CastRemoteSession {
  observeSettings?: (listener: (settings: CastReceiverSettings) => void) => () => void;
  currentTime: () => number;
  duration: () => number;
  isPaused: () => boolean;
  /** True when the receiver's media is followed, not replaced: the current item, or what a resumed session plays. */
  playsCurrentItem: () => Promise<boolean>;
  play: () => void;
  pause: () => void;
  seek: (seconds: number) => void;
  /** Load the player's current item on the receiver. */
  loadCurrentItem: (opts: { startTime: number; autoplay: boolean }) => Promise<void>;
  /** Returns the unsubscribe call. */
  onChange: (listener: (change: CastRemoteChange) => void) => () => void;
}

/** Events emitted by {@link CastSenderPlugin}. */
export interface CastSenderEvents {
  /** A cast device can be reached (show the cast button) or not (hide it). */
  'cast:availability': { available: boolean };
  'cast:connected': { deviceName: string };
  'cast:disconnected': void;
  /** `code` ({@link CastErrorCodes} or a `core:` code) and `reason` are left out for a failure inside this library. */
  'cast:error': {
    error: Error;
    reason?: string;
    code?: string;
  };
  'cast:remote-state': { time: number; state: 'playing' | 'paused' | 'buffering' };
  'cast:media-changed': { contentId: string };
  unsupported: { reason: string; code?: string };
}

// ─────────────────────────────────────────────────────────────────────────────
// Minimal local typings for the Cast Web Sender SDK globals (`globalThis.cast`
// + `globalThis.chrome.cast`). Spec ref:
// https://developers.google.com/cast/docs/web_sender/integrate
// We only model the bits we actually call — the surface is tiny.
// ─────────────────────────────────────────────────────────────────────────────

type RemotePlayerEventHandler = (event: { value: unknown }) => void;

interface RemotePlayerLike {
  isConnected: boolean;
  isPaused: boolean;
  isMuted: boolean;
  isMediaLoaded?: boolean;
  playerState?: string | null;
  currentTime: number;
  duration: number;
  volumeLevel: number;
  mediaInfo: { contentId?: string } | null;
}

type CastContextEventHandler = (event: {
  castState?: string;
  sessionState?: string;
  errorCode?: string;
}) => void;

interface RemotePlayerControllerLike {
  addEventListener: (event: string, handler: RemotePlayerEventHandler) => void;
  removeEventListener: (event: string, handler: RemotePlayerEventHandler) => void;
  playOrPause: () => void;
  stop: () => void;
  seek: () => void;
  setVolumeLevel: () => void;
  muteOrUnmute: () => void;
}

interface CastSessionLike {
  loadMedia: (req: unknown) => Promise<unknown>;
  getSessionId?: () => string;
  getCastDevice?: () => { friendlyName?: string };
  getMediaSession?: () => null | CastMediaSessionLike;
  setVolume?: (level: number) => Promise<unknown>;
  getVolume?: () => number | undefined;
  sendMessage?: (namespace: string, message: unknown) => Promise<unknown> | void;
  addMessageListener?: (namespace: string, listener: (namespace: string, message: unknown) => void) => void;
  removeMessageListener?: (namespace: string, listener: (namespace: string, message: unknown) => void) => void;
}

/** The slice of the SDK's `chrome.cast.media.Media` the now-playing follow-up reads. */
interface CastMediaSessionLike extends Omit<CastChoiceMedia, 'media'> {
  idleReason?: null | string;
  currentItemId?: number;
  media?: NonNullable<CastChoiceMedia['media']> & {
    contentId?: string;
    contentType?: string;
    streamType?: string;
    duration?: number | null;
    customData?: unknown;
  };
  queueUpdateItems?: (request: unknown, onSuccess: () => void, onError: (error: { description?: null | string }) => void) => void;
}

interface CastContextLike {
  requestSession: () => Promise<unknown>;
  endCurrentSession?: (stopCasting?: boolean) => void;
  getCurrentSession?: () => null | CastSessionLike;
  setOptions?: (opts: Record<string, unknown>) => void;
  getCastState?: () => string;
  addEventListener?: (event: string, handler: CastContextEventHandler) => void;
  removeEventListener?: (event: string, handler: CastContextEventHandler) => void;
}

interface CastFrameworkGlobal {
  framework?: {
    CastContext?: { getInstance: () => CastContextLike };
    CastContextEventType?: { CAST_STATE_CHANGED: string; SESSION_STATE_CHANGED: string };
    CastState?: { NO_DEVICES_AVAILABLE: string; CONNECTED: string };
    SessionState?: {
      SESSION_STARTED: string;
      SESSION_RESUMED: string;
      SESSION_ENDED: string;
    };
    RemotePlayer?: new () => RemotePlayerLike;
    RemotePlayerController?: new (player: RemotePlayerLike) => RemotePlayerControllerLike;
    RemotePlayerEventType?: {
      IS_CONNECTED_CHANGED: string;
      IS_PAUSED_CHANGED: string;
      CURRENT_TIME_CHANGED: string;
      IS_MEDIA_LOADED_CHANGED: string;
      MEDIA_INFO_CHANGED: string;
      VOLUME_LEVEL_CHANGED: string;
      IS_MUTED_CHANGED: string;
      PLAYER_STATE_CHANGED?: string;
    };
  };
}

/**
 * Minimum set of `chrome.cast.media` constructors the bridge needs.
 * Subclasses' `buildMetadata` may read additional constructors off the same
 * object — the entire `chrome.cast.media` namespace gets passed through.
 */
/** Mutable subset of the Cast SDK `MediaInfo` the sender populates. */
export interface CastMediaInfo extends Record<string, unknown> {
  contentId?: string;
  contentType?: string;
  extras?: Record<string, unknown>;
  metadata?: unknown;
  streamType?: string;
}

/** Base Cast SDK `MediaMetadata` fields the sender writes; subclasses extend it. */
export interface CastMediaMetadata extends Record<string, unknown> {
  extras?: Record<string, unknown>;
  title?: string;
}

export interface ChromeCastMediaCtors {
  mediaInfo?(contentId: string, contentType: string): CastMediaInfo;
  loadRequest?(info: CastMediaInfo): Record<string, unknown>;
  genericMediaMetadata?(): CastMediaMetadata;
  streamType?(type: 'BUFFERED' | 'LIVE'): string;
  MediaInfo: new (contentId: string, contentType: string) => CastMediaInfo;
  LoadRequest: new (mediaInfo: unknown) => Record<string, unknown>;
  GenericMediaMetadata: new () => CastMediaMetadata;
  StreamType: { BUFFERED: string; LIVE: string };
  [k: string]: unknown;
}

function withExtras<Value extends Record<string, unknown>>(value: Value, known: string[]): Value {
  // The receiver expects extra fields at the top level, never a second copy in the payload.
  return Object.defineProperty(value, 'extras', {
    get: () => Object.fromEntries(Object.entries(value).filter(([key]) => !known.includes(key))),
  });
}

function mediaConstructors(media: ChromeCastMediaCtors): ChromeCastMediaCtors {
  return {
    ...media,
    mediaInfo: (id, type) => withExtras(new media.MediaInfo(id, type), [
      'contentId',
      'contentType',
      'metadata',
      'streamType',
    ]),
    loadRequest: (info) => new media.LoadRequest(info),
    genericMediaMetadata: () => withExtras(new media.GenericMediaMetadata(), ['title']),
    streamType: (type) => media.StreamType[type],
  };
}

interface ChromeCastGlobal {
  cast?: {
    media?: ChromeCastMediaCtors & { DEFAULT_MEDIA_RECEIVER_APP_ID?: string };
  };
}

/** How long a resumed session may take to report what the receiver plays. */
const RESUME_SETTLE_MS = 2000;

/** A load that carried sign-in data passes on the message only, and not even that when it repeats the token. */
function loadFailure(err: unknown, secret: string | undefined): Error {
  const error = err instanceof Error
    ? err
    : new Error(String(err));

  if (!secret)
    return error;

  return new Error(error.message.includes(secret)
    ? 'Cast load failed'
    : error.message);
}

/** Cast exists only in Chromium browsers, which define a `chrome` object. */
function isChromium(): boolean {
  const chromeGlobal = (globalThis as { chrome?: unknown }).chrome;

  return typeof chromeGlobal === 'object' && chromeGlobal !== null;
}

/**
 * Shared Cast sender plugin. Subclass per media library and override the
 * media-specific hooks; everything else is taken care of.
 */
export class CastSenderPlugin<
  TPlayer extends IPlayer<BaseEventMap> = IPlayer,
  TItem extends BasePlaylistItem = BasePlaylistItem,
> extends Plugin<TPlayer, CastSenderOptions, CastSenderEvents> {
  static override readonly id: string = 'cast-sender';
  static override readonly version: string = '2.0.0';
  static override readonly description: string = 'Chromecast sender — Web Sender SDK bridge';
  static override readonly translations: Translations = {
    en: enBundle,
    nl: nlBundle,
  };

  private connected: boolean = false;
  private remotePlayer: RemotePlayerLike | null = null;
  private remoteController: RemotePlayerControllerLike | null = null;
  private listeners: Array<{ event: string; handler: RemotePlayerEventHandler }> = [];
  /** Suppress player → cast forwarding while we're applying a cast → player update. */
  private applyingFromRemote: boolean = false;
  /** The resolved contentId the plugin itself last sent via `loadMedia()` — compared against MEDIA_INFO_CHANGED to tell a self-load echo from a genuine receiver-side switch. */
  private lastSentContentId: string | null = null;
  /** True while a subclass routes playback to the receiver; the event forwarders stay off then. */
  private routed: boolean = false;
  private available: boolean = false;
  private device: string | null = null;
  private direct: CastConnection | null = null;
  private controlTurn = 0;
  private reportedLevel: number | undefined;
  private resumePending = false;
  private opening: BasePlaylistItem | undefined;
  private selection: AbortController | null = null;
  private release?: () => void;
  private stopExit: (() => void) | undefined;
  private sdkReady: Promise<boolean> | null = null;
  private renewingSignIn: boolean = false;
  private stopListening: (() => void) | null = null;
  /** Counts loads, so a slow one that was passed by changes nothing. */
  private loadTurn: number = 0;
  private loading: boolean = false;
  private pendingSeek: number | null = null;
  private endReported: boolean = false;
  /** A resumed session already plays something: follow it, do not load over it. */
  private followsReceiver: boolean = false;
  /** The SDK clears the remote player on disconnect, so the hand back uses these. */
  private lastTime: number = 0;
  private lastPaused: boolean = true;
  private contextListeners: Array<{ event: string; handler: CastContextEventHandler }> = [];
  private readonly settingsListeners = new Set<(settings: CastReceiverSettings) => void>();

  observeSettings(listener: (settings: CastReceiverSettings) => void): () => void {
    this.settingsListeners.add(listener);

    return () => this.settingsListeners.delete(listener);
  }

  private readonly reportSettings = (): void => {
    const remote = this.remotePlayer;

    if (!remote || !this.settingsListeners.size) return;

    const settings = this.choices.settings(remote.volumeLevel, remote.isMuted);

    this.settingsListeners.forEach((listener) => listener(settings));
  };

  private readonly choices: CastChoices = new CastChoices({
    settingsChanged: this.reportSettings,
    // Generic mixin surface not visible on IPlayer — narrowed to the calls the choices make.
    player: () => this.player as unknown as ReturnType<CastChoicesHost['player']>,
    media: () =>
      this.loading
        ? null
        : this.castContext()?.getCurrentSession?.()
          ?.getMediaSession?.() ?? null,
    editRequest: (trackIds) => {
      const Request = this.chromeCastMedia()?.['EditTracksInfoRequest'] as new (ids: number[]) => unknown;

      return new Request(trackIds);
    },
    send: (namespace, message) => this.castContext()?.getCurrentSession?.()
      ?.sendMessage?.(namespace, message),
    refused: (reason, code) => { this.fail(code ?? CastErrorCodes.REFUSED, reason); },
    wait: (done, ms) => { this.timeout(done, ms); },
  });

  /**
   * Return the current playlist item from the player, or `undefined`.
   * Uses `WithCurrentItem<TItem>` to type the access narrowly; the cast is
   * `unknown` (not `any`) and breaks at compile time if the interface changes.
   */
  private _readCurrentItem(): TItem | undefined {
    const playerWithItem = this.player as unknown as WithCurrentItem<TItem>; // Generic mixin surface not visible on IPlayer — narrowed via local interface.

    return playerWithItem.item();
  }

  /**
   * Called by the plugin system when the plugin is mounted to a player.
   * Subscribes to `item`, `play`, `pause`, `stop`, `seek`, `volume`, and
   * `mute` player events, forwarding each to the active Cast session via the
   * RemotePlayerController. Events tagged `{source: 'cast'}` are skipped to
   * prevent re-broadcast loops when the bridge mirrors receiver state back.
   */
  override use(): void {
    this.on('beforeLoad', this.rememberLoad);

    this.on(MediaSessionPlugin, 'metadata', (meta) => {
      this.followNowPlaying(meta);
    });

    this.on('item', (_data) => {
      if (!this.isConnected() || this.routed || this.applyingFromRemote) return;

      void this.forwardCurrent();
    });

    this.on('play', (eventData) => {
      const payload = eventData as Record<string, unknown> | undefined;

      if (!this.isConnected() || this.routed || this.applyingFromRemote || payload?.['source'] === 'cast') return;

      this.forwardPlayPause(true);
    });

    this.on('pause', (eventData) => {
      const payload = eventData as Record<string, unknown> | undefined;

      if (!this.isConnected() || this.routed || this.applyingFromRemote || payload?.['source'] === 'cast') return;

      this.forwardPlayPause(false);
    });

    this.on('stop', (eventData) => {
      const payload = eventData as Record<string, unknown> | undefined;

      if (!this.isConnected() || this.routed || this.applyingFromRemote || payload?.['source'] === 'cast') return;

      this.forwardStop();
    });

    this.on('seek', (eventData) => {
      const payload = eventData as Record<string, unknown> | undefined;

      if (!this.isConnected() || this.routed || this.applyingFromRemote || payload?.['source'] === 'cast') return;

      this.forwardSeek(typeof payload?.['time'] === 'number'
        ? payload['time'] as number
        : 0);
    });

    this.on('volume', (eventData) => {
      const payload = eventData as Record<string, unknown> | undefined;

      if (!this.isConnected() || this.applyingFromRemote) return;

      this.forwardVolume(typeof payload?.['level'] === 'number'
        ? payload['level'] as number
        : 1);
    });

    this.on('mute', (eventData) => {
      const payload = eventData as Record<string, unknown> | undefined;

      if (!this.isConnected() || this.applyingFromRemote) return;

      this.forwardMute(!!payload?.['muted']);
    });

    this.on('subtitle', (eventData) => {
      const payload = eventData as Record<string, unknown> | undefined;

      // A new item clears the subtitle itself; nobody picked that.
      if (this.isConnected() && !payload?.['itemChange']) {
        this.choices.chose('subtitle');
      }
    });

    this.on('audioTrack', () => {
      if (this.isConnected()) {
        this.choices.chose('audio');
      }
    });

    this.on('playbackRate', () => {
      if (this.isConnected()) {
        this.choices.chose('rate');
      }
    });

    void this.prepareSdk();
  }

  /**
   * Called by the plugin system when the player is disposed or the plugin is
   * removed. Tears down RemotePlayerController listeners and ends any active
   * Cast session. Safe to call multiple times.
   */
  override dispose(): void {
    if (this.selection) {
      this.disconnect();
    }

    this.settingsListeners.clear();

    if (this.routed) {
      this.routed = false;
      this.detachRemote({ resume: false });
    }

    this.detachRemoteListeners();
    this.detachContextListeners();

    if (this.connected) {
      try {
        this.castContext()?.endCurrentSession?.(true);
      } catch { /* SDK absent or in a bad state — drop. */ }
    }

    this.connected = false;
    this.device = null;
  }

  /** Returns `true` while a Cast session is established and `connect()` has not been followed by `disconnect()` or a remote disconnect. */
  isConnected(): boolean {
    return this.connected;
  }

  /** Returns `true` while the browser reports a reachable cast device. */
  isAvailable(): boolean {
    return this.available;
  }

  /** Ask the receiver for its screen (`true`) or dark (`false`); a no-op without a session or on a receiver that ignores the namespace. */
  screen(on: boolean): void {
    this.sendToReceiver({
      type: 'screen',
      on,
    });
  }

  /** Gives the receiver timed entries; it follows its own media clock, so titles change while this device sleeps. */
  feed(entries: readonly CastFeedEntry[]): void {
    if (this.direct)
      return this.direct.feed?.(entries);

    this.sendToReceiver({
      type: 'feed',
      entries,
    });
  }

  /** Shows one entry on the receiver now, for a live stream whose metadata rotates. A no-op without a session. */
  pushLive(entry: CastFeedEntry): void {
    if (this.direct)
      return this.direct.pushLive?.(entry);

    this.sendToReceiver({
      type: 'live',
      entry,
    });
  }

  private sendToReceiver(message: unknown): void {
    const session = this.castContext()?.getCurrentSession?.();
    const namespace = this.opts?.customReceiverNamespace ?? CAST_RECEIVER_NAMESPACE;

    if (!this.connected || !session?.sendMessage) return;

    try {
      // A receiver without this namespace refuses every message; that is not a failure to tell.
      void Promise.resolve(session.sendMessage(namespace, message)).catch(() => {});
    } catch { /* receiver gone: drop. */ }
  }

  /** Turns a receiver error message on the library namespace into `cast:error`. */
  private listenToReceiver(session: CastSessionLike | null | undefined): void {
    const namespace = this.opts?.customReceiverNamespace ?? CAST_RECEIVER_NAMESPACE;

    const onMessage = (_namespace: string, raw: unknown): void => {
      let message: unknown = raw;

      if (typeof raw === 'string') {
        try {
          message = JSON.parse(raw);
        } catch {
          return;
        }
      }

      const { type, reason } = (message ?? {}) as { type?: unknown; reason?: unknown };

      if (type === 'exit' && session === this.castContext()?.getCurrentSession?.()) {
        this.handleRemoteDisconnect(true);

        return;
      }

      if (type === 'credentials') {
        void this.renewSignIn();
      }

      if (type !== 'error' || typeof reason !== 'string') return;

      this.fail('core:media/load-failed', reason);
    };

    session?.addMessageListener?.(namespace, onMessage);
    this.stopListening = () => session?.removeMessageListener?.(namespace, onMessage);
  }

  /** Answers a receiver that asks for sign-in data; asks that arrive while one runs share its answer. */
  private async renewSignIn(): Promise<void> {
    if (this.renewingSignIn) return;

    this.renewingSignIn = true;

    const signIn = await this.signIn();

    this.renewingSignIn = false;

    if (!signIn) return;

    this.sendToReceiver({
      type: 'credentials',
      credentials: signIn.credentials,
      credentialsType: signIn.credentialsType,
    });
  }

  private async signIn(): Promise<CastCredentials | undefined> {
    const answer = await askCastCredentials(this.playerCastConfig());

    if (answer.failed) {
      this.reportSignInFailure();
    }

    return answer.signIn;
  }

  private reportSignInFailure(): void {
    this.fail('core:auth/refresh-failed', 'credentials-unavailable', new Error('cast credentials unavailable'));
  }

  /** Tells one failure. A typed error of this library is handed on as it is. */
  private fail(code: string, reason: string, failure: unknown = reason): void {
    const error = failure instanceof PlayerError
      ? failure
      : new CastError(code, failure instanceof Error
          ? failure.message
          : String(failure), failure);

    this.emit('cast:error', {
      error,
      reason,
      code,
    });
  }

  /** The connected device's name, or `null` when no session is active. */
  deviceName(): string | null {
    return this.device;
  }

  // The backend opens the new item before the player commits its queue cursor.
  private readonly rememberLoad = (event: BaseEventMap['beforeLoad']): void => {
    if (this.routed) {
      this.opening = event.data.item;
    }
  };

  entryPolicy(): 'pre-screen' | 'play' {
    return this.connected
      ? 'play'
      : 'pre-screen';
  }

  remoteControl(): {
    deviceName: string;
    pause: () => void;
    play: () => void;
  } | null {
    if (!this.device || !this.connected)
      return null;

    const remote = this.direct ?? this.remoteSession();

    if (!remote)
      return null;

    const turn = this.controlTurn;
    const active = (): boolean => this.connected && turn === this.controlTurn;

    return {
      deviceName: this.device,
      pause: () => {
        if (active()) {
          remote.pause();
        }
      },
      play: () => {
        if (active()) {
          remote.play();
        }
      },
    };
  }

  async playOnReceiver(position = 0): Promise<boolean> {
    if (!this.connected || !this._readCurrentItem()?.url)
      return false;

    const turn = this.controlTurn;
    const remote = this.direct ?? this.remoteSession();
    let playing = false;

    try {
      if (remote) {
        playing = await withinCastWait(remote.playsCurrentItem(), () =>
          new CastError(CastErrorCodes.NO_ANSWER, 'cast-status-timeout'));
      }
    } catch (error) {
      if (this.connected && turn === this.controlTurn) {
        this.fail(CastErrorCodes.NO_ANSWER, 'cast-status-failed', error);
      }

      return this.connected;
    }

    if (!this.connected || turn !== this.controlTurn)
      return false;

    if (remote && playing) {
      if (remote.currentTime() !== position) {
        remote.seek(position);
      }

      if (remote.isPaused()) {
        remote.play();
      }

      return true;
    }

    this.resumePending = false;
    this.opening = undefined;
    await this.forwardCurrent(position, true);

    return true;
  }

  async connectTo(route: CastRoute): Promise<void> {
    if (this.connected || this.selection) {
      this.disconnect();
    }

    const selection = new AbortController();
    const { signal } = selection;

    this.selection = selection;

    this.release = claim(this.opts?.sender, () =>
      this.disconnect());

    const ready = await wakeRoute(route, signal);

    if (signal.aborted) return;

    if (!ready) {
      this.disconnect();
      this.fail(CastErrorCodes.LAUNCH_TIMEOUT, 'cast-wake-timeout');

      return;
    }

    try {
      const answer = route.open(signal).then((session) => {
        if (signal.aborted) {
          session.stop();
        }

        return session;
      });
      const connection = await withinCastWait(answer, () =>
        new CastError(CastErrorCodes.LAUNCH_TIMEOUT, 'cast-start-timeout'));

      if (!signal.aborted) {
        await this.attachConnection(connection);
      }
    } catch (error) {
      if (signal.aborted) return;

      this.disconnect();
      this.fail(CastErrorCodes.LAUNCH_FAILED, 'cast-start-failed', error);
    }
  }

  private async attachConnection(connection: CastConnection): Promise<void> {
    this.direct = connection;
    this.device = connection.deviceName;
    this.connected = true;
    this.routed = this.routesPlayback();
    this.bindControls(connection);

    this.stopExit = connection.onExit?.(() => {
      if (this.direct === connection) {
        this.disconnect({ stopReceiver: false });
      }
    });

    this.emit('cast:connected', { deviceName: this.device });

    if (!this.routed) {
      await this.forwardCurrent(this.player.time(), true);

      return;
    }

    await this.attachRemote({
      currentTime: () => connection.currentTime(),
      duration: () => connection.duration(),
      isPaused: () => connection.isPaused(),
      playsCurrentItem: () => connection.playsCurrentItem(),
      play: () => connection.play(),
      pause: () => connection.pause(),
      seek: (time) => connection.seek(time),
      onChange: (listener) => connection.onChange(listener),
      loadCurrentItem: ({ startTime, autoplay }) => this.forwardCurrent(startTime, autoplay),
    });
  }

  /**
   * Opens the Cast session picker and waits for the user to choose a device.
   * Once the session is established the bridge attaches RemotePlayerController
   * listeners and immediately forwards the current playlist item to the receiver.
   *
   * Emits `cast:connected` on success. Emits `cast:error` and re-throws on
   * failure. Emits `unsupported` and throws `BrowserPolicyError` if the Cast
   * SDK (`cast.framework`) is absent from the page — non-Chromium browsers
   * always land here.
   *
   * @throws {BrowserPolicyError} `core:policy/castUnavailable` — Cast SDK not loaded.
   */
  async connect(): Promise<void> {
    if (this.connected) return;

    const ctx = this.castContext() ?? (await this.prepareSdk()
      ? this.castContext()
      : null);
    const id = (this.constructor as typeof CastSenderPlugin).id;

    if (!ctx) {
      this.emit('unsupported', {
        reason: 'cast-sdk-missing',
        code: CastErrorCodes.DISCOVERY_FAILED,
      });

      throw new BrowserPolicyError({
        code: 'core:policy/castUnavailable',
        severity: 'error',
        scope: {
          kind: 'plugin',
          id,
        },
        message: 'Cast SDK is not available — load cast.framework before calling connect().',
      });
    }

    try {
      if ((await prepareCastStart(this.playerCastConfig(), this.opts?.chromecastAppId)).failed) {
        this.reportSignInFailure();
      }

      await requestCastSession(ctx);
      await this.startSession(false);
    } catch (err) {
      this.connected = false;

      if (err instanceof BrowserPolicyError && err.code === 'core:policy/castStartTimeout') {
        this.fail(CastErrorCodes.LAUNCH_TIMEOUT, 'cast-start-timeout', err);
      } else {
        this.fail(CastErrorCodes.LAUNCH_FAILED, `cast-start-failed-${castStatus(err)}`, err);
      }

      throw err;
    }
  }

  /**
   * Ends the current Cast session and tears down the RemotePlayerController
   * listeners. Idempotent — safe to call when already disconnected. Emits
   * `cast:disconnected`. Emits `unsupported` if the SDK is absent.
   * `stopReceiver: false` leaves the TV playing and the player paused at its position.
   */
  disconnect(options: { stopReceiver?: boolean } = {}): void {
    const stopReceiver = options.stopReceiver !== false;

    if (this.selection) {
      this.selection.abort();
      this.selection = null;
      this.release?.();
      this.stopExit?.();
      const connection = this.direct;

      this.direct = null;
      this.loadTurn++;

      if (stopReceiver) {
        connection?.stop();
      }

      this.handleRemoteDisconnect(true);

      return;
    }

    const ctx = this.castContext();

    if (!ctx) {
      this.emit('unsupported', {
        reason: 'cast-sdk-missing',
        code: CastErrorCodes.DISCOVERY_FAILED,
      });

      return;
    }

    if (this.routed || !stopReceiver) {
      this.handleRemoteDisconnect(!stopReceiver);
    } else {
      this.detachRemoteListeners();
      this.connected = false;
      this.device = null;
      this.emit('cast:disconnected', undefined as never);
    }

    try {
      ctx.endCurrentSession?.(stopReceiver);
    } catch { /* SDK in a bad state — drop. */ }
  }

  // ── Hooks for subclasses ───────────────────────────────────────────────

  /**
   * Default content type when the playlist item lacks `mime` / `contentType`.
   * Override to specialize per media library (audio vs video).
   */
  protected defaultContentType(): string {
    return 'application/octet-stream';
  }

  /**
   * Build a `chrome.cast.media.*MediaMetadata` from the current playlist
   * item. Override to plug in `MusicTrackMediaMetadata`, `TvShowMediaMetadata`,
   * etc., and resolve URLs via `this.resolveUrl(url, 'poster' | 'sprite')`.
   *
   * Default returns a minimal `GenericMediaMetadata` with the title only.
   */
  protected async buildMetadata(item: BasePlaylistItem, ctors: ChromeCastMediaCtors): Promise<unknown> {
    const meta = new ctors.GenericMediaMetadata();
    const name = 'name' in item && typeof item.name === 'string'
      ? item.name
      : '';

    meta['title'] = item.title ?? name;

    return meta;
  }

  /** Map now-playing metadata to cast metadata for the in-place update; override per library. */
  protected nowPlayingMetadata(meta: MediaSessionMetadata, ctors: ChromeCastMediaCtors): unknown {
    const out = new ctors.GenericMediaMetadata();

    out['title'] = meta.title ?? '';

    if (meta.artist) {
      out['subtitle'] = meta.artist;
    }

    if (meta.artwork?.length) {
      out['images'] = meta.artwork.map((art) => ({ url: art.src }));
    }

    return out;
  }

  /** `true`: the subclass takes playback over in `attachRemote()`, and the event forwarders stay off. */
  protected routesPlayback(): boolean {
    return false;
  }

  /** Move playback to the receiver. Called once per session when `routesPlayback()` is true. */
  protected async attachRemote(_remote: CastRemoteSession): Promise<void> {}

  /** Bring playback back from the receiver; `resume: false` on dispose. */
  protected detachRemote(_opts: { resume: boolean }): void {}

  // ── Internals ──────────────────────────────────────────────────────────

  /** Resolve the global cast.framework, or null if absent. */
  private castFramework(): CastFrameworkGlobal['framework'] | null {
    const emptyFallback: unknown = {};
    const castGlobal = (typeof globalThis !== 'undefined'
      ? globalThis
      : emptyFallback) as { cast?: CastFrameworkGlobal };

    return castGlobal.cast?.framework ?? null;
  }

  /** Resolve the global cast.framework.CastContext, or null if absent. */
  protected castContext(): CastContextLike | null {
    if (this.selection)
      return null;

    const fw = this.castFramework();

    if (!fw?.CastContext)
      return null;

    try {
      return fw.CastContext.getInstance();
    } catch { return null; }
  }

  /** Resolve the chrome.cast.media constructors, or null if absent. */
  protected chromeCastMedia(): ChromeCastMediaCtors | null {
    const emptyFallback: unknown = {};
    const chromeGlobal = (typeof globalThis !== 'undefined'
      ? globalThis
      : emptyFallback) as { chrome?: ChromeCastGlobal };

    const media = chromeGlobal.chrome?.cast?.media;

    return media
      ? mediaConstructors(media)
      : null;
  }

  /** Load the SDK once (Chromium only), set the receiver app and follow device and session state. */
  private prepareSdk(): Promise<boolean> {
    this.sdkReady ??= (async () => {
      if (!this.castFramework()) {
        const opts: CastSenderOptions = this.opts ?? {};

        if (opts.autoLoad === false || !isChromium())
          return false;

        try {
          await ensureCastSdkLoaded(this.playerCastConfig(), elementsFor(this.playerSetup()));
        } catch {
          this.emit('unsupported', {
            reason: 'cast-sdk-load-failed',
            code: CastErrorCodes.DISCOVERY_FAILED,
          });

          return false;
        }
      }

      return this.watchContext();
    })();

    return this.sdkReady;
  }

  private playerSetup(): BasePlayerConfig | undefined {
    return (this.player as unknown as { options?: BasePlayerConfig }).options; // `options` is on the composed player, not on IPlayer.
  }

  private playerCastConfig(): CastConfig | undefined {
    return this.playerSetup()?.cast;
  }

  private watchContext(): boolean {
    const fw = this.castFramework();
    const ctx = this.castContext();

    if (!fw || !ctx)
      return false;

    try {
      configureCastContext(this.playerCastConfig(), this.opts?.chromecastAppId);
    } catch { /* SDK in a bad state — keep its defaults. */ }

    const events = fw.CastContextEventType;

    if (events && ctx.addEventListener) {
      this.listenContext(ctx, events.CAST_STATE_CHANGED, (event) => {
        this.setAvailable(event.castState ?? ctx.getCastState?.());
      });

      this.listenContext(ctx, events.SESSION_STATE_CHANGED, (event) => {
        this.onSessionState(event.sessionState, event.errorCode);
      });
    }

    const castState = ctx.getCastState?.();

    this.setAvailable(castState);

    if (castState !== undefined && castState === fw.CastState?.CONNECTED && ctx.getCurrentSession?.()) {
      void this.startSession(true);
    }

    return true;
  }

  private listenContext(ctx: CastContextLike, event: string, handler: CastContextEventHandler): void {
    // eslint-disable-next-line player/no-raw-timers-in-plugin -- CastContext is not an EventTarget; cleanup is tracked in this.contextListeners.
    ctx.addEventListener?.(event, handler);

    this.contextListeners.push({
      event,
      handler,
    });
  }

  private detachContextListeners(): void {
    const ctx = this.contextListeners.length > 0
      ? this.castContext()
      : null;

    for (const { event, handler } of this.contextListeners) {
      try {
        ctx?.removeEventListener?.(event, handler);
      } catch { /* SDK gone — drop. */ }
    }

    this.contextListeners = [];
  }

  private setAvailable(castState: string | undefined): void {
    const noDevices = this.castFramework()?.CastState?.NO_DEVICES_AVAILABLE ?? 'NO_DEVICES_AVAILABLE';
    const available = castState !== undefined && castState !== noDevices;

    if (available === this.available) return;

    this.available = available;
    this.emit('cast:availability', { available });
  }

  private onSessionState(state: string | undefined, errorCode?: string): void {
    if (this.selection) return;

    const states = this.castFramework()?.SessionState;

    if (!states || !state) return;

    if (state === states.SESSION_ENDED) {
      if (errorCode) {
        this.fail(CastErrorCodes.SESSION_LOST, `cast-session-lost-${errorCode}`);
      }

      if (this.connected) {
        this.handleRemoteDisconnect();
      }

      return;
    }

    const ctx = this.castContext();

    if (ctx && isCastStartAbandoned(ctx)) return;

    if (state === states.SESSION_STARTED || state === states.SESSION_RESUMED) {
      void this.startSession(state === states.SESSION_RESUMED);
    }
  }

  /** Take on the current session once, whether `connect()`, the browser cast menu or a page reload started it. */
  private async startSession(resumed: boolean): Promise<void> {
    if (this.connected || this.selection) return;

    const session = this.castContext()?.getCurrentSession?.();

    this.connected = true;
    this.device = session?.getCastDevice?.()?.friendlyName ?? 'Cast device';
    this.routed = this.routesPlayback();
    this.followsReceiver = false;
    this.lastTime = 0;
    this.lastPaused = true;
    this.attachRemoteListeners();

    this.bindControls(session);

    this.choices.reset(resumed);
    this.emit('cast:connected', { deviceName: this.device });
    this.listenToReceiver(session);

    if (this.opts?.screen !== undefined) {
      this.screen(this.opts.screen);
    }

    if (resumed) {
      await this.settleRemote();

      if (!this.connected) return;

      await this.followReceiver();
      this.choices.watch();
    }

    if (!this.routed) {
      if (!this.followsReceiver) {
        void this.forwardCurrent(this.player.time(), this.player.playState?.() === PlayState.PAUSED
          ? false
          : undefined);
      }

      return;
    }

    const remote = this.remoteSession();

    if (!remote || !this.connected) return;

    try {
      await this.attachRemote(remote);
    } catch (err) {
      this.emit('cast:error', {
        error: err instanceof Error
          ? err
          : new Error(String(err)),
      });
    }
  }

  /** Take what a resumed session plays, and tell the app when that is another item. */
  private async followReceiver(): Promise<void> {
    const remote = this.remotePlayer;
    const contentId = remote?.mediaInfo?.contentId;

    if (!remote?.isMediaLoaded || !contentId) return;

    this.followsReceiver = true;

    if (contentId === await this.currentContentId()) {
      this.lastSentContentId = contentId;
    } else {
      this.emit('cast:media-changed', { contentId });
    }
  }

  /** A resumed session needs a moment to report what the receiver plays. */
  private settleRemote(): Promise<void> {
    const remote = this.remotePlayer;
    const ctrl = this.remoteController;
    const loadedEvent = this.castFramework()?.RemotePlayerEventType?.IS_MEDIA_LOADED_CHANGED;

    if (!remote || !ctrl || !loadedEvent || remote.isMediaLoaded)
      return Promise.resolve();

    return new Promise<void>((resolve) => {
      const done = (): void => {
        try {
          ctrl.removeEventListener(loadedEvent, done);
        } catch { /* receiver gone — drop. */ }

        resolve();
      };

      // eslint-disable-next-line player/no-raw-timers-in-plugin -- RemotePlayerController is not an EventTarget; done() removes it.
      ctrl.addEventListener(loadedEvent, done);
      this.timeout(done, RESUME_SETTLE_MS);
    });
  }

  /** The session as the routing subclass drives it, built on the shared RemotePlayer. */
  private remoteSession(): CastRemoteSession | null {
    const remote = this.remotePlayer;
    const ctrl = this.remoteController;
    const events = this.castFramework()?.RemotePlayerEventType;

    if (!remote || !ctrl || !events)
      return null;

    return {
      observeSettings: (listener) => this.observeSettings(listener),
      currentTime: () => remote.currentTime ?? 0,
      duration: () => remote.duration ?? 0,
      isPaused: () => remote.isPaused,
      playsCurrentItem: async () => {
        if (this.followsReceiver) {
          this.followsReceiver = false;

          return true;
        }

        const contentId = remote.mediaInfo?.contentId;

        return contentId !== undefined && contentId === await this.currentContentId();
      },
      play: () => {
        if (remote.isPaused) {
          this.forwardRaw(() => ctrl.playOrPause());
        }
      },
      pause: () => {
        if (!remote.isPaused) {
          this.forwardRaw(() => ctrl.playOrPause());
        }
      },
      seek: (seconds) => {
        this.forwardSeek(seconds);
      },
      loadCurrentItem: ({ startTime, autoplay }) => this.forwardCurrent(startTime, autoplay),
      onChange: (listener) => {
        // Before the media is loaded the receiver reports a zero clock: the player keeps its own until then.
        const loaded = (): boolean => remote.isMediaLoaded !== false;
        const wiring: Array<[string, RemotePlayerEventHandler]> = [
          [events.CURRENT_TIME_CHANGED, () => {
            if (loaded()) {
              listener('time');
            }
          }],
          [events.IS_PAUSED_CHANGED, () => {
            if (loaded()) {
              listener('paused');
            }
          }],
        ];

        if (events.PLAYER_STATE_CHANGED) {
          wiring.push([events.PLAYER_STATE_CHANGED, () => {
            if (this.itemFinished()) {
              listener('ended');
            }
          }]);
        }

        for (const [event, handler] of wiring) {
          this.subscribeRemote(event, handler);
        }

        return () => {
          for (const [event, handler] of wiring) {
            this.unsubscribeRemote(event, handler);
          }
        };
      },
    };
  }

  /** True once for each loaded item the receiver finished, however often it says so. */
  private itemFinished(): boolean {
    if (this.remotePlayer?.playerState !== 'IDLE') {
      this.endReported = false;

      return false;
    }

    const media = this.castContext()?.getCurrentSession?.()
      ?.getMediaSession?.();

    if (this.endReported || media?.idleReason !== 'FINISHED')
      return false;

    this.endReported = true;

    return true;
  }

  private forwardRaw(call: () => void): void {
    try {
      call();
    } catch { /* receiver gone — drop. */ }
  }

  private subscribeRemote(event: string, handler: RemotePlayerEventHandler): void {
    // eslint-disable-next-line player/no-raw-timers-in-plugin -- RemotePlayerController is not an EventTarget; cleanup is tracked in this.listeners.
    this.remoteController?.addEventListener(event, handler);

    this.listeners.push({
      event,
      handler,
    });
  }

  private unsubscribeRemote(event: string, handler: RemotePlayerEventHandler): void {
    try {
      this.remoteController?.removeEventListener(event, handler);
    } catch { /* receiver gone — drop. */ }

    this.listeners = this.listeners.filter((entry) => entry.handler !== handler);
  }

  /** Wire up RemotePlayerController event subscriptions for cast → player mirroring. */
  private attachRemoteListeners(): void {
    this.detachRemoteListeners();
    const fw = this.castFramework();

    if (!fw?.RemotePlayer || !fw.RemotePlayerController || !fw.RemotePlayerEventType) return;

    try {
      const remote = new fw.RemotePlayer();
      const controller = new fw.RemotePlayerController(remote);
      const ev = fw.RemotePlayerEventType;

      this.remotePlayer = remote;
      this.remoteController = controller;

      const subscribe = (event: string, handler: RemotePlayerEventHandler): void => {
        // eslint-disable-next-line player/no-raw-timers-in-plugin -- Cast SDK's RemotePlayerController is not an EventTarget, so this.listen() can't wrap it; cleanup is tracked manually via this.listeners.
        controller.addEventListener(event, handler);

        this.listeners.push({
          event,
          handler,
        });
      };

      subscribe(ev.IS_CONNECTED_CHANGED, () => {
        if (!remote.isConnected) {
          this.handleRemoteDisconnect();
        } else {
          this.emitPlayer('castState', { state: 'connected' });
        }
      });

      subscribe(ev.VOLUME_LEVEL_CHANGED, () => {
        this.mirrorVolume(remote.volumeLevel);
        this.reportSettings();
      });

      subscribe(ev.IS_MUTED_CHANGED, () => {
        this.mirrorMute(remote.isMuted);
        this.reportSettings();
      });

      const playing = (): boolean => remote.isConnected && remote.isMediaLoaded !== false;

      subscribe(ev.CURRENT_TIME_CHANGED, () => {
        if (playing()) {
          this.lastTime = remote.currentTime ?? 0;
        }
      });

      subscribe(ev.IS_PAUSED_CHANGED, () => {
        if (playing()) {
          this.lastPaused = remote.isPaused;
        }
      });

      // The media session, with its tracks and speed, appears or changes with these.
      for (const event of [ev.IS_MEDIA_LOADED_CHANGED, ev.MEDIA_INFO_CHANGED, ev.CURRENT_TIME_CHANGED]) {
        subscribe(event, () => {
          this.choices.watch();
        });
      }

      subscribe(ev.MEDIA_INFO_CHANGED, () => {
        const contentId = remote.mediaInfo?.contentId;

        if (!contentId || contentId === this.lastSentContentId) return;

        this.lastSentContentId = null;
        this.emit('cast:media-changed', { contentId });
      });

      if (this.routed) return;

      if (ev.PLAYER_STATE_CHANGED) {
        subscribe(ev.PLAYER_STATE_CHANGED, () => {
          if (this.itemFinished()) {
            this.emitPlayer('ended', undefined);
          }
        });
      }

      subscribe(ev.IS_PAUSED_CHANGED, () => {
        const evtName = remote.isPaused
          ? 'pause'
          : 'play';

        this.applyingFromRemote = true;

        try {
          this.emitPlayer(evtName, {
            source: 'cast',
            silent: true,
          });
        } finally {
          this.applyingFromRemote = false;
        }

        this.emit('cast:remote-state', {
          time: remote.currentTime ?? 0,
          state: remote.isPaused
            ? 'paused'
            : 'playing',
        });
      });

      subscribe(ev.CURRENT_TIME_CHANGED, () => {
        // While the media loads the receiver reports a zero clock.
        if (remote.isMediaLoaded === false) return;

        this.applyingFromRemote = true;

        try {
          this.emitPlayer('time', {
            time: remote.currentTime ?? 0,
            source: 'cast',
          });
        } finally { this.applyingFromRemote = false; }
      });

      subscribe(ev.IS_MEDIA_LOADED_CHANGED, () => {
        if (remote.mediaInfo) {
          this.emitPlayer('mediaReady', undefined);
        }
      });
    } catch (err) {
      // SDK present but constructors failed — surface as cast:error.
      this.emit('cast:error', {
        error: err instanceof Error
          ? err
          : new Error(String(err)),
      });
    }
  }

  /** Unsubscribes every registered RemotePlayerController listener and clears the remote player references. */
  private detachRemoteListeners(): void {
    this.opening = undefined;
    receiverLevels.delete(this.player);
    this.choices.reset();

    try {
      this.stopListening?.();
    } catch { /* receiver gone — drop. */ }

    this.stopListening = null;

    if (!this.remoteController) {
      this.listeners = [];
      this.remotePlayer = null;

      return;
    }

    for (const { event, handler } of this.listeners) {
      try {
        this.remoteController.removeEventListener(event, handler);
      } catch { /* receiver gone — drop. */ }
    }

    this.listeners = [];
    this.remoteController = null;
    this.remotePlayer = null;
  }

  /**
   * Invoked by the IS_CONNECTED_CHANGED listener when `remote.isConnected`
   * becomes false. Captures the receiver's last position and pause state,
   * tears down the session, then optionally restores playback locally so the
   * user's media keeps going without manual intervention.
   * Controlled by `CastSenderOptions.resumeLocalOnDisconnect` (default `true`).
   */
  private handleRemoteDisconnect(leftPlaying: boolean = false): void {
    if (!this.connected) return;

    const remote = this.remotePlayer;
    // A cleared remote reads not connected at zero.
    const wasPaused = remote && (remote.isConnected || remote.currentTime > 0)
      ? remote.isPaused
      : this.lastPaused;
    const lastTime = remote?.currentTime || this.lastTime;
    const opts: CastSenderOptions = this.opts ?? {};
    const resume = !leftPlaying && opts.resumeLocalOnDisconnect !== false;
    const routed = this.routed;

    this.routed = false;

    // The SDK clears the receiver state on disconnect, so the routing subclass hands back from its own copy.
    if (routed) {
      this.detachRemote({ resume });
    }

    this.detachRemoteListeners();
    this.connected = false;
    this.device = null;
    this.emitPlayer('castState', { state: 'disconnected' });
    this.emit('cast:disconnected', undefined as never);

    if (leftPlaying || (resume && !routed)) {
      try {
        if (typeof this.player.time === 'function' && lastTime > 0) {
          this.player.time(lastTime, { source: 'cast' });
        }

        // A receiver left playing must not be doubled by the player.
        if (wasPaused || leftPlaying) {
          void this.player.pause?.({ source: 'cast' });
        } else {
          void this.player.play?.({ source: 'cast' });
        }
      } catch { /* local player not ready — drop. */ }
    }
  }

  /**
   * Reads the current playlist item, resolves its URL through the player's
   * auth-aware URL resolver, constructs a `chrome.cast.media.MediaInfo`
   * (via `buildMetadata()`), and calls `session.loadMedia()`. Emits
   * `cast:error` on failure rather than throwing. No-ops if there is no
   * active session, no `chrome.cast.media` namespace, or no current item.
   */
  private async currentContentId(): Promise<string | null> {
    const url = (this._readCurrentItem() as { url?: string } | undefined)?.url;

    if (!url)
      return null;

    try {
      return await this.receiverUrl(url);
    } catch { return null; }
  }

  /** The media URL the receiver fetches: a relative path keeps the player's baseUrl path, as 'media' does. */
  protected async receiverUrl(rawUrl: string): Promise<string> {
    const base = this.player.baseUrl?.();
    const isAbsolute = /^[a-z][a-z\d+\-.]*:/iu.test(rawUrl);
    const url = base && !isAbsolute
      ? joinPrefix(base, rawUrl)
      : rawUrl;

    return (await this.resolveUrl(url, 'cast')).href;
  }

  /** The item's subtitle files, at the addresses the receiver fetches. */
  private subtitleTracks(item: BasePlaylistItem): Promise<CastSubtitleTracks> {
    // Generic mixin surface not visible on IPlayer, narrowed as for the choices.
    const player = this.player as unknown as ReturnType<CastChoicesHost['player']>;
    const index = player.subtitle?.()?.index;
    const chosen = index === undefined
      ? undefined
      : player.subtitles()[index]?.url;

    return castSubtitleTracks(itemSubtitleFiles({ item: () => item }), chosen, (url) =>
      this.receiverUrl(url));
  }

  /** The item's own type, else the stream type its path names, else the library default. */
  private receiverContentType(item: {
    url?: string;
    mime?: string;
    contentType?: string;
  }): string {
    const explicit = item.mime ?? item.contentType ?? this.opts?.defaultContentType;

    if (explicit)
      return explicit;

    const path = (item.url ?? '').split(/[?#]/u)[0]!.toLowerCase();

    if (path.endsWith('.m3u8'))
      return 'application/x-mpegURL';

    if (path.endsWith('.mpd'))
      return 'application/dash+xml';

    return this.defaultContentType();
  }

  /** The optional `backdrop` (image URL), `themeColor` (CSS color) and `brand` for the receiver, or `undefined` when none is set. */
  private receiverCustomData(source: { backdrop?: string; themeColor?: string }): undefined | {
    backdrop?: string;
    themeColor?: string;
    brand?: CastBrand;
  } {
    const data: {
      backdrop?: string;
      themeColor?: string;
      brand?: CastBrand;
    } = {};

    if (this.opts?.brand) {
      data.brand = this.opts.brand;
    }

    if (source.backdrop) {
      data.backdrop = source.backdrop;
    }

    if (source.themeColor) {
      data.themeColor = source.themeColor;
    }

    return Object.keys(data).length > 0
      ? data
      : undefined;
  }

  /** Update the cast item in place (no reload) while the session plays this player's media. */
  private followNowPlaying(meta: MediaSessionMetadata): void {
    if (!this.connected || this.lastSentContentId === null) return;

    const ctors = this.chromeCastMedia();
    const QueueItem = ctors?.['QueueItem'] as (new (info: unknown) => Record<string, unknown>) | undefined;
    const UpdateRequest = ctors?.['QueueUpdateItemsRequest'] as (new (items: unknown[]) => unknown) | undefined;
    const media = this.castContext()?.getCurrentSession?.()
      ?.getMediaSession?.();
    const playing = media?.media;

    if (!ctors || !QueueItem || !UpdateRequest || !media?.queueUpdateItems) return;

    if (!playing?.contentId || playing.contentId !== this.lastSentContentId) return;

    if (typeof media.currentItemId !== 'number') return;

    try {
      const info = new ctors.MediaInfo(playing.contentId, playing.contentType ?? this.defaultContentType());

      info.metadata = this.namedMetadata(this.nowPlayingMetadata(meta, ctors));
      info.streamType = playing.streamType ?? ctors.StreamType.BUFFERED;
      info['duration'] = playing.duration;

      keepSubtitles(info, playing, this.receiverCustomData(meta));

      const item = new QueueItem(info);

      item['itemId'] = media.currentItemId;

      media.queueUpdateItems(new UpdateRequest([item]), () => {}, (error) => {
        this.fail(
          CastErrorCodes.REFUSED,
          `cast-update-failed-${castStatus(error)}`,
          new Error(error.description ?? 'Cast queueUpdateItems failed'),
        );
      });
    } catch (err) {
      this.emit('cast:error', {
        error: err instanceof Error
          ? err
          : new Error(String(err)),
      });
    }
  }

  private usesDefaultReceiver(): boolean {
    const app = this.opts?.chromecastAppId ?? castReceiverAppId(this.playerCastConfig());

    return app === DEFAULT_CAST_RECEIVER_APP_ID || app === 'CC1AD845';
  }

  private bindControls(session: Pick<CastSessionLike, 'getVolume'> | null | undefined): void {
    this.controlTurn++;
    this.resumePending = this.opts?.resume === true;
    this.mirrorVolume(session?.getVolume?.() ?? this.remotePlayer?.volumeLevel);
    // The initial slider may be an SDK placeholder. Only a getter or a change starts stepping.
    this.reportedLevel = undefined;

    receiverLevels.set(this.player, () => {
      const level = session?.getVolume
        ? session.getVolume()
        : this.reportedLevel;

      if (level !== undefined && level >= 0 && level <= 1)
        return Math.round(level * 100);

      return undefined;
    });
  }

  private namedMetadata<Value>(metadata: Value): Value {
    if (this.opts?.sender && metadata && typeof metadata === 'object') {
      Object.assign(metadata, { deviceName: this.device });
    }

    return metadata;
  }

  private async launch(item: BasePlaylistItem, startTime = 0, autoplay = true): Promise<CastLaunch> {
    const deviceName = this.device;

    if (!deviceName || !item.url)
      throw new CastError(CastErrorCodes.REFUSED, 'cast-load-failed');

    const describe = async (entry: BasePlaylistItem): Promise<CastLaunch['media']> => ({
      contentId: await this.receiverUrl(entry.url ?? ''),
      contentType: this.receiverContentType(entry),
      metadata: {
        ...entry.title && { title: entry.title },
        deviceName,
      },
    });
    const media = await describe(item);
    const launch: CastLaunch = {
      media,
      currentTime: startTime,
      autoplay,
    };
    const server = this.opts?.serverId;
    const audio = this.player.audioTrack?.()?.track;

    if (server || audio || this.resumePending) {
      launch.customData = {
        ...this.resumePending && { resume: true },
        ...server && { server_id: server },
        ...audio && { audio },
      };
    }

    const queue = this.player.queue?.()?.filter((entry) => entry.url && !('drm' in entry && entry.drm));
    const startIndex = queue?.findIndex((entry) => entry.id === item.id);

    if (queue && queue.length > 1 && startIndex !== undefined && startIndex >= 0) {
      const items = await Promise.all(queue.map(async (entry, index) => ({
        itemId: index + 1,
        media: index === startIndex
          ? media
          : await describe(entry),
      })));

      launch.queueData = {
        items,
        startIndex,
      };
    }

    return launch;
  }

  private async forwardCurrent(startTime?: number, autoplay?: boolean): Promise<void> {
    const direct = this.direct;
    const ctx = this.castContext();
    const session = ctx?.getCurrentSession?.();
    const ctors = this.chromeCastMedia();

    if (!direct && (!session?.loadMedia || !ctors)) return;

    const item = this.opening ?? this._readCurrentItem();

    this.opening = undefined;

    if (!item?.url) return;

    const opts: CastSenderOptions = this.opts ?? {};
    const contentType = this.receiverContentType(item);
    let secret: string | undefined;
    const turn = ++this.loadTurn;
    const passed = (): boolean => turn !== this.loadTurn || !this.connected;

    this.loading = true;
    this.pendingSeek = null;

    try {
      const protectedItem = 'drm' in item && item.drm;

      if (protectedItem && this.usesDefaultReceiver()) {
        this.loading = false;
        this.fail(CastErrorCodes.UNSUPPORTED, 'cast-load-protected');

        return;
      }

      // Receiver fetches the URL itself — push auth via the player's
      // URL resolver so query-string / signed-URL schemes reach the
      // cast device.
      const launch = await this.launch(item, startTime, autoplay);
      const url = launch.media.contentId;

      if (passed()) return;

      this.resumePending = false;

      if (/^blob:/iu.test(url)) {
        this.loading = false;
        this.fail(CastErrorCodes.UNSUPPORTED, 'cast-load-blob');

        return;
      }

      if (direct) {
        await withinCastWait(direct.loadMedia(launch), () =>
          new CastError(CastErrorCodes.NO_ANSWER, 'Cast load got no answer'));

        if (!passed()) {
          this.loading = false;
        }

        return;
      }

      if (!session || !ctors) return;

      const mediaInfo = new ctors.MediaInfo(url, contentType);
      const metadata = await this.buildMetadata(item, ctors);

      mediaInfo.metadata = this.namedMetadata(metadata);

      const subtitles = await this.subtitleTracks(item);

      mediaInfo.streamType = opts.live
        ? ctors.StreamType.LIVE
        : ctors.StreamType.BUFFERED;

      const request = new ctors.LoadRequest(mediaInfo);

      addSubtitles(mediaInfo, request, this.receiverCustomData(item), subtitles);

      if (launch.queueData) {
        request['queueData'] = launch.queueData;
      }

      if (launch.customData) {
        request['customData'] = launch.customData;
      }

      if (startTime || (startTime === 0 && autoplay === true)) {
        request['currentTime'] = startTime;
      }

      if (autoplay !== undefined) {
        request['autoplay'] = autoplay;
      }

      const signIn = await this.signIn();

      if (signIn) {
        secret = signIn.credentials;
        request['credentials'] = signIn.credentials;
        request['credentialsType'] = signIn.credentialsType;
      }

      if (passed()) return;

      this.lastSentContentId = url;
      this.endReported = false;
      this.choices.reset();

      await withinCastWait(Promise.resolve(session.loadMedia(request)), () =>
        new CastError(CastErrorCodes.NO_ANSWER, 'Cast load got no answer'));

      if (passed()) return;

      this.loading = false;
      this.choices.watch();

      if (this.pendingSeek !== null) {
        this.forwardSeek(this.pendingSeek);
      }
    } catch (err) {
      if (passed()) return;

      this.loading = false;

      if (err instanceof CastError) {
        this.fail(err.code, 'cast-load-no-answer', err);
      } else {
        this.fail(CastErrorCodes.REFUSED, `cast-load-failed-${castStatus(err, secret)}`, loadFailure(err, secret));
      }
    }
  }

  /**
   * Calls `RemotePlayerController.playOrPause()` only when the receiver's
   * state differs from `wantPlaying` — avoids redundant toggles that can
   * confuse the Cast SDK state machine.
   *
   * Condition: `remote.isPaused === wantPlaying` means "receiver is paused
   * and we want to play, OR receiver is playing and we want to pause" — i.e.
   * the states differ and a toggle is needed.
   */
  private forwardPlayPause(wantPlaying: boolean): void {
    if (this.direct) {
      if (wantPlaying)
        return this.direct.play();

      return this.direct.pause();
    }

    const remote = this.remotePlayer;
    const ctrl = this.remoteController;

    if (!remote || !ctrl) return;

    if (remote.isPaused === wantPlaying) {
      try {
        ctrl.playOrPause();
      } catch { /* receiver gone — drop. */ }
    }
  }

  /** Stops the receiver. No-ops gracefully if the receiver is gone. */
  private forwardStop(): void {
    if (this.direct) {
      this.disconnect();

      return;
    }

    try {
      this.remoteController?.stop();
    } catch { /* receiver gone — drop. */ }
  }

  /** Seeks the receiver within its media; while an item loads the SDK drops a seek, so it waits. */
  private forwardSeek(time: number): void {
    if (this.direct)
      return this.direct.seek(time);

    const remote = this.remotePlayer;
    const ctrl = this.remoteController;

    if (!remote || !ctrl) return;

    if (this.loading) {
      this.pendingSeek = time;

      return;
    }

    // The player's length, not the receiver's: that one can report only what it buffered so far.
    const end = this.player.duration?.() ?? 0;

    try {
      remote.currentTime = Math.max(0, end > 0
        ? Math.min(time, end)
        : time);

      ctrl.seek();
    } catch { /* receiver gone — drop. */ }
  }

  /**
   * Sends the player's 0-100 level to the receiver as 0-1, clamped. Uses `session.setVolume()`:
   * `RemotePlayerController.setVolumeLevel()` applied late or never on an Android TV box.
   */
  /** The TV's 0-1 volume becomes the player's 0-100 level, so a volume control starts from what the TV plays. */
  private mirrorVolume(volume: number | undefined): void {
    if (typeof volume !== 'number' || !Number.isFinite(volume)) return;

    this.reportedLevel = volume;
    this.applyingFromRemote = true;

    try {
      this.emitPlayer('volume', { level: Math.round(Math.max(0, Math.min(1, volume)) * 100) });
    } finally {
      this.applyingFromRemote = false;
    }
  }

  private mirrorMute(muted: boolean): void {
    this.applyingFromRemote = true;

    try {
      this.emitPlayer('mute', { muted });
    } finally {
      this.applyingFromRemote = false;
    }
  }

  private forwardVolume(level: number): void {
    const session = this.direct ?? this.castContext()?.getCurrentSession?.();

    if (!session?.setVolume) return;

    session.setVolume(Math.max(0, Math.min(1, level / 100))).catch((failure: unknown) => {
      this.fail(CastErrorCodes.REFUSED, `cast-command-failed-${castStatus(failure)}`);
    });
  }

  /** Calls `RemotePlayerController.muteOrUnmute()` only when the receiver's mute state differs from `muted`. */
  private forwardMute(muted: boolean): void {
    const remote = this.remotePlayer;
    const ctrl = this.remoteController;

    if (!remote || !ctrl) return;

    if (remote.isMuted === muted) return;

    try {
      remote.isMuted = muted;
      ctrl.muteOrUnmute();
    } catch { /* receiver gone — drop. */ }
  }

  /**
   * Emits an event directly on the player instance. Used by the cast → player
   * mirror path where the event name is not statically known at compile time.
   * Swallows errors so receiver-race teardown can't crash the plugin.
   */
  private emitPlayer(event: string, payload: unknown): void {
    try {
      // eslint-disable-next-line player/no-raw-player-bus -- deliberate mirror of a dynamically-named PLAYER event from the cast receiver onto the player bus; not a plugin-scoped emit, so this.emit() (which namespaces under plugin:<id>:) is wrong here.
      this.player.emit(event as keyof BaseEventMap, payload as BaseEventMap[keyof BaseEventMap]);
    } catch { /* player teardown raced — drop. */ }
  }
}

/** Plugin alias for {@link CastSenderPlugin}. Pass to `addPlugin(castSenderPlugin)`. */
export const castSenderPlugin = CastSenderPlugin;
