// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Regression matrix for the core lifecycle: one test per matrix cell, named by
 * the cell id. Every cell runs through the real mixins (`load`, `play`, `next`,
 * `audioTrack`, the tab-leader plugin on a real player), never a pure function
 * alone. The matrix with the states, events and invariants is kept beside the
 * report: C:/Projects/.work/build/regression-matrix/player-web-core-lifecycle/matrix.md
 *
 * Areas:
 *  AUDIO  a new item clears the last item's audio pick          (42612f74)
 *  FAIL   itemFailed fires when URL resolution throws           (4d6670e1)
 *  PAUSE  pause is emitted when the backend refuses a play      (ad7400fa)
 *  CHAP   a chapters file that never answers does not hold load (101b9778)
 *  APPLY  audioTrack fires after the backend applies the switch (629152fe)
 *  SIDE   sidecar tracks keep the baseUrl path                  (5c818eeb)
 *  TAB    a play never moves the tab lock wrongly               (2c872411, 6d52e89d, e4f6c2f4)
 */

import type { TabLeaderOptions } from '../plugins/tab-leader';
import type { BaseEventMap, BasePlaylistItem } from '../types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LifecycleRegistry } from '../adapters/lifecycle-registry/default';
import {
  composeMixins,
  playerCoreMethods,
} from '../index';
import { TabLeaderPlugin } from '../plugins/tab-leader';
import { MockPlayerBase } from './helpers/mock-player-base';

class MockPlayer extends MockPlayerBase {
  declare setup: (config: Record<string, unknown>) => this;
  declare ready: () => Promise<void>;
  declare dispose: () => void;
  declare phase: () => string;
  declare load: (item: BasePlaylistItem, opts?: Record<string, unknown>) => Promise<void>;
  declare play: (opts?: Record<string, unknown>) => Promise<void>;
  declare pause: (opts?: Record<string, unknown>) => Promise<void>;
  declare next: (opts?: Record<string, unknown>) => Promise<void>;
  declare playState: () => string;
  declare queue: { (): ReadonlyArray<BasePlaylistItem>; (items: BasePlaylistItem[]): void };
  declare item: { (): unknown; (target: unknown, opts?: unknown): void };
  declare baseUrl: { (): string | undefined; (url: string): void };
  declare audioTrack: { (): { index: number } | null; (idx: number): Promise<void> };
  declare resolveUrl: (url: string, category?: string) => Promise<{ href: string }>;
  declare resolveItemTrackUrls: (item: Record<string, unknown>) => Promise<{ tracks: Array<{ file: string }>; chapters?: Array<{ title: string }> }>;
}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

interface TestBackend {
  load: (url: string, hints?: unknown) => Promise<void>;
  play?: () => Promise<void>;
  pause?: () => void;
  stop?: () => void;
  currentTime?: (seconds: number) => void;
  audioTracks?: () => unknown[];
  setAudioTrack?: (idx: number) => void;
  reportsAudioTrackApplied?: true;
}

const ITEM_A: BasePlaylistItem = {
  id: 'item-a',
  title: 'A',
  url: 'https://media.example/a.m3u8',
} as BasePlaylistItem;

const ITEM_B: BasePlaylistItem = {
  id: 'item-b',
  title: 'B',
  url: 'https://media.example/b.m3u8',
} as BasePlaylistItem;

const AUDIO_TRACKS = [
  {
    id: 'a0',
    language: 'eng',
    label: 'English',
  },
  {
    id: 'a1',
    language: 'jpn',
    label: 'Japanese',
  },
];

let divCounter = 0;

function makePlayer(config: Record<string, unknown> = {}): MockPlayer {
  const div = document.createElement('div');

  divCounter += 1;
  div.id = `lcm-${divCounter}`;
  document.body.appendChild(div);

  return new MockPlayer(div.id).setup(config);
}

function wire(player: MockPlayer, overrides: Partial<TestBackend> = {}): TestBackend {
  const backend: TestBackend = {
    load: async (): Promise<void> => {},
    play: async (): Promise<void> => {},
    pause: (): void => {},
    stop: (): void => {},
    currentTime: (): void => {},
    ...overrides,
  };

  (player as unknown as { backend: () => TestBackend }).backend = (): TestBackend => backend;

  return backend;
}

/** Records every event the test names, in order, as `name` or `name:{json}`. */
function record(player: MockPlayer, names: string[]): string[] {
  const log: string[] = [];

  for (const name of names) {
    player.on(name as keyof BaseEventMap, ((data?: unknown) => {
      log.push(data === undefined
        ? name
        : `${name}:${JSON.stringify(data)}`);
    }) as never);
  }

  return log;
}

function eventsOf(player: MockPlayer, name: string): unknown[] {
  const seen: unknown[] = [];

  player.on(name as keyof BaseEventMap, ((data: unknown) => {
    seen.push(data);
  }) as never);

  return seen;
}

function setResolveUrl(player: MockPlayer, fn: (url: string) => Promise<unknown>): void {
  (player as unknown as { resolveUrl: typeof fn }).resolveUrl = fn;
}

/** The audio-track state token; the player has no public getter for it. */
function audioState(player: MockPlayer): string {
  return (player as unknown as { _audioTrackState: string })._audioTrackState;
}

function tick(ms = 0): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

beforeEach(() => {
  MockPlayer._resetRegistry();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  MockPlayer._resetRegistry();
  document.body.innerHTML = '';
});

// ─────────────────────────────────────────────────────────────────────────────
// AUDIO — load() clears the last item's audio pick (42612f74)
// Invariant: after load() mounts an item, audioTrack() names that item's default
// (track 0 here; the pick is 1) and the state is DEFAULT, however the load was
// reached. A load that never started the item keeps the playing item's pick.
// ─────────────────────────────────────────────────────────────────────────────

describe('AUDIO: load() and the last item\'s audio pick', () => {
  async function playerWithPick(): Promise<MockPlayer> {
    const player = makePlayer();

    await player.ready();
    wire(player, { audioTracks: () => AUDIO_TRACKS });
    await player.load(ITEM_A);
    await player.audioTrack(1);
    expect(player.audioTrack()?.index).toBe(1);
    expect(audioState(player)).toBe('manual');

    return player;
  }

  it('AUDIO-1 a direct load() leaves no pick and state default at mediaReady', async () => {
    const player = await playerWithPick();
    let atReady: number | undefined;

    player.on('mediaReady' as keyof BaseEventMap, (() => {
      atReady = player.audioTrack()?.index;
    }) as never);

    await player.load(ITEM_B);

    expect(atReady).toBe(0);
    expect(audioState(player)).toBe('default');
  });

  it('AUDIO-2 the pick is already cleared when the backend starts loading the new file', async () => {
    const player = await playerWithPick();
    let atBackendLoad: number | undefined;

    wire(player, {
      audioTracks: () => AUDIO_TRACKS,
      load: async (): Promise<void> => {
        atBackendLoad = player.audioTrack()?.index;
      },
    });

    await player.load(ITEM_B);

    expect(atBackendLoad).toBe(0);
  });

  it('AUDIO-3 next() clears the pick', async () => {
    const player = makePlayer();

    await player.ready();
    wire(player, { audioTracks: () => AUDIO_TRACKS });
    player.queue([ITEM_A, ITEM_B]);
    await player.load(ITEM_A);
    await player.audioTrack(1);

    await player.next();

    expect(player.audioTrack()?.index).toBe(0);
    expect(audioState(player)).toBe('default');
  });

  it('AUDIO-4 item(target) clears the pick', async () => {
    const player = makePlayer();

    await player.ready();
    wire(player, { audioTracks: () => AUDIO_TRACKS });
    player.queue([ITEM_A, ITEM_B]);
    await player.load(ITEM_A);
    await player.audioTrack(1);

    const ready = new Promise<void>((resolve) => player.on('mediaReady' as keyof BaseEventMap, (() => resolve()) as never));

    player.item(ITEM_B);
    await ready;

    expect(player.audioTrack()?.index).toBe(0);
    expect(audioState(player)).toBe('default');
  });

  it('AUDIO-5 the clearing announces audioTrackState default exactly once', async () => {
    const player = await playerWithPick();
    const states = eventsOf(player, 'audioTrackState');

    await player.load(ITEM_B);

    expect(states).toEqual([{ state: 'default' }]);
  });

  it('AUDIO-6 a load with no pick announces no audioTrackState', async () => {
    const player = makePlayer();

    await player.ready();
    wire(player, { audioTracks: () => AUDIO_TRACKS });
    await player.load(ITEM_A);
    const states = eventsOf(player, 'audioTrackState');

    await player.load(ITEM_B);

    expect(states).toEqual([]);
    expect(player.audioTrack()?.index).toBe(0);
  });

  it('AUDIO-7 a load whose URL resolution throws keeps the pick of the item that still plays', async () => {
    const player = await playerWithPick();

    setResolveUrl(player, async () => { throw new Error('resolve failed'); });

    await expect(player.load(ITEM_B)).rejects.toThrow('resolve failed');

    expect(player.audioTrack()?.index).toBe(1);
    expect(audioState(player)).toBe('manual');
  });

  it('AUDIO-8 a load a beforeLoad listener prevents keeps the pick', async () => {
    const player = await playerWithPick();

    player.on('beforeLoad' as keyof BaseEventMap, ((event: { preventDefault: () => void }) => {
      event.preventDefault();
    }) as never);

    await player.load(ITEM_B);

    expect(player.audioTrack()?.index).toBe(1);
  });

  it('AUDIO-9 a load whose backend fails leaves no stale pick', async () => {
    const player = await playerWithPick();

    wire(player, {
      audioTracks: () => AUDIO_TRACKS,
      load: async (): Promise<void> => { throw new Error('backend failed'); },
    });

    await expect(player.load(ITEM_B)).rejects.toThrow('backend failed');

    expect(player.audioTrack()?.index).toBe(0);
  });

  it('AUDIO-10 two loads in a row leave no pick, and a pick made after the second load is kept', async () => {
    const player = await playerWithPick();

    await player.load(ITEM_B);
    await player.load(ITEM_A);
    expect(player.audioTrack()?.index).toBe(0);

    await player.audioTrack(0);

    expect(player.audioTrack()?.index).toBe(0);
  });

  it('AUDIO-11 a superseded older load does not bring the pick back or clear a newer pick', async () => {
    const player = await playerWithPick();
    let releaseOld: () => void = () => {};
    let call = 0;

    wire(player, {
      audioTracks: () => AUDIO_TRACKS,
      load: (): Promise<void> => {
        call += 1;

        if (call === 1) {
          return new Promise<void>((resolve) => { releaseOld = resolve; });
        }

        return Promise.resolve();
      },
    });

    const older = player.load(ITEM_B);

    await tick();
    await player.load(ITEM_A);
    await player.audioTrack(0);
    releaseOld();
    await older;

    expect(player.audioTrack()?.index).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// FAIL — itemFailed fires when URL resolution throws (4d6670e1)
// Invariant: exactly one itemFailed per failed start, carrying the item and the
// error, whichever caller started the load; none for a replaced or prevented
// load; the player state is the one it had before the load.
// ─────────────────────────────────────────────────────────────────────────────

describe('FAIL: itemFailed when URL resolution throws', () => {
  interface Failure { item: { id: string }; error: unknown }

  async function readyPlayer(): Promise<{
    player: MockPlayer;
    failed: Failure[];
    backend: TestBackend;
  }> {
    const player = makePlayer();

    await player.ready();
    const backend = wire(player, { load: vi.fn(async () => {}) });
    const failed = eventsOf(player, 'itemFailed') as Failure[];

    return {
      player,
      failed,
      backend,
    };
  }

  it('FAIL-1 resolveUrl throws in load(): one itemFailed, same error rejected', async () => {
    const { player, failed } = await readyPlayer();
    const error = new Error('resolveUrl broke');

    setResolveUrl(player, async () => { throw error; });

    await expect(player.load(ITEM_A)).rejects.toBe(error);

    expect(failed).toHaveLength(1);
    expect(failed[0]!.item.id).toBe('item-a');
    expect((failed[0]!.error as { cause?: unknown }).cause ?? failed[0]!.error).toBe(error);
  });

  it('FAIL-2 resolveItemTrackUrls throws in load(): one itemFailed', async () => {
    const { player, failed } = await readyPlayer();
    const error = new Error('tracks broke');

    (player as unknown as { resolveItemTrackUrls: () => Promise<never> }).resolveItemTrackUrls = async () => { throw error; };

    await expect(player.load(ITEM_A)).rejects.toBe(error);

    expect(failed).toHaveLength(1);
  });

  it('FAIL-3 the auth transformUrl throws: one itemFailed, backend never reached', async () => {
    const { player, failed } = await readyPlayer();
    const backend = wire(player, { load: vi.fn(async () => {}) });

    (player as unknown as { _authConfig: unknown })._authConfig = {
      transformUrl: async () => { throw new Error('token service down'); },
    };

    await expect(player.load(ITEM_A)).rejects.toThrow();

    expect(failed).toHaveLength(1);
    expect(backend.load).not.toHaveBeenCalled();
  });

  it('FAIL-4 next() with a throwing resolveUrl fires itemFailed once, not twice', async () => {
    const { player, failed } = await readyPlayer();

    player.queue([ITEM_A, ITEM_B]);
    await player.load(ITEM_A);
    setResolveUrl(player, async () => { throw new Error('resolveUrl broke'); });

    await expect(player.next()).rejects.toThrow('resolveUrl broke');

    expect(failed).toHaveLength(1);
    expect(failed[0]!.item.id).toBe('item-b');
  });

  it('FAIL-5 item(target) with a throwing resolveUrl fires itemFailed where no caller sees the rejection', async () => {
    const { player, failed } = await readyPlayer();

    player.queue([ITEM_A, ITEM_B]);
    await player.load(ITEM_A);
    setResolveUrl(player, async () => { throw new Error('resolveUrl broke'); });

    player.item(ITEM_B);
    await tick(10);

    expect(failed).toHaveLength(1);
    expect(failed[0]!.item.id).toBe('item-b');
  });

  it('FAIL-6 an older load whose URL resolution throws after a newer load started stays silent', async () => {
    const { player, failed } = await readyPlayer();
    let rejectOld: (error: Error) => void = () => {};
    let call = 0;

    setResolveUrl(player, (url: string) => {
      call += 1;

      if (call === 1) {
        return new Promise((_resolve, reject) => { rejectOld = reject; });
      }

      return Promise.resolve({ href: url });
    });

    const older = player.load(ITEM_A);

    await tick();
    await player.load(ITEM_B);
    rejectOld(new Error('late failure'));
    await expect(older).rejects.toThrow('late failure');

    expect(failed).toEqual([]);
  });

  it('FAIL-7 a load a beforeLoad listener prevents fires no itemFailed', async () => {
    const { player, failed } = await readyPlayer();

    player.on('beforeLoad' as keyof BaseEventMap, ((event: { preventDefault: () => void }) => {
      event.preventDefault();
    }) as never);

    setResolveUrl(player, async () => { throw new Error('never reached'); });

    await player.load(ITEM_A);

    expect(failed).toEqual([]);
  });

  it('FAIL-8 after the throw the player is where it was: phase and play state unchanged', async () => {
    const { player, failed } = await readyPlayer();
    const phaseBefore = player.phase();
    const stateBefore = player.playState();

    setResolveUrl(player, async () => { throw new Error('resolveUrl broke'); });

    await expect(player.load(ITEM_A)).rejects.toThrow();

    expect(player.phase()).toBe(phaseBefore);
    expect(player.playState()).toBe(stateBefore);
    expect(failed).toHaveLength(1);
  });

  it('FAIL-9 the next load after a URL throw succeeds and fires mediaReady, no second itemFailed', async () => {
    const { player, failed } = await readyPlayer();
    const real = player.resolveUrl.bind(player);
    let broken = true;

    setResolveUrl(player, async (url: string) => {
      if (broken)
        throw new Error('resolveUrl broke');

      return real(url);
    });

    await expect(player.load(ITEM_A)).rejects.toThrow();
    broken = false;
    const log = record(player, ['mediaReady']);

    await player.load(ITEM_A);

    expect(log).toEqual(['mediaReady']);
    expect(failed).toHaveLength(1);
  });

  it('FAIL-11 item(index) past the end of the queue fires no itemFailed, keeps the cursor and never loads another item', async () => {
    const { player, failed, backend } = await readyPlayer();

    player.queue([ITEM_A, ITEM_B]);
    await player.load(ITEM_A);
    (backend.load as ReturnType<typeof vi.fn>).mockClear();

    player.item(99);
    await tick(10);

    expect(failed).toEqual([]);
    // The out-of-range pick leaves the cursor where it was; item() then reloads that item.
    expect((backend.load as ReturnType<typeof vi.fn>).mock.calls.map((call) => call[0])).not.toContain(ITEM_B.url);
    expect((player.item() as { id: string } | undefined)?.id).toBe('item-a');
  });

  it('FAIL-12 next() at the end of the playlist loads nothing and fires no itemFailed', async () => {
    const { player, failed, backend } = await readyPlayer();

    player.queue([ITEM_A]);
    await player.load(ITEM_A);
    (backend.load as ReturnType<typeof vi.fn>).mockClear();

    await player.next();
    await tick(10);

    expect(failed).toEqual([]);
    expect(backend.load).not.toHaveBeenCalled();
  });

  it('FAIL-10 a missing url fires itemFailed once (neighbor cell, same try path)', async () => {
    const { player, failed } = await readyPlayer();

    await expect(player.load({ id: 'no-url', title: 'x' } as BasePlaylistItem)).rejects.toThrow();

    expect(failed).toHaveLength(1);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// PAUSE — pause is emitted when the backend refuses a play (ad7400fa)
// Invariant: a play that announced itself and was then refused is followed by
// exactly one pause; the state is paused and the phase is back; a silent or
// prevented play, an accepted play and a play someone paused meanwhile add none.
// ─────────────────────────────────────────────────────────────────────────────

describe('PAUSE: a refused play emits pause', () => {
  const refuse = (): Promise<void> => Promise.reject(new Error('NotAllowedError'));

  async function readyPlayer(play: () => Promise<void>): Promise<MockPlayer> {
    const player = makePlayer();

    await player.ready();
    wire(player, { play });

    return player;
  }

  it('PAUSE-1 refusal gives play, pause, playPrevented in that order', async () => {
    const player = await readyPlayer(refuse);
    const log = record(player, ['play', 'pause', 'playPrevented']);

    await expect(player.play()).rejects.toThrow('NotAllowedError');

    expect(log.map((entry) => entry.split(':')[0])).toEqual(['play', 'pause', 'playPrevented']);
  });

  it('PAUSE-2 the pause carries the source of the play', async () => {
    const player = await readyPlayer(refuse);
    const paused = eventsOf(player, 'pause') as Array<{ source?: string }>;

    await expect(player.play({ source: 'remote' })).rejects.toThrow();

    expect(paused).toHaveLength(1);
    expect(paused[0]?.source).toBe('remote');
  });

  it('PAUSE-3 a silent play that is refused emits no play and no pause', async () => {
    const player = await readyPlayer(refuse);
    const log = record(player, ['play', 'pause']);

    await expect(player.play({ silent: true })).rejects.toThrow();

    expect(log).toEqual([]);
  });

  it('PAUSE-4 play state is paused and the phase is back to ready after a refusal', async () => {
    const player = await readyPlayer(refuse);
    const phaseBefore = player.phase();

    await expect(player.play()).rejects.toThrow();

    expect(player.playState()).toBe('paused');
    expect(player.phase()).toBe(phaseBefore);
  });

  it('PAUSE-5 an accepted play emits no pause', async () => {
    const player = await readyPlayer(async () => {});
    const log = record(player, ['play', 'pause']);

    await player.play();

    expect(log.map((entry) => entry.split(':')[0])).toEqual(['play']);
    expect(player.playState()).toBe('playing');
  });

  it('PAUSE-6 a play a beforePlay listener prevents emits neither play nor pause', async () => {
    const player = await readyPlayer(refuse);

    player.on('beforePlay' as keyof BaseEventMap, ((event: { preventDefault: () => void }) => {
      event.preventDefault();
    }) as never);

    const log = record(player, ['play', 'pause', 'playPrevented']);

    await player.play();

    expect(log.map((entry) => entry.split(':')[0])).toEqual(['playPrevented']);
  });

  it('PAUSE-7 a pause() that lands while the refusal is pending is the only pause', async () => {
    let refusePlay: (error: Error) => void = () => {};
    const player = await readyPlayer(() => new Promise<void>((_resolve, reject) => { refusePlay = reject; }));
    const log = record(player, ['play', 'pause']);
    const playing = player.play();

    await tick();
    await player.pause();
    refusePlay(new Error('NotAllowedError'));
    await expect(playing).rejects.toThrow();

    expect(log.map((entry) => entry.split(':')[0])).toEqual(['play', 'pause']);
  });

  it('PAUSE-8 a refused autoplay after next() emits pause and leaks no unhandled rejection', async () => {
    const player = makePlayer();

    await player.ready();
    wire(player, { play: refuse });
    player.queue([ITEM_A, ITEM_B]);
    await player.load(ITEM_A);
    const log = record(player, ['play', 'pause']);
    const unhandled = vi.fn();

    process.on('unhandledRejection', unhandled);

    try {
      await player.next();
      await tick(10);
    } finally {
      process.off('unhandledRejection', unhandled);
    }

    expect(log.map((entry) => entry.split(':')[0])).toEqual(['play', 'pause']);
    expect(unhandled).not.toHaveBeenCalled();
    expect(player.playState()).toBe('paused');
  });

  it('PAUSE-10 a refusal that arrives after a newer load started leaves that load\'s play state alone', async () => {
    let refusePlay: (error: Error) => void = () => {};
    let call = 0;
    const player = makePlayer();

    await player.ready();

    wire(player, {
      play: () => {
        call += 1;

        return call === 1
          ? new Promise<void>((_resolve, reject) => { refusePlay = reject; })
          : Promise.resolve();
      },
    });

    player.queue([ITEM_A, ITEM_B]);
    await player.load(ITEM_A);
    const playing = player.play();

    await tick();
    await player.load(ITEM_B);
    await player.play();
    const log = record(player, ['pause', 'playPrevented']);

    refusePlay(new Error('NotAllowedError'));
    await expect(playing).rejects.toThrow('NotAllowedError');

    expect(log.map((entry) => entry.split(':')[0])).toEqual(['playPrevented']);
    expect(player.playState()).toBe('playing');
  });

  it('PAUSE-9 a refusal, then a new play that is accepted, ends playing with one pause', async () => {
    let accept = false;
    const player = await readyPlayer(() =>
      accept
        ? Promise.resolve()
        : Promise.reject(new Error('NotAllowedError')));
    const log = record(player, ['play', 'pause']);

    await expect(player.play()).rejects.toThrow();
    accept = true;
    await player.play();

    expect(log.map((entry) => entry.split(':')[0])).toEqual(['play', 'pause', 'play']);
    expect(player.playState()).toBe('playing');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// CHAP — a chapters file that never answers does not hold load() (101b9778)
// Invariant: load() mounts the item (backend.load, mediaReady) within the
// chapter timeout whatever the chapters request does; an answer inside the
// timeout still yields chapters.
// ─────────────────────────────────────────────────────────────────────────────

describe('CHAP: load() and a chapters file', () => {
  const CHAPTER_ITEM = {
    ...ITEM_A,
    tracks: [{ kind: 'chapters', file: 'https://cdn.example.com/chapters.vtt' }],
  } as unknown as BasePlaylistItem;

  const VTT = 'WEBVTT\n\n00:00:00.000 --> 00:01:00.000\nIntro\n\n00:01:00.000 --> 00:10:00.000\nMain\n';

  /** A fetch that never answers; it rejects when its request is aborted. */
  function stubHangingFetch(): ReturnType<typeof vi.fn> {
    const stub = vi.fn((input: Request | string, init?: { signal?: AbortSignal }) => new Promise((_resolve, reject) => {
      const signal = init?.signal ?? (input instanceof Request
        ? input.signal
        : undefined);

      signal?.addEventListener('abort', () =>
        reject(new DOMException('aborted', 'AbortError')));
    }));

    vi.stubGlobal('fetch', stub);

    return stub;
  }

  function stubAnsweringFetch(body: string): ReturnType<typeof vi.fn> {
    const stub = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'text/vtt' }),
      text: () => Promise.resolve(body),
    });

    vi.stubGlobal('fetch', stub);

    return stub;
  }

  async function readyPlayer(config: Record<string, unknown> = {}): Promise<{ player: MockPlayer; backend: TestBackend }> {
    const player = makePlayer(config);

    await player.ready();
    const backend = wire(player, { load: vi.fn(async () => {}) });

    return {
      player,
      backend,
    };
  }

  it('CHAP-1 load() mounts the media after the default timeout when the chapters never answer', async () => {
    vi.useFakeTimers();
    stubHangingFetch();
    const { player, backend } = await readyPlayer();
    const log = record(player, ['mediaReady']);
    const loading = player.load(CHAPTER_ITEM);

    await vi.advanceTimersByTimeAsync(4_999);
    expect(backend.load).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(2);
    await loading;

    expect(backend.load).toHaveBeenCalledOnce();
    expect(log).toEqual(['mediaReady']);
  });

  it('CHAP-2 chapterFetchTimeoutMs from the config sets the wait', async () => {
    vi.useFakeTimers();
    stubHangingFetch();
    const { player, backend } = await readyPlayer({ chapterFetchTimeoutMs: 800 });
    const loading = player.load(CHAPTER_ITEM);

    await vi.advanceTimersByTimeAsync(799);
    expect(backend.load).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(2);
    await loading;

    expect(backend.load).toHaveBeenCalledOnce();
  });

  it('CHAP-3 the item that waited for its chapters has none and is not reported failed', async () => {
    vi.useFakeTimers();
    stubHangingFetch();
    const { player } = await readyPlayer();
    const failed = eventsOf(player, 'itemFailed');
    const loading = player.load(CHAPTER_ITEM);

    await vi.advanceTimersByTimeAsync(6_000);
    await loading;

    expect(failed).toEqual([]);
    expect(player.queue().find((queued) => queued.id === 'item-a')).toBeUndefined();
    expect(player.phase()).toBe('ready');
  });

  it('CHAP-4 load() of a queued item whose chapters answer in time stores its chapters on the queue entry', async () => {
    stubAnsweringFetch(VTT);
    const { player, backend } = await readyPlayer();

    player.queue([CHAPTER_ITEM]);
    await player.load(CHAPTER_ITEM);

    const stored = player.queue().find((queued) => queued.id === 'item-a') as { chapters?: Array<{ title: string }> } | undefined;

    expect(backend.load).toHaveBeenCalledOnce();
    expect(stored?.chapters?.map((chapter) => chapter.title)).toEqual(['Intro', 'Main']);
  });

  it('CHAP-5 load() with an answer in time leaves no abort timer behind', async () => {
    vi.useFakeTimers();
    stubAnsweringFetch(VTT);
    const { player } = await readyPlayer();

    player.queue([CHAPTER_ITEM]);
    const timersBefore = vi.getTimerCount();
    const loading = player.load(CHAPTER_ITEM);

    await vi.advanceTimersByTimeAsync(0);
    await loading;

    expect(vi.getTimerCount()).toBe(timersBefore);
  });

  it('CHAP-9 next() onto an item whose chapters answer gives that queue entry its chapters', async () => {
    stubAnsweringFetch(VTT);
    const { player } = await readyPlayer();
    const second = {
      ...ITEM_B,
      tracks: [{ kind: 'chapters', file: 'https://cdn.example.com/b-chapters.vtt' }],
    } as unknown as BasePlaylistItem;

    player.queue([ITEM_A, second]);
    await player.load(ITEM_A);
    await player.next();

    const stored = player.queue().find((queued) => queued.id === 'item-b') as { chapters?: Array<{ title: string }> } | undefined;

    expect(stored?.chapters?.map((chapter) => chapter.title)).toEqual(['Intro', 'Main']);
  });

  it('CHAP-6 a chapters request that fails at once does not hold or fail load()', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));
    const { player, backend } = await readyPlayer();
    const failed = eventsOf(player, 'itemFailed');

    await player.load(CHAPTER_ITEM);

    expect(backend.load).toHaveBeenCalledOnce();
    expect(failed).toEqual([]);
  });

  it('CHAP-7 next() onto an item whose chapters never answer mounts it after the timeout and plays', async () => {
    vi.useFakeTimers();
    stubHangingFetch();
    const { player, backend } = await readyPlayer();
    const second = {
      ...ITEM_B,
      tracks: [{ kind: 'chapters', file: 'https://cdn.example.com/b-chapters.vtt' }],
    } as unknown as BasePlaylistItem;

    player.queue([ITEM_A, second]);
    await player.load(ITEM_A);
    (backend.load as ReturnType<typeof vi.fn>).mockClear();
    const log = record(player, ['mediaReady', 'play']);
    const advancing = player.next();

    await vi.advanceTimersByTimeAsync(5_100);
    await advancing;

    expect(backend.load).toHaveBeenCalledOnce();
    expect(log.map((entry) => entry.split(':')[0])).toEqual(['mediaReady', 'play']);
  });

  it('CHAP-8 a newer load is not held by an older load still waiting for its chapters', async () => {
    vi.useFakeTimers();
    stubHangingFetch();
    const { player, backend } = await readyPlayer();
    const log = record(player, ['mediaReady']);
    const older = player.load(CHAPTER_ITEM);

    await vi.advanceTimersByTimeAsync(10);
    await player.load(ITEM_B);

    expect(log).toEqual(['mediaReady']);
    expect(backend.load).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(6_000);
    await older;

    expect(log).toEqual(['mediaReady']);
    expect(backend.load).toHaveBeenCalledTimes(1);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// APPLY — audioTrack fires after the backend applies the switch (629152fe)
// Invariant: with a backend that reportsAudioTrackApplied, audioTrack is
// emitted only after the report for that index, after setAudioTrack; without
// the flag it is emitted in the same call; a never-reported or replaced pick
// emits nothing and resolves.
// ─────────────────────────────────────────────────────────────────────────────

describe('APPLY: audioTrack event timing', () => {
  interface Applying { _audioTrackApplied: (index: number) => void }

  async function readyPlayer(flag: boolean, order: string[] = []): Promise<MockPlayer> {
    const player = makePlayer();

    await player.ready();

    wire(player, {
      audioTracks: () => AUDIO_TRACKS,
      setAudioTrack: (idx: number): void => { order.push(`setAudioTrack:${idx}`); },
      ...(flag
        ? { reportsAudioTrackApplied: true as const }
        : {}),
    });

    player.on('audioTrack' as keyof BaseEventMap, ((data: { id: number }) => {
      order.push(`audioTrack:${data.id}`);
    }) as never);

    return player;
  }

  const applied = (player: MockPlayer, index: number): void => (player as unknown as Applying)._audioTrackApplied(index);

  it('APPLY-1 a backend without the flag keeps the old timing: setAudioTrack then audioTrack in one call', async () => {
    const order: string[] = [];
    const player = await readyPlayer(false, order);

    await player.audioTrack(1);

    expect(order).toEqual(['setAudioTrack:1', 'audioTrack:1']);
  });

  it('APPLY-2 with the flag audioTrack waits for the report and comes after setAudioTrack', async () => {
    const order: string[] = [];
    const player = await readyPlayer(true, order);
    const pending = player.audioTrack(1);

    await tick();
    expect(order).toEqual(['setAudioTrack:1']);

    applied(player, 1);
    await pending;

    expect(order).toEqual(['setAudioTrack:1', 'audioTrack:1']);
  });

  it('APPLY-3 a report from inside setAudioTrack itself is not missed', async () => {
    const order: string[] = [];
    const player = makePlayer();

    await player.ready();

    wire(player, {
      audioTracks: () => AUDIO_TRACKS,
      reportsAudioTrackApplied: true,
      setAudioTrack: (idx: number): void => {
        order.push(`setAudioTrack:${idx}`);
        applied(player, idx);
      },
    });

    player.on('audioTrack' as keyof BaseEventMap, ((data: { id: number }) => {
      order.push(`audioTrack:${data.id}`);
    }) as never);

    await player.audioTrack(1);

    expect(order).toEqual(['setAudioTrack:1', 'audioTrack:1']);
  });

  it('APPLY-4 a report that never comes: no event after 10 s, the call resolves, a later report is ignored', async () => {
    vi.useFakeTimers();
    const order: string[] = [];
    const player = await readyPlayer(true, order);
    const pending = player.audioTrack(1);

    await vi.advanceTimersByTimeAsync(10_000);
    await pending;
    applied(player, 1);
    await vi.advanceTimersByTimeAsync(0);

    expect(order).toEqual(['setAudioTrack:1']);
  });

  it('APPLY-5 a newer pick replaces a pending one and only the newer fires', async () => {
    const order: string[] = [];
    const player = await readyPlayer(true, order);
    const first = player.audioTrack(1);

    await tick();
    const second = player.audioTrack(0);

    await tick();
    applied(player, 0);
    await Promise.all([first, second]);

    expect(order).toEqual(['setAudioTrack:1', 'setAudioTrack:0', 'audioTrack:0']);
  });

  it('APPLY-6 a report for another index leaves the pending pick waiting', async () => {
    const order: string[] = [];
    const player = await readyPlayer(true, order);
    const pending = player.audioTrack(1);

    await tick();
    applied(player, 0);
    await tick();
    expect(order).toEqual(['setAudioTrack:1']);

    applied(player, 1);
    await pending;

    expect(order).toEqual(['setAudioTrack:1', 'audioTrack:1']);
  });

  it('APPLY-7 the pick itself is stored at once, before the report (audioTrack() reads it, state is manual)', async () => {
    const player = await readyPlayer(true);
    const pending = player.audioTrack(1);

    await tick();

    expect(player.audioTrack()?.index).toBe(1);
    expect(audioState(player)).toBe('manual');

    applied(player, 1);
    await pending;
  });

  it('APPLY-8 a beforeAudioTrack listener that prevents it: audioTrackPrevented, no setAudioTrack, nothing waits', async () => {
    const order: string[] = [];
    const player = await readyPlayer(true, order);

    player.on('beforeAudioTrack' as keyof BaseEventMap, ((event: { preventDefault: () => void }) => {
      event.preventDefault();
    }) as never);

    const prevented = eventsOf(player, 'audioTrackPrevented');

    await player.audioTrack(1);

    expect(order).toEqual([]);
    expect(prevented).toHaveLength(1);
  });

  it('APPLY-9 a duplicate report for the same index fires audioTrack once', async () => {
    const order: string[] = [];
    const player = await readyPlayer(true, order);
    const pending = player.audioTrack(1);

    await tick();
    applied(player, 1);
    applied(player, 1);
    await pending;

    expect(order.filter((entry) => entry === 'audioTrack:1')).toHaveLength(1);
  });

  // Found by this matrix: load() cleared the pick but not the pending late-apply entry.
  it('APPLY-10 a switch pending when the next item loads does not announce the old pick on the new item', async () => {
    const order: string[] = [];
    const player = await readyPlayer(true, order);
    const pending = player.audioTrack(1);

    await tick();
    await player.load(ITEM_B);
    applied(player, 1);
    await pending;

    expect(order.filter((entry) => entry === 'audioTrack:1')).toEqual([]);
    expect(player.audioTrack()?.index).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SIDE — sidecar tracks keep the baseUrl path like media urls (5c818eeb)
// Invariant: a relative track file joins baseUrl as a prefix with one slash,
// the same result resolveUrl gives the same string for media; an absolute file
// is untouched; the chapters request and the queue entry load() writes back use
// that same url.
// ─────────────────────────────────────────────────────────────────────────────

describe('SIDE: sidecar track urls and baseUrl', () => {
  const BASE = 'https://raw.example.com/Films/Sintel.(2010)';

  async function trackUrls(base: string | undefined, files: string[]): Promise<string[]> {
    const player = makePlayer();

    if (base !== undefined) {
      player.baseUrl(base);
    }

    const result = await player.resolveItemTrackUrls({
      id: '1',
      title: 'T',
      tracks: files.map((file) => ({
        kind: 'subtitles',
        file,
        language: 'en',
      })),
    });

    return result.tracks.map((track) => track.file);
  }

  it('SIDE-1 a leading-slash file keeps the baseUrl path segment', async () => {
    expect(await trackUrls(BASE, ['/chapters.vtt'])).toEqual([`${BASE}/chapters.vtt`]);
  });

  it('SIDE-2 a bare file keeps the last baseUrl segment', async () => {
    expect(await trackUrls(BASE, ['en.vtt'])).toEqual([`${BASE}/en.vtt`]);
  });

  it('SIDE-3 a nested relative file joins below the baseUrl', async () => {
    expect(await trackUrls(BASE, ['subs/en.vtt'])).toEqual([`${BASE}/subs/en.vtt`]);
  });

  it('SIDE-4 a baseUrl with a trailing slash joins with exactly one slash', async () => {
    expect(await trackUrls(`${BASE}/`, ['/en.vtt', 'nl.vtt'])).toEqual([`${BASE}/en.vtt`, `${BASE}/nl.vtt`]);
  });

  it('SIDE-5 a baseUrl with several trailing slashes still joins with one', async () => {
    expect(await trackUrls(`${BASE}///`, ['en.vtt'])).toEqual([`${BASE}/en.vtt`]);
  });

  it('SIDE-6 an absolute https file is left untouched', async () => {
    expect(await trackUrls(BASE, ['https://other.example.com/nl.vtt'])).toEqual(['https://other.example.com/nl.vtt']);
  });

  it('SIDE-7 an absolute http file is left untouched', async () => {
    expect(await trackUrls(BASE, ['http://other.example.com/nl.vtt'])).toEqual(['http://other.example.com/nl.vtt']);
  });

  it('SIDE-8 a baseUrl on the host root joins without doubling the slash', async () => {
    expect(await trackUrls('https://cdn.example.com', ['/en.vtt'])).toEqual(['https://cdn.example.com/en.vtt']);
  });

  it('SIDE-9 a file with a query string keeps it', async () => {
    expect(await trackUrls(BASE, ['en.vtt?lang=en&v=2'])).toEqual([`${BASE}/en.vtt?lang=en&v=2`]);
  });

  it('SIDE-10 a mixed list resolves each file by its own kind of path', async () => {
    expect(await trackUrls(BASE, ['/a.vtt', 'b.vtt', 'https://x.example.com/c.vtt'])).toEqual([
      `${BASE}/a.vtt`,
      `${BASE}/b.vtt`,
      'https://x.example.com/c.vtt',
    ]);
  });

  // Found by this matrix: resolveUrl glued a bare file onto a baseUrl without a slash.
  it('SIDE-11b a bare relative file gives the same url as media', async () => {
    const player = makePlayer();

    player.baseUrl(BASE);

    const asMedia = (await player.resolveUrl('x.vtt', 'media')).href;
    const asTrack = (await player.resolveItemTrackUrls({
      id: '1',
      title: 'T',
      tracks: [{
        kind: 'subtitles',
        file: 'x.vtt',
        language: 'en',
      }],
    })).tracks[0]!.file;

    expect(asTrack).toBe(asMedia);
  });

  it('SIDE-11 the track url equals what resolveUrl gives the same file for media, for every leading-slash variant', async () => {
    const player = makePlayer();

    player.baseUrl(BASE);

    for (const file of ['/x.vtt', '/sub/x.vtt']) {
      const asMedia = (await player.resolveUrl(file, 'media')).href;
      const asTrack = (await player.resolveItemTrackUrls({
        id: '1',
        title: 'T',
        tracks: [{
          kind: 'subtitles',
          file,
          language: 'en',
        }],
      })).tracks[0]!.file;

      expect(asTrack, file).toBe(asMedia);
    }
  });

  it('SIDE-12 without a baseUrl a relative file is not given a base', async () => {
    const [file] = await trackUrls(undefined, ['en.vtt']);

    expect(file).toMatch(/en\.vtt$/u);
    expect(file).not.toContain('Sintel');
  });

  it('SIDE-13 transformUrl output that is relative is joined to the baseUrl path', async () => {
    const player = makePlayer();

    player.baseUrl(BASE);

    (player as unknown as { _authConfig: unknown })._authConfig = {
      transformUrl: async (url: string) => `${url}?sig=1`,
    };

    const result = await player.resolveItemTrackUrls({
      id: '1',
      title: 'T',
      tracks: [{
        kind: 'subtitles',
        file: '/en.vtt',
        language: 'en',
      }],
    });

    expect(result.tracks[0]!.file).toBe(`${BASE}/en.vtt?sig=1`);
  });

  it('SIDE-14 through load(): the chapters request goes to the baseUrl path, not the host root', async () => {
    const fetchStub = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'text/vtt' }),
      text: () => Promise.resolve('WEBVTT\n\n00:00:00.000 --> 00:01:00.000\nIntro\n'),
    });

    vi.stubGlobal('fetch', fetchStub);
    const player = makePlayer();

    await player.ready();
    wire(player);
    player.baseUrl(BASE);

    player.queue([{
      ...ITEM_A,
      url: 'a.m3u8',
      tracks: [{ kind: 'chapters', file: '/chapters.vtt' }],
    } as unknown as BasePlaylistItem]);

    await player.load(player.queue()[0]!);

    const requested = fetchStub.mock.calls.map(([input]) =>
      input instanceof Request
        ? input.url
        : String(input));

    expect(requested).toContain(`${BASE}/chapters.vtt`);
  });

  it('SIDE-15 through load(): the backend gets the media url with the same baseUrl path', async () => {
    const player = makePlayer();

    await player.ready();
    const backend = wire(player, { load: vi.fn(async () => {}) });

    player.baseUrl(BASE);

    await player.load({
      ...ITEM_A,
      url: '/a.m3u8',
    } as BasePlaylistItem);

    expect((backend.load as ReturnType<typeof vi.fn>).mock.calls[0]![0]).toBe(`${BASE}/a.m3u8`);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TAB — the tab lock moves only for a user's play (2c872411, 6d52e89d, e4f6c2f4)
// Invariant: with takeOverOnPlay the lock moves to the tab where a play with a
// non-remote source starts; a remote play and the media element's own source-less
// play never move it; the tab that loses the lock pauses every player in it with
// source remote; players of one tab and scope lead and lose together. Every cell
// runs the real player.play() / pause() with the plugin attached.
// ─────────────────────────────────────────────────────────────────────────────

describe('TAB: tab lock and play source', () => {
  interface Holder { reject: (reason: unknown) => void }

  const originalLocks = Object.getOwnPropertyDescriptor(navigator, 'locks');
  const plugins: TabLeaderPlugin[] = [];

  type LockRequest = (opts: { signal?: AbortSignal; steal?: boolean }, callback: (lock: unknown) => Promise<void>) => Promise<void>;

  /** One named lock: one holder, a FIFO queue, `steal` and `signal`. */
  function makeLock(): LockRequest {
    let holder: Holder | null = null;
    const queue: Array<() => void> = [];

    const grant = (callback: (lock: unknown) => Promise<void>): Promise<void> => new Promise<void>((resolve, reject) => {
      holder = { reject };

      callback({}).then(() => {
        holder = null;
        queue.shift()?.();
        resolve();
      }, reject);
    });

    return (opts, callback) => {
      if (opts.steal) {
        (holder as Holder | null)?.reject(new DOMException('stolen', 'AbortError'));

        return grant(callback);
      }

      if (!holder)
        return grant(callback);

      return new Promise<void>((resolve, reject) => {
        const start = (): void => void grant(callback).then(resolve, reject);

        queue.push(start);

        opts.signal?.addEventListener('abort', () => {
          queue.splice(queue.indexOf(start), 1);
          reject(new DOMException('aborted', 'AbortError'));
        });
      });
    };
  }

  /** Minimal Web Locks model: an independent lock per key, as the real manager keeps. */
  function stubLockManager(): void {
    const locks = new Map<string, LockRequest>();

    Object.defineProperty(navigator, 'locks', {
      configurable: true,
      get: () => ({
        request: (key: string, opts: { signal?: AbortSignal; steal?: boolean }, callback: (lock: unknown) => Promise<void>): Promise<void> => {
          let lock = locks.get(key);

          if (!lock) {
            lock = makeLock();
            locks.set(key, lock);
          }

          return lock(opts, callback);
        },
      }),
    });
  }

  interface Tab { player: MockPlayer; plugin: TabLeaderPlugin; pauses: Array<{ source?: string } | undefined> }

  async function makeTab(scope: string, opts: TabLeaderOptions = {}): Promise<Tab> {
    const player = makePlayer();

    await player.ready();
    wire(player);
    const plugin = new TabLeaderPlugin();

    plugin.initialize(player as never, {
      scope,
      ...opts,
    }, new LifecycleRegistry());

    plugins.push(plugin);
    const pauses = eventsOf(player, 'pause') as Array<{ source?: string } | undefined>;

    plugin.use();

    return {
      player,
      plugin,
      pauses,
    };
  }

  /** What the media element does after every accepted play(): its own play event, no source. */
  const elementPlay = (tab: Tab): void => (tab.player as unknown as { emit: (name: string, data?: unknown) => void }).emit('play', undefined);

  beforeEach(() => {
    stubLockManager();
  });

  afterEach(() => {
    plugins.splice(0).forEach((plugin) => plugin.dispose());

    if (originalLocks) {
      Object.defineProperty(navigator, 'locks', originalLocks);
    } else {
      Object.defineProperty(navigator, 'locks', {
        configurable: true,
        get: () => undefined,
      });
    }
  });

  it('TAB-1 a user play() in a non-leader tab takes the lock and pauses the old tab as remote', async () => {
    const leader = await makeTab('tab-a', { takeOverOnPlay: true });
    const other = await makeTab('tab-b', { takeOverOnPlay: true });

    await tick();
    await other.player.play({ source: 'user' });
    elementPlay(other);
    await tick();

    expect(other.plugin.isLeader()).toBe(true);
    expect(leader.plugin.isLeader()).toBe(false);
    expect(leader.pauses.map((data) => data?.source)).toEqual(['remote']);
    expect(other.pauses).toEqual([]);
  });

  it('TAB-2 play() with no source (the default user play) takes the lock too', async () => {
    const leader = await makeTab('tab-a', { takeOverOnPlay: true });
    const other = await makeTab('tab-b', { takeOverOnPlay: true });

    await tick();
    await other.player.play();
    elementPlay(other);
    await tick();

    expect(other.plugin.isLeader()).toBe(true);
    expect(leader.plugin.isLeader()).toBe(false);
  });

  it('TAB-3 a plugin-sourced play takes the lock (only remote is excluded)', async () => {
    const leader = await makeTab('tab-a', { takeOverOnPlay: true });
    const other = await makeTab('tab-b', { takeOverOnPlay: true });

    await tick();
    await other.player.play({ source: 'plugin' });
    elementPlay(other);
    await tick();

    expect(other.plugin.isLeader()).toBe(true);
    expect(leader.plugin.isLeader()).toBe(false);
  });

  it('TAB-4 a remote play() in a non-leader tab never takes the lock and is paused as remote', async () => {
    const leader = await makeTab('tab-a', { takeOverOnPlay: true });
    const other = await makeTab('tab-b', { takeOverOnPlay: true });

    await tick();
    await other.player.play({ source: 'remote' });
    elementPlay(other);
    await tick();

    expect(leader.plugin.isLeader()).toBe(true);
    expect(other.plugin.isLeader()).toBe(false);
    // The element's echo may add a second pause; every one of them is remote.
    expect(other.pauses.length).toBeGreaterThanOrEqual(1);
    expect(other.pauses.every((data) => data?.source === 'remote')).toBe(true);
    expect(leader.pauses).toEqual([]);
  });

  it('TAB-5 the media element\'s source-less play alone never takes the lock', async () => {
    const leader = await makeTab('tab-a', { takeOverOnPlay: true });
    const other = await makeTab('tab-b', { takeOverOnPlay: true });

    await tick();
    elementPlay(other);
    await tick();

    expect(leader.plugin.isLeader()).toBe(true);
    expect(other.plugin.isLeader()).toBe(false);
  });

  it('TAB-6 two tabs under one sync session playing remote in turn never swap the lock', async () => {
    const first = await makeTab('tab-a', { takeOverOnPlay: true });
    const second = await makeTab('tab-b', { takeOverOnPlay: true });

    await tick();

    for (let round = 0; round < 5; round++) {
      await first.player.play({ source: 'remote' });
      elementPlay(first);
      await second.player.play({ source: 'remote' });
      elementPlay(second);
      await tick();
    }

    expect(first.plugin.isLeader()).toBe(true);
    expect(second.plugin.isLeader()).toBe(false);
  });

  it('TAB-7 the lock changes hands once for a user play that the element then echoes', async () => {
    const leader = await makeTab('tab-a', { takeOverOnPlay: true });
    const other = await makeTab('tab-b', { takeOverOnPlay: true });
    const taken = eventsOf(other.player, 'plugin:tab-leader:leader-acquired');
    const lost = eventsOf(leader.player, 'plugin:tab-leader:leader-released');

    await tick();
    await other.player.play({ source: 'user' });
    elementPlay(other);
    elementPlay(other);
    await tick();

    expect(taken).toHaveLength(1);
    expect(lost).toHaveLength(1);
  });

  it('TAB-8 without takeOverOnPlay a user play in a non-leader tab is paused, the lock stays', async () => {
    const leader = await makeTab('tab-a');
    const other = await makeTab('tab-b');

    await tick();
    await other.player.play({ source: 'user' });
    await tick();

    expect(leader.plugin.isLeader()).toBe(true);
    expect(other.plugin.isLeader()).toBe(false);
    expect(other.pauses).toHaveLength(1);
  });

  it('TAB-9 takeOver() by call takes the lock for an app whose user action reaches the player as a remote play', async () => {
    const leader = await makeTab('tab-a', { takeOverOnPlay: true });
    const other = await makeTab('tab-b', { takeOverOnPlay: true });

    await tick();
    void other.plugin.takeOver();
    await tick();
    await other.player.play({ source: 'remote' });
    elementPlay(other);
    await tick();

    expect(other.plugin.isLeader()).toBe(true);
    expect(leader.plugin.isLeader()).toBe(false);
    expect(other.pauses).toEqual([]);
  });

  it('TAB-10 the tab that lost the lock queues again and leads when the new leader is gone', async () => {
    const old = await makeTab('tab-a', { takeOverOnPlay: true });
    const taker = await makeTab('tab-b', { takeOverOnPlay: true });

    await tick();
    await taker.player.play({ source: 'user' });
    await tick();
    expect(old.plugin.isLeader()).toBe(false);

    taker.plugin.dispose();
    await tick();

    expect(old.plugin.isLeader()).toBe(true);
  });

  it('TAB-11 two players of one tab and scope lead together, and a play in either is not paused', async () => {
    const music = await makeTab('tab-a');
    const video = await makeTab('tab-a');

    await tick();
    await video.player.play({ source: 'user' });
    elementPlay(video);
    await tick();

    expect(music.plugin.isLeader()).toBe(true);
    expect(video.plugin.isLeader()).toBe(true);
    expect(video.pauses).toEqual([]);
    expect(music.pauses).toEqual([]);
  });

  it('TAB-12 a player added to the tab after the lock was taken is already a leader', async () => {
    const music = await makeTab('tab-a');

    await tick();
    const video = await makeTab('tab-a');

    await tick();

    expect(music.plugin.isLeader()).toBe(true);
    expect(video.plugin.isLeader()).toBe(true);
  });

  it('TAB-13 a takeover from another tab pauses every player of the losing tab', async () => {
    const music = await makeTab('tab-a', { takeOverOnPlay: true });
    const video = await makeTab('tab-a', { takeOverOnPlay: true });
    const other = await makeTab('tab-b', { takeOverOnPlay: true });

    await tick();
    await other.player.play({ source: 'user' });
    elementPlay(other);
    await tick();

    expect(other.plugin.isLeader()).toBe(true);
    expect(music.pauses.map((data) => data?.source)).toEqual(['remote']);
    expect(video.pauses.map((data) => data?.source)).toEqual(['remote']);
  });

  it('TAB-14 two scopes on the default lock key are two groups that contend for one lock: the second waits and pauses on a play', async () => {
    const music = await makeTab('music');
    const video = await makeTab('video');

    await tick();
    await video.player.play({ source: 'user' });
    await tick();

    expect(music.plugin.isLeader()).toBe(true);
    expect(video.plugin.isLeader()).toBe(false);
    expect(video.pauses).toHaveLength(1);
    expect(music.pauses).toEqual([]);
  });

  it('TAB-14b two scopes with their own lock keys lead independently: a play in one pauses nothing', async () => {
    const music = await makeTab('music', { getLockKey: () => 'lock-music' });
    const video = await makeTab('video', { getLockKey: () => 'lock-video' });

    await tick();
    await video.player.play({ source: 'user' });
    elementPlay(video);
    await tick();

    expect(music.plugin.isLeader()).toBe(true);
    expect(video.plugin.isLeader()).toBe(true);
    expect(video.pauses).toEqual([]);
    expect(music.pauses).toEqual([]);
  });

  it('TAB-15 disposing one of two players keeps the tab\'s lock with the other', async () => {
    const music = await makeTab('tab-a');
    const video = await makeTab('tab-a');
    const other = await makeTab('tab-b');

    await tick();
    music.plugin.dispose();
    await tick();

    expect(video.plugin.isLeader()).toBe(true);
    expect(other.plugin.isLeader()).toBe(false);
  });

  it('TAB-16 onLost mute: a takeover mutes the old tab and does not pause it', async () => {
    const old = await makeTab('tab-a', { onLost: 'mute' });
    const taker = await makeTab('tab-b');
    const muted = vi.fn();
    const takerMuted = vi.fn();

    (old.player as unknown as { mute: () => void }).mute = muted;
    (taker.player as unknown as { mute: () => void }).mute = takerMuted;

    await tick();
    expect(old.plugin.isLeader()).toBe(true);
    void taker.plugin.takeOver();
    await tick();

    expect(old.plugin.isLeader()).toBe(false);
    expect(taker.plugin.isLeader()).toBe(true);
    expect(muted).toHaveBeenCalledTimes(1);
    expect(takerMuted).not.toHaveBeenCalled();
    expect(old.pauses).toEqual([]);
  });
});
