// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * During a cast the receiver is the only output: the local backend is paused,
 * transport goes to the receiver, and the player clock follows the receiver.
 */

import type { MusicPlaylistItem } from '../../types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NMMusicPlayer } from '../../index';
import { CastSenderPlugin } from '../../plugins/cast-sender';

type Listener = (data?: unknown) => void;

function makeLocalBackend() {
  const element = document.createElement('audio');
  const listeners = new Map<string, Set<Listener>>();
  const backend = {
    kind: 'audio-element',
    time: 0,
    playing: false,
    fire(event: string) {
      for (const fn of [...listeners.get(event) ?? []]) {
        fn();
      }
    },
    load: vi.fn(() => Promise.resolve()),
    unload: vi.fn(),
    dispose: vi.fn(),
    play: vi.fn(() => {
      backend.playing = true;
      backend.fire('play');

      return Promise.resolve();
    }),
    pause: vi.fn(() => {
      backend.playing = false;
      backend.fire('pause');
    }),
    stop: vi.fn(),
    currentTime: vi.fn((seconds?: number) => {
      if (seconds === undefined)
        return backend.time;

      backend.time = seconds;

      return undefined;
    }),
    duration: vi.fn(() => 180),
    buffered: vi.fn(() => 0),
    bufferedRanges: vi.fn(() => ({ length: 0 } as unknown as TimeRanges)),
    seekable: vi.fn(() => ({ length: 0 } as unknown as TimeRanges)),
    playbackRate: vi.fn(() => 1),
    volume: vi.fn(() => 0.8),
    mute: vi.fn(),
    unmute: vi.fn(),
    state: vi.fn(() =>
      backend.playing
        ? 'playing'
        : 'paused'),
    outputNode: vi.fn(() => ({} as AudioNode)),
    analyserSource: vi.fn(() => ({} as AudioNode)),
    mediaElement: vi.fn(() => element),
    captureStream: vi.fn(() => ({} as MediaStream)),
    setSinkId: vi.fn(() => Promise.resolve()),
    getSinkId: vi.fn(() => ''),
    mediaKeys: vi.fn(() => undefined),
    setMediaKeys: vi.fn(() => Promise.resolve()),
    outputProtectionState: vi.fn(() => 'unsupported' as const),
    pauseLoader: vi.fn(),
    resumeLoader: vi.fn(),
    loaderState: vi.fn(() => 'running' as const),
    on: vi.fn((event: string, fn: Listener) => {
      const set = listeners.get(event) ?? new Set<Listener>();

      set.add(fn);
      listeners.set(event, set);
    }),
    off: vi.fn((event: string, fn: Listener) => {
      listeners.get(event)?.delete(fn);
    }),
    supportsCrossfade: vi.fn(() => false),
    loadSecondary: vi.fn(() => Promise.resolve()),
    disposeSecondary: vi.fn(),
    primeSecondary: vi.fn(() => Promise.resolve()),
    crossfade: vi.fn(() => Promise.resolve()),
    secondaryGain: vi.fn(() => 0),
  };

  return backend;
}

interface FakeCast {
  remote: {
    isConnected: boolean;
    isPaused: boolean;
    isMediaLoaded: boolean;
    currentTime: number;
    duration: number;
    volumeLevel: number;
    isMuted: boolean;
    playerState: string | null;
    mediaInfo: { contentId: string } | null;
  };
  controller: {
    playOrPause: ReturnType<typeof vi.fn>;
    seek: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
  };
  loadMedia: ReturnType<typeof vi.fn>;
  endCurrentSession: ReturnType<typeof vi.fn>;
  remoteEvent: (event: string) => void;
  contextEvent: (event: string, data: Record<string, unknown>) => void;
}

function installFakeCast(): FakeCast {
  const remoteHandlers = new Map<string, Set<Listener>>();
  const contextHandlers = new Map<string, Set<Listener>>();
  const remote: FakeCast['remote'] = {
    isConnected: true,
    isPaused: true,
    isMediaLoaded: false,
    currentTime: 0,
    duration: 0,
    volumeLevel: 1,
    isMuted: false,
    playerState: null,
    mediaInfo: null,
  };
  const controller = {
    addEventListener: (event: string, fn: Listener) => {
      const set = remoteHandlers.get(event) ?? new Set<Listener>();

      set.add(fn);
      remoteHandlers.set(event, set);
    },
    removeEventListener: (event: string, fn: Listener) => {
      remoteHandlers.get(event)?.delete(fn);
    },
    playOrPause: vi.fn(),
    seek: vi.fn(),
    stop: vi.fn(),
    setVolumeLevel: vi.fn(),
    muteOrUnmute: vi.fn(),
  };
  const loadMedia = vi.fn((request: {
    currentTime?: number;
    autoplay?: boolean;
    mediaInfo: { contentId: string };
  }) => {
    remote.mediaInfo = { contentId: request.mediaInfo.contentId };
    remote.isMediaLoaded = true;
    remote.duration = 180;
    remote.currentTime = request.currentTime ?? 0;
    remote.isPaused = request.autoplay === false;

    return Promise.resolve(undefined);
  });
  const session = {
    loadMedia,
    getCastDevice: () => ({ friendlyName: 'Test TV' }),
    getMediaSession: () => null,
  };
  const endCurrentSession = vi.fn();
  const context = {
    setOptions: vi.fn(),
    requestSession: vi.fn(() => Promise.resolve(undefined)),
    getCurrentSession: () => session,
    getCastState: () => 'NOT_CONNECTED',
    endCurrentSession,
    addEventListener: (event: string, fn: Listener) => {
      const set = contextHandlers.get(event) ?? new Set<Listener>();

      set.add(fn);
      contextHandlers.set(event, set);
    },
    removeEventListener: (event: string, fn: Listener) => {
      contextHandlers.get(event)?.delete(fn);
    },
  };
  const events = [
    'IS_CONNECTED_CHANGED',
    'IS_PAUSED_CHANGED',
    'CURRENT_TIME_CHANGED',
    'IS_MEDIA_LOADED_CHANGED',
    'MEDIA_INFO_CHANGED',
    'VOLUME_LEVEL_CHANGED',
    'IS_MUTED_CHANGED',
    'PLAYER_STATE_CHANGED',
  ];

  (globalThis as unknown as Record<string, unknown>)['cast'] = {
    framework: {
      CastContext: { getInstance: () => context },
      /* eslint-disable object-shorthand */
      RemotePlayer: function () { return remote; },
      RemotePlayerController: function () { return controller; },
      /* eslint-enable object-shorthand */
      RemotePlayerEventType: Object.fromEntries(events.map((name) => [name, name])),
      CastContextEventType: { CAST_STATE_CHANGED: 'caststatechanged', SESSION_STATE_CHANGED: 'sessionstatechanged' },
      CastState: {
        NO_DEVICES_AVAILABLE: 'NO_DEVICES_AVAILABLE',
        NOT_CONNECTED: 'NOT_CONNECTED',
        CONNECTING: 'CONNECTING',
        CONNECTED: 'CONNECTED',
      },
      SessionState: {
        SESSION_STARTED: 'SESSION_STARTED',
        SESSION_RESUMED: 'SESSION_RESUMED',
        SESSION_ENDED: 'SESSION_ENDED',
      },
    },
  };

  (globalThis as unknown as Record<string, unknown>)['chrome'] = {
    cast: {
      AutoJoinPolicy: { ORIGIN_SCOPED: 'origin_scoped' },
      media: {
        DEFAULT_MEDIA_RECEIVER_APP_ID: 'CC1AD845',
        /* eslint-disable object-shorthand */
        MediaInfo: function (contentId: string, contentType: string) { return { contentId, contentType }; },
        LoadRequest: function (mediaInfo: unknown) { return { mediaInfo }; },
        GenericMediaMetadata: function () { return {}; },
        MusicTrackMediaMetadata: function () { return {}; },
        /* eslint-enable object-shorthand */
        StreamType: { BUFFERED: 'BUFFERED', LIVE: 'LIVE' },
      },
    },
  };

  return {
    remote,
    controller,
    loadMedia,
    endCurrentSession,
    remoteEvent(event: string) {
      for (const fn of [...remoteHandlers.get(event) ?? []]) {
        fn({ value: null });
      }
    },
    contextEvent(event: string, data: Record<string, unknown>) {
      for (const fn of [...contextHandlers.get(event) ?? []]) {
        fn(data);
      }
    },
  };
}

function tick(): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, 0));
}

const item: MusicPlaylistItem = {
  id: 'mix',
  name: 'The mix',
  url: 'https://media.example.test/mix.mp3',
};

let counter = 0;

async function castingPlayer(): Promise<{
  player: NMMusicPlayer;
  local: ReturnType<typeof makeLocalBackend>;
  cast: FakeCast;
  plugin: CastSenderPlugin;
}> {
  counter += 1;
  const id = `cast-remote-${counter}`;
  const div = document.createElement('div');

  div.id = id;
  document.body.appendChild(div);

  const local = makeLocalBackend();
  const cast = installFakeCast();
  const player = new NMMusicPlayer(id);

  player.setup({ backendFactory: () => local } as never);
  player.addPlugin(CastSenderPlugin);
  await player.ready();
  player.queue([item]);
  await player.load(item);
  await player.play();
  local.time = 30;
  local.fire('timeupdate');

  const plugin = player.getPlugin(CastSenderPlugin);

  if (!plugin)
    throw new Error('cast-sender not registered');

  await plugin.connect();
  await tick();

  return {
    player,
    local,
    cast,
    plugin,
  };
}

describe('music cast sender: the receiver is the only output', () => {
  beforeEach(() => {
    (NMMusicPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
  });

  afterEach(() => {
    (NMMusicPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    (globalThis as unknown as Record<string, unknown>)['cast'] = undefined;
    (globalThis as unknown as Record<string, unknown>)['chrome'] = undefined;
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('pauses the local media and loads the receiver at the local position, playing', async () => {
    const { local, cast, player } = await castingPlayer();

    expect(local.pause).toHaveBeenCalled();
    expect(local.playing).toBe(false);
    expect(cast.loadMedia).toHaveBeenCalledTimes(1);
    expect(cast.loadMedia.mock.calls[0]![0]).toMatchObject({ currentTime: 30, autoplay: true });
    expect(player.playState()).toBe('playing');
  });

  it('sends pause, play and seek to the receiver only', async () => {
    const { local, cast, player } = await castingPlayer();

    local.play.mockClear();
    local.currentTime.mockClear();
    cast.remote.isPaused = false;

    await player.pause();
    expect(cast.controller.playOrPause).toHaveBeenCalledTimes(1);

    cast.remote.isPaused = true;
    await player.play();
    expect(cast.controller.playOrPause).toHaveBeenCalledTimes(2);
    expect(local.play).not.toHaveBeenCalled();

    await player.time(100);
    expect(cast.remote.currentTime).toBe(100);
    expect(cast.controller.seek).toHaveBeenCalledTimes(1);
    expect(local.currentTime).not.toHaveBeenCalledWith(100);
  });

  it('follows the receiver clock and play state; duration stays the whole file', async () => {
    const { local, cast, player } = await castingPlayer();
    const times: Array<{ time: number; duration: number }> = [];

    player.on('time', (state) => { times.push(state as { time: number; duration: number }); });

    cast.remote.currentTime = 42;
    cast.remoteEvent('CURRENT_TIME_CHANGED');

    expect(player.timeData().time).toBe(42);
    expect(times.at(-1)).toMatchObject({ time: 42, duration: 180 });

    local.time = 5;
    local.fire('timeupdate');
    expect(player.timeData().time).toBe(42);

    cast.remote.isPaused = true;
    cast.remoteEvent('IS_PAUSED_CHANGED');
    expect(player.playState()).toBe('paused');
  });

  it('resumes locally at the receiver position with its play state when the cast stops', async () => {
    const { local, cast, player } = await castingPlayer();

    cast.remote.currentTime = 77;
    cast.remote.isPaused = false;
    cast.remoteEvent('CURRENT_TIME_CHANGED');
    local.play.mockClear();

    cast.contextEvent('sessionstatechanged', { sessionState: 'SESSION_ENDED' });
    await tick();

    expect(local.time).toBe(77);
    expect(local.play).toHaveBeenCalledTimes(1);
    expect(player.playState()).toBe('playing');

    await player.pause();
    expect(local.playing).toBe(false);
  });
});
