// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * A fake of Google's Cast Web Sender SDK. Like the real one it can answer now,
 * later, out of order, with an error or never, deliver a signal twice, and end
 * a session by itself.
 */

/** `now`: at once. `held`: the test settles it later, in any order, or never. */
export type FakeAnswer = 'now' | 'held' | 'error';

export interface HeldAnswer {
  resolve: () => void;
  reject: (reason: unknown) => void;
}

export interface FakeLoad {
  media: {
    contentId: string;
    contentType: string;
    streamType?: string;
    customData?: unknown;
    metadata?: unknown;
  };
  currentTime?: number;
  autoplay?: boolean;
  credentials?: string;
  credentialsType?: string;
}

interface ContextEvent {
  castState?: string;
  sessionState?: string;
  errorCode?: string;
}

type ContextListener = (event: ContextEvent) => void;
type RemoteListener = (event: { value: unknown }) => void;
type MessageListener = (namespace: string, message: unknown) => void;

export interface FakeRemoteState {
  isConnected: boolean;
  isPaused: boolean;
  isMuted: boolean;
  isMediaLoaded: boolean;
  playerState: string | null;
  currentTime: number;
  duration: number;
  volumeLevel: number;
  mediaInfo: { contentId: string } | null;
}

const EMPTY_REMOTE: FakeRemoteState = {
  isConnected: false,
  isPaused: true,
  isMuted: false,
  isMediaLoaded: false,
  playerState: null,
  currentTime: 0,
  duration: 0,
  volumeLevel: 1,
  mediaInfo: null,
};

export interface FakeTrack {
  trackId: number;
  type: 'AUDIO' | 'TEXT';
  language?: string;
  name?: string;
}

/** The media on the television, as `chrome.cast.media.Media` shows it. */
export class FakeMediaSession {
  readonly mediaSessionId = 7;
  readonly media: { tracks: FakeTrack[] };
  playbackRate = 1;
  /** The television takes no track change. */
  refuses = false;
  /** Every track list the sender asked for. */
  readonly edits: number[][] = [];
  private readonly listeners = new Set<(alive: boolean) => void>();

  constructor(tracks: FakeTrack[], public activeTrackIds: number[] = []) {
    this.media = { tracks };
  }

  editTracksInfo(request: { activeTrackIds: number[] }, done: () => void, failed: (error: unknown) => void): void {
    this.edits.push(request.activeTrackIds);

    if (this.refuses) {
      failed({ code: 'invalid_parameter' });

      return;
    }

    done();
    this.report({ activeTrackIds: request.activeTrackIds });
  }

  addUpdateListener(listener: (alive: boolean) => void): void {
    this.listeners.add(listener);
  }

  removeUpdateListener(listener: (alive: boolean) => void): void {
    this.listeners.delete(listener);
  }

  /** The television says what it plays now. */
  report(state: {
    activeTrackIds?: number[];
    playbackRate?: number;
  }): void {
    Object.assign(this, state);

    for (const listener of [...this.listeners]) {
      listener(true);
    }
  }
}

export class FakeCastSession {
  readonly listeners: Array<{ namespace: string; listener: MessageListener }> = [];
  mediaSession: unknown = null;

  constructor(private readonly sdk: FakeCastSender, readonly deviceName: string) {}

  getCastDevice(): { friendlyName: string } {
    return { friendlyName: this.deviceName };
  }

  getMediaSession(): unknown {
    return this.mediaSession;
  }

  getVolume(): number {
    return this.sdk.remote.volumeLevel;
  }

  setVolume(level: number): Promise<void> {
    this.sdk.volumes.push(level);

    return this.sdk.answer(this.sdk.volumeAnswer, [], this.sdk.volumeError, () => {});
  }

  loadMedia(request: FakeLoad): Promise<void> {
    this.sdk.loads.push(request);

    return this.sdk.answer(this.sdk.loadAnswer, this.sdk.heldLoads, this.sdk.loadError, () => {
      this.sdk.remote.mediaInfo = { contentId: request.media.contentId };
      this.sdk.remote.isMediaLoaded = true;
      this.sdk.remote.isPaused = request.autoplay === false;
      this.sdk.remote.currentTime = request.currentTime ?? 0;
    });
  }

  sendMessage(namespace: string, message: unknown): Promise<void> {
    this.sdk.sent.push({
      namespace,
      message,
    });

    return this.sdk.offline
      ? Promise.reject(new Error('channel_error'))
      : Promise.resolve();
  }

  addMessageListener(namespace: string, listener: MessageListener): void {
    this.listeners.push({
      namespace,
      listener,
    });
  }

  removeMessageListener(namespace: string, listener: MessageListener): void {
    const index = this.listeners.findIndex((entry) => entry.namespace === namespace && entry.listener === listener);

    if (index >= 0) {
      this.listeners.splice(index, 1);
    }
  }

  /** The receiver sends on a namespace; the SDK hands the sender a string. */
  receive(namespace: string, message: unknown): void {
    const raw = typeof message === 'string'
      ? message
      : JSON.stringify(message);

    for (const entry of [...this.listeners]) {
      if (entry.namespace === namespace) {
        entry.listener(namespace, raw);
      }
    }
  }
}

export class FakeCastSender {
  sessionAnswer: FakeAnswer = 'now';
  loadAnswer: FakeAnswer = 'now';
  sessionError: unknown = 'cancel';
  loadError: unknown = 'load_media_failed';
  volumeAnswer: FakeAnswer = 'now';
  volumeError: unknown = 'invalid_parameter';
  /** The sender's network is gone: messages fail. */
  offline = false;

  readonly calls: string[] = [];
  readonly options: Array<Record<string, unknown>> = [];
  readonly launchCredentials: Array<{ credentials: string; credentialsType?: string }> = [];
  readonly loads: FakeLoad[] = [];
  readonly sent: Array<{ namespace: string; message: unknown }> = [];
  readonly volumes: number[] = [];
  readonly heldSessions: HeldAnswer[] = [];
  readonly heldLoads: HeldAnswer[] = [];
  readonly commands: string[] = [];
  endedByApp = 0;
  /** `stopCasting` of each session the app ended. */
  readonly stopped: boolean[] = [];

  remote: FakeRemoteState = { ...EMPTY_REMOTE };
  session: FakeCastSession | null = null;

  private readonly contextListeners: Array<{ event: string; listener: ContextListener }> = [];
  private readonly remoteListeners: Array<{ event: string; listener: RemoteListener }> = [];

  get contextListenerCount(): number {
    return this.contextListeners.length;
  }

  get remoteListenerCount(): number {
    return this.remoteListeners.length;
  }

  answer(mode: FakeAnswer, held: HeldAnswer[], error: unknown, done: () => void): Promise<void> {
    if (mode === 'error')
      return Promise.reject(error);

    if (mode === 'now') {
      done();

      return Promise.resolve();
    }

    return new Promise<void>((resolve, reject) => {
      held.push({
        resolve: () => {
          done();
          resolve();
        },
        reject,
      });
    });
  }

  /** The user picks a device (or the browser's cast menu does): a session starts. */
  startSession(deviceName = 'Test TV'): FakeCastSession {
    this.session = new FakeCastSession(this, deviceName);
    this.remote.isConnected = true;
    this.context('sessionstatechanged', { sessionState: 'SESSION_STARTED' });

    return this.session;
  }

  /** A saved session comes back after a reload, playing what it played. */
  resumeSession(playing: Partial<FakeRemoteState>): FakeCastSession {
    this.session = new FakeCastSession(this, 'Test TV');
    Object.assign(this.remote, { isConnected: true }, playing);

    return this.session;
  }

  /** The session ends without the sender asking; the SDK clears the remote player first. */
  endSession(errorCode?: string): void {
    this.session = null;
    Object.assign(this.remote, EMPTY_REMOTE);
    this.change('isConnectedChanged');

    this.context('sessionstatechanged', errorCode === undefined
      ? { sessionState: 'SESSION_ENDED' }
      : {
          sessionState: 'SESSION_ENDED',
          errorCode,
        });
  }

  /** The receiver changes something; `change` delivers it (call it again for a duplicate). */
  report(event: string, state: Partial<FakeRemoteState> = {}): void {
    Object.assign(this.remote, state);
    this.change(event);
  }

  context(event: string, data: ContextEvent): void {
    for (const entry of [...this.contextListeners]) {
      if (entry.event === event) {
        entry.listener(data);
      }
    }
  }

  private change(event: string): void {
    for (const entry of [...this.remoteListeners]) {
      if (entry.event === event) {
        entry.listener({ value: null });
      }
    }
  }

  private castContext(): Record<string, unknown> {
    return {
      setOptions: (options: Record<string, unknown>) => {
        this.calls.push('setOptions');
        this.options.push(options);
      },
      setLaunchCredentialsData: (data: { credentials: string; credentialsType?: string }) => {
        this.calls.push('setLaunchCredentialsData');
        this.launchCredentials.push(data);
      },
      requestSession: () => {
        this.calls.push('requestSession');

        return this.answer(this.sessionAnswer, this.heldSessions, this.sessionError, () => {
          this.startSession();
        });
      },
      endCurrentSession: (stopCasting?: boolean) => {
        this.stopped.push(stopCasting === true);
        this.endedByApp++;
        this.session = null;
        this.remote.isConnected = false;
      },
      getCurrentSession: () => this.session,
      getCastState: () =>
        this.session
          ? 'CONNECTED'
          : 'NOT_CONNECTED',
      addEventListener: (event: string, listener: ContextListener) => {
        this.contextListeners.push({
          event,
          listener,
        });
      },
      removeEventListener: (event: string, listener: ContextListener) => {
        const index = this.contextListeners.findIndex((entry) => entry.event === event && entry.listener === listener);

        if (index >= 0) {
          this.contextListeners.splice(index, 1);
        }
      },
    };
  }

  private framework(): Record<string, unknown> {
    const context = this.castContext();
    const remote = (): FakeRemoteState => this.remote;
    const controller = (): Record<string, unknown> => this.controller();

    return {
      CastContext: { getInstance: () => context },
      CastContextEventType: {
        CAST_STATE_CHANGED: 'caststatechanged',
        SESSION_STATE_CHANGED: 'sessionstatechanged',
      },
      CastState: {
        NO_DEVICES_AVAILABLE: 'NO_DEVICES_AVAILABLE',
        CONNECTED: 'CONNECTED',
      },
      SessionState: {
        SESSION_STARTED: 'SESSION_STARTED',
        SESSION_RESUMED: 'SESSION_RESUMED',
        SESSION_ENDED: 'SESSION_ENDED',
      },
      RemotePlayer: function RemotePlayer(): FakeRemoteState {
        return remote();
      },
      RemotePlayerController: function RemotePlayerController(): Record<string, unknown> {
        return controller();
      },
      RemotePlayerEventType: {
        IS_CONNECTED_CHANGED: 'isConnectedChanged',
        IS_PAUSED_CHANGED: 'isPausedChanged',
        CURRENT_TIME_CHANGED: 'currentTimeChanged',
        IS_MEDIA_LOADED_CHANGED: 'isMediaLoadedChanged',
        MEDIA_INFO_CHANGED: 'mediaInfoChanged',
        VOLUME_LEVEL_CHANGED: 'volumeLevelChanged',
        IS_MUTED_CHANGED: 'isMutedChanged',
        PLAYER_STATE_CHANGED: 'playerStateChanged',
      },
    };
  }

  private controller(): Record<string, unknown> {
    return {
      addEventListener: (event: string, listener: RemoteListener) => {
        this.remoteListeners.push({
          event,
          listener,
        });
      },
      removeEventListener: (event: string, listener: RemoteListener) => {
        const index = this.remoteListeners.findIndex((entry) => entry.event === event && entry.listener === listener);

        if (index >= 0) {
          this.remoteListeners.splice(index, 1);
        }
      },
      playOrPause: () => {
        this.commands.push('playOrPause');
        this.remote.isPaused = !this.remote.isPaused;
      },
      stop: () => { this.commands.push('stop'); },
      seek: () => { this.commands.push(`seek ${this.remote.currentTime}`); },
      setVolumeLevel: () => {},
      muteOrUnmute: () => { this.commands.push('muteOrUnmute'); },
    };
  }

  private chromeCast(): Record<string, unknown> {
    return {
      AutoJoinPolicy: {
        ORIGIN_SCOPED: 'origin_scoped',
        TAB_AND_ORIGIN_SCOPED: 'tab_and_origin_scoped',
        PAGE_SCOPED: 'page_scoped',
      },
      CredentialsData: class {
        constructor(readonly credentials: string, readonly credentialsType?: string) {}
      },
      media: {
        StreamType: {
          BUFFERED: 'BUFFERED',
          LIVE: 'LIVE',
        },
        MediaInfo: class {
          constructor(readonly contentId: string, readonly contentType: string) {}
        },
        LoadRequest: class {
          constructor(readonly media: unknown) {}
        },
        EditTracksInfoRequest: class {
          constructor(readonly activeTrackIds: number[]) {}
        },
        GenericMediaMetadata: class {},
      },
    };
  }

  /** Put the fake on `globalThis` as the SDK script does. */
  install(): void {
    Reflect.set(globalThis, 'cast', { framework: this.framework() });
    Reflect.set(globalThis, 'chrome', { cast: this.chromeCast() });
  }

  uninstall(): void {
    Reflect.deleteProperty(globalThis, 'cast');
    Reflect.deleteProperty(globalThis, 'chrome');
  }
}
