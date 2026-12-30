// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Extended coverage for `loadingMethods`.
 *
 * Pinned consequences:
 *  LOAD-E1. Phase transitions from a RESUMABLE phase (ready/playing/paused/ended)
 *           through `loading` → `ready` on successful backend load.
 *  LOAD-E2. Phase is NOT transitioned to `loading` when prior phase is `setup`
 *           (initial auto-load path — avoids loading→paused flash).
 *  LOAD-E3. Start-at-offset seek fallback: when backend.canStartAt is not true,
 *           `time(offset)` is called after backend.load resolves.
 *  LOAD-E4. When backend.canStartAt is true, `time()` is NOT called after load.
 *  LOAD-E5. `loadQueue()` emits `playlistResolving` then `playlistReady` on
 *           successful fetch + parse; replaces queue.
 *  LOAD-E6. `loadQueue()` emits `playlistResolveError` + `error` on fetch failure.
 *  LOAD-E7. `playState()` reports LOADING while a load is in flight, settles to
 *           PAUSED on mount-without-playback (or PLAYING when play() raced the
 *           load), restores the displaced state on failure, clears ERROR on the
 *           next successful load, and stays consistent with the container's
 *           play-state class token throughout.
 *
 * Residue (genuinely browser/timing unmockable — excluded):
 *  - `performance.mark('nm:kit:backend.load:start/end')` — happy-dom stubs
 *    performance.mark as a no-op; the branches aren't meaningful to assert.
 *  - `fadeIn` setTimeout polling loop — async setTimeout chain not reliably
 *    controllable in vitest happy-dom without fake timers; the fade path is
 *    cosmetic volume ramping that doesn't gate correctness.
 */

import type {
  AudioTrack,
  AudioTrackState,
  BaseEventMap,
  BasePlaylistItem,
  CurrentAudioTrackSelection,
  IPlayer,
  WithCurrentItem,
} from '../types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makePlayerErrorEvent, stateError } from '../errors';
import {
  composeMixins,
  playerCoreMethods,
} from '../index';
import { MockPlayerBase } from './helpers/mock-player-base';

class MockPlayer extends MockPlayerBase {
  declare setup: (config: Record<string, unknown>) => this;
  declare ready: () => Promise<void>;
  declare dispose: () => void;
  declare phase: () => string;
  declare load: (item: BasePlaylistItem, opts?: Record<string, unknown>) => Promise<void>;
  declare loadQueue: <T extends BasePlaylistItem>(url: string, parser?: (raw: string) => T[]) => Promise<void>;
  declare time: { (): number; (seconds: number): number | Promise<void> };
  declare queue: { (): ReadonlyArray<BasePlaylistItem>; (items: BasePlaylistItem[]): void };
  declare play: (opts?: Record<string, unknown>) => Promise<void>;
  declare playState: () => string;
  declare item: WithCurrentItem['item'];
  declare togglePlayback: IPlayer['togglePlayback'];
  declare pause: IPlayer['pause'];
  declare next: () => Promise<void>;
  declare audioTrack: { (): CurrentAudioTrackSelection | null; (index: number): Promise<void> };
  declare audioTrackMode: () => AudioTrackState;
}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

function makeSetupPlayer(divId: string): MockPlayer {
  const div = document.createElement('div');

  div.id = divId;
  document.body.appendChild(div);

  return new MockPlayer(divId).setup({});
}

function wireBackend(
  player: MockPlayer,
  backend: {
    load: (url: string, hints?: unknown) => Promise<void>;
    hasSource?: () => boolean;
    play?: () => Promise<void>;
    canStartAt?: boolean;
    currentTime?: (seconds: number) => void;
    audioTracks?: () => AudioTrack[];
    setAudioTrack?: (index: number) => void;
  },
): void {
  (player as unknown as { backend: () => unknown }).backend = (): unknown => backend;
}

const ITEM: BasePlaylistItem = {
  id: 'track-x',
  title: 'Test Track',
  url: 'https://example.com/track.mp3',
} as BasePlaylistItem;

const ITEM_B: BasePlaylistItem = {
  id: 'track-y',
  title: 'Test Track B',
  url: 'https://example.com/track-b.mp3',
} as BasePlaylistItem;

/**
 * One backend `load()` call held open by the test: `started` resolves the
 * moment the backend receives the call, then the test decides the outcome via
 * `release()` (mount succeeds) or `fail(err)` (mount rejects). This is what
 * lets a test assert `playState()` MID-load without arbitrary waits.
 */
interface DeferredLoadSlot {
  started: Promise<void>;
  release: () => void;
  fail: (err: Error) => void;
  backendLoad: () => Promise<void>;
}

function deferredLoadSlot(): DeferredLoadSlot {
  let signalStarted: () => void = () => {};
  const started = new Promise<void>((resolveStarted) => {
    signalStarted = resolveStarted;
  });
  let release: () => void = () => {};
  let fail: (err: Error) => void = () => {};
  const gate = new Promise<void>((resolveGate, rejectGate) => {
    release = resolveGate;
    fail = rejectGate;
  });

  return {
    started,
    release,
    fail,
    backendLoad: (): Promise<void> => {
      signalStarted();

      return gate;
    },
  };
}

/** Wire a backend whose sequential `load()` calls consume `slots` in order. */
function wireDeferredBackend(player: MockPlayer, slots: DeferredLoadSlot[]): void {
  const remaining = [...slots];

  wireBackend(player, {
    load: (): Promise<void> => {
      const slot = remaining.shift();

      return slot
        ? slot.backendLoad()
        : Promise.resolve();
    },
  });
}

function openFirst(player: MockPlayer, action: string) {
  if (action === 'item')
    return player.item(0);

  if (action === 'next')
    return player.next();

  return player.play();
}

describe('loadingMethods — extended (LOAD-E)', () => {
  beforeEach(() => {
    MockPlayer._resetRegistry();
  });

  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
  });

  describe('LOAD-E1: phase transitions through loading → ready from resumable phases', () => {
    it('transitions from "ready" through loading to ready and emits mediaReady', async () => {
      const player = makeSetupPlayer('load-e1a');

      await player.ready();

      const phases: string[] = [];

      player.on('phase' as keyof BaseEventMap, (data: unknown) => {
        const phaseData = data as { from: string; to: string };

        phases.push(phaseData.to);
      });

      wireBackend(player, { load: async (): Promise<void> => {} });

      await player.load(ITEM);

      expect(phases).toContain('loading');
      expect(phases).toContain('ready');
      expect(phases.indexOf('loading')).toBeLessThan(phases.indexOf('ready'));
    });

    it('emits mediaReady event after successful load', async () => {
      const player = makeSetupPlayer('load-e1b');

      await player.ready();

      let mediaReadyFired = false;

      player.on('mediaReady' as keyof BaseEventMap, () => {
        mediaReadyFired = true;
      });

      wireBackend(player, { load: async (): Promise<void> => {} });

      await player.load(ITEM);

      expect(mediaReadyFired).toBe(true);
    });
  });

  describe('LOAD-E3 / LOAD-E4: start-at-offset seek fallback', () => {
    it('LOAD-E3: calls time(offset) when canStartAt is not true', async () => {
      const player = makeSetupPlayer('load-e3');

      await player.ready();

      const timeCallArgs: number[] = [];
      const origTime = player.time.bind(player);

      (player as unknown as { time: unknown }).time = (seconds?: number): number | Promise<void> => {
        if (seconds !== undefined) {
          timeCallArgs.push(seconds);

          return Promise.resolve();
        }

        return origTime();
      };

      wireBackend(player, {
        load: async (): Promise<void> => {},
        canStartAt: false,
      });

      await player.load(ITEM, { startAt: 30 });

      expect(timeCallArgs).toContain(30);
    });

    it('LOAD-E4: does NOT call time() when canStartAt is true', async () => {
      const player = makeSetupPlayer('load-e4');

      await player.ready();

      const timeCallArgs: number[] = [];
      const origTime = player.time.bind(player);

      (player as unknown as { time: unknown }).time = (seconds?: number): number | Promise<void> => {
        if (seconds !== undefined) {
          timeCallArgs.push(seconds);

          return Promise.resolve();
        }

        return origTime();
      };

      wireBackend(player, {
        load: async (): Promise<void> => {},
        canStartAt: true,
      });

      await player.load(ITEM, { startAt: 30 });

      expect(timeCallArgs).toHaveLength(0);
    });

    it('load() with no startAt option never calls time() with an offset', async () => {
      const player = makeSetupPlayer('load-e4b');

      await player.ready();

      const timeCallArgs: number[] = [];
      const origTime = player.time.bind(player);

      (player as unknown as { time: unknown }).time = (seconds?: number): number | Promise<void> => {
        if (seconds !== undefined) {
          timeCallArgs.push(seconds);

          return Promise.resolve();
        }

        return origTime();
      };

      wireBackend(player, { load: async (): Promise<void> => {} });

      await player.load(ITEM);

      expect(timeCallArgs).toHaveLength(0);
    });
  });

  describe('LOAD-E5 / LOAD-E6: loadQueue()', () => {
    it('LOAD-E5: emits playlistResolving then playlistReady; replaces queue', async () => {
      const player = makeSetupPlayer('load-e5');

      await player.ready();

      const events: string[] = [];

      player.on('playlistResolving' as keyof BaseEventMap, () => { events.push('playlistResolving'); });
      player.on('playlistReady' as keyof BaseEventMap, () => { events.push('playlistReady'); });

      const items: BasePlaylistItem[] = [
        {
          id: 'a',
          title: 'A',
          url: 'https://example.com/a.mp3',
        } as BasePlaylistItem,
        {
          id: 'b',
          title: 'B',
          url: 'https://example.com/b.mp3',
        } as BasePlaylistItem,
      ];

      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify(items), { status: 200 }),
      );

      try {
        await player.loadQueue('https://example.com/playlist.json');
      } finally {
        fetchSpy.mockRestore();
      }

      expect(events).toEqual(['playlistResolving', 'playlistReady']);
      expect(player.queue()).toHaveLength(2);
    });

    // queue/update-failure
    it('reports a failed playlist update and keeps the last usable queue', async () => {
      const player = makeSetupPlayer('load-e6');

      await player.ready();
      wireBackend(player, { load: async () => {} });
      player.queue([ITEM, ITEM_B]);
      await player.load(ITEM_B);

      let playlistResolveErrorFired = false;
      let errorFired = false;

      player.on('playlistResolveError' as keyof BaseEventMap, () => { playlistResolveErrorFired = true; });
      player.on('error' as keyof BaseEventMap, () => { errorFired = true; });

      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(
        new Error('network-down'),
      );

      let thrown: unknown;

      try {
        await player.loadQueue('https://example.com/bad.json');
      } catch (err) {
        thrown = err;
      } finally {
        fetchSpy.mockRestore();
      }

      expect(thrown).toBeDefined();
      expect(playlistResolveErrorFired).toBe(true);
      expect(errorFired).toBe(true);
      expect(player.queue()).toEqual([ITEM, ITEM_B]);
      expect(player.item()?.id).toBe(ITEM_B.id);
    });
  });

  it.each(['play', 'next', 'item'])(
    '%s waits for the pause decision even when the file opens first',
    async (action) => {
      const player = makeSetupPlayer('pause-decision');
      const opening = deferredLoadSlot();
      const listener = deferredLoadSlot();
      const starts: string[] = [];
      let pending = false;
      let mounted = false;

      await player.ready();
      player.queue([ITEM, ITEM_B]);

      wireBackend(player, {
        load: opening.backendLoad,
        hasSource: () => mounted,
        play: async () => { starts.push('play'); },
      });

      player.on('playPending', (value) => { pending = value; });

      player.once('beforePause', (decision) => {
        decision.delay(listener.backendLoad());
      });

      const original = openFirst(player, action);

      await opening.started;
      const press = player.togglePlayback();

      await listener.started;
      mounted = true;
      opening.release();
      await new Promise<void>((resolve) => setImmediate(resolve));
      listener.release();
      await Promise.all([original, press]);
      expect(pending).toBe(false);
      expect(player.playState()).toBe('paused');
      expect(starts).toEqual([]);
    },
  );

  it.each(['beforePlay', 'beforePause'] as const)(
    'a delayed %s cannot decide playback of the next load',
    async (event) => {
      const player = makeSetupPlayer('delayed');
      const listener = deferredLoadSlot();
      const starts: string[] = [];

      await player.ready();
      player.queue([ITEM, ITEM_B]);

      wireBackend(player, {
        load: async () => {},
        play: async () => { starts.push('play'); },
      });

      await player.load(ITEM);

      player.once(event, (decision) => {
        decision.delay(listener.backendLoad());
      });

      const original = event === 'beforePlay'
        ? player.play()
        : player.pause();

      await listener.started;
      await player.load(ITEM_B);
      const press = player.togglePlayback();

      await new Promise<void>((resolve) => setImmediate(resolve));
      const state = player.playState();

      listener.release();
      await Promise.all([original, press]);
      expect(state).toBe('playing');
      expect(player.playState()).toBe('playing');
      expect(starts).toEqual(['play']);
    },
  );

  it.each([true, false])('only the replacement starts with autoplay=%s', async (autoplay) => {
    const player = makeSetupPlayer('mounted');
    const opening = deferredLoadSlot();
    const starts: string[] = [];
    let mounted = '';

    await player.ready();
    player.queue([ITEM, ITEM_B]);

    wireBackend(player, {
      load: async (url) => {
        if (url === ITEM_B.url) {
          await opening.backendLoad();
        }

        mounted = url;
      },
      hasSource: () => Boolean(mounted),
      play: async () => { starts.push(mounted); },
    });

    await player.load(ITEM);
    player.item(1, { autoplay });
    await opening.started;
    const presses = [player.togglePlayback()];

    if (autoplay) {
      presses.push(player.togglePlayback());
    }

    await new Promise<void>((resolve) => setImmediate(resolve));
    opening.release();
    await Promise.all(presses);
    expect(starts).toEqual([ITEM_B.url]);
    expect(player.playState()).toBe('playing');
  });

  it.each(['item', 'next', 'play'])(
    'a late %s cannot start a replacement opened paused',
    async (action) => {
      const player = makeSetupPlayer('replacement');
      const first = deferredLoadSlot();
      const second = deferredLoadSlot();
      const starts: string[] = [];
      let pending = false;
      let mounted = false;

      await player.ready();

      player.queue(action === 'next'
        ? [ITEM_B, ITEM]
        : [ITEM, ITEM_B]);

      wireBackend(player, {
        load: (url) =>
          url === ITEM_B.url
            ? second.backendLoad()
            : first.backendLoad(),
        hasSource: () => mounted,
        play: async () => { starts.push('play'); },
      });

      player.on('playPending', (value) => { pending = value; });
      const original = openFirst(player, action);

      await first.started;
      const replacement = player.load(ITEM_B);

      await second.started;
      mounted = true;
      second.release();
      await replacement;
      first.release();
      await original;
      await vi.waitUntil(() => !pending);
      await new Promise<void>((resolve) => setImmediate(resolve));
      expect(player.playState()).toBe('paused');
      expect(starts).toEqual([]);
    },
  );

  // start/replacement-pending
  it('keeps play pending until the replacement finishes opening', async () => {
    const player = makeSetupPlayer('replacement-pending');
    const first = deferredLoadSlot();
    const second = deferredLoadSlot();
    const pending: boolean[] = [];

    await player.ready();
    player.queue([ITEM, ITEM_B]);
    wireDeferredBackend(player, [first, second]);

    player.on('playPending', (value) =>
      pending.push(value));

    player.item(0);
    await first.started;
    player.item(1);
    await second.started;
    first.release();
    await new Promise<void>((resolve) => setImmediate(resolve));
    const during = [...pending];

    second.release();
    await vi.waitUntil(() => player.playState() === 'playing');
    expect(during[0]).toBe(true);
    expect(during).not.toContain(false);
    expect(pending.at(-1)).toBe(false);
    expect(player.item()?.id).toBe(ITEM_B.id);
  });

  // queue/old-refusal
  it('a delayed refusal cannot pause the new title', async () => {
    const player = makeSetupPlayer('old-refusal');
    const first = deferredLoadSlot();
    const second = deferredLoadSlot();
    const pauses: string[] = [];

    await player.ready();
    player.queue([ITEM, ITEM_B]);

    wireBackend(player, {
      load: async () => {},
      play: () =>
        player.item()?.id === ITEM.id
          ? first.backendLoad()
          : second.backendLoad(),
    });

    player.item(0);
    await first.started;
    player.item(1);
    await second.started;
    second.release();
    await new Promise<void>((resolve) => setImmediate(resolve));
    expect(player.item()?.id).toBe(ITEM_B.id);
    expect(player.playState()).toBe('playing');

    player.on('pause', () =>
      pauses.push('pause'));

    first.fail(new DOMException('Denied', 'NotAllowedError'));
    await new Promise<void>((resolve) => setImmediate(resolve));

    expect(player.playState()).toBe('playing');
    expect(pauses).toEqual([]);
  });

  // start/refusal-retry
  it('a tap starts the same title after autoplay was refused', async () => {
    const player = makeSetupPlayer('refusal-retry');
    const refused = deferredLoadSlot();
    let blocked = true;
    let audible = false;

    await player.ready();
    player.queue([ITEM]);

    wireBackend(player, {
      load: async () => {},
      play: async () => {
        if (blocked)
          return refused.backendLoad();

        audible = true;
      },
    });

    const notice = new Promise<void>((resolve) => {
      player.once('playPrevented', () =>
        resolve());
    });

    player.item(0);
    await refused.started;
    refused.fail(new DOMException('Denied', 'NotAllowedError'));
    await notice;
    expect(player.playState()).toBe('paused');
    expect(audible).toBe(false);
    blocked = false;
    await player.play();
    expect(audible).toBe(true);
    expect(player.item()?.id).toBe(ITEM.id);
    expect(player.playState()).toBe('playing');
  });

  describe('LOAD-E7: playState LOADING / ERROR lifecycle', () => {
    it('reports "loading" while the backend load is in flight and settles to "paused" when nothing played', async () => {
      const player = makeSetupPlayer('load-e7a');

      await player.ready();
      expect(player.playState()).toBe('idle');

      const slot = deferredLoadSlot();

      wireDeferredBackend(player, [slot]);
      const loadPromise = player.load(ITEM);

      await slot.started;

      expect(player.playState()).toBe('loading');

      slot.release();
      await loadPromise;

      expect(player.playState()).toBe('paused');
    });

    it('a play() racing the load wins: playState exits to "playing", and the container agrees', async () => {
      const player = makeSetupPlayer('load-e7b');

      await player.ready();

      const slot = deferredLoadSlot();

      wireDeferredBackend(player, [slot]);
      const loadPromise = player.load(ITEM);

      await slot.started;
      expect(player.playState()).toBe('loading');

      await player.play();
      expect(player.playState()).toBe('playing');

      slot.release();
      await loadPromise;

      expect(player.playState()).toBe('playing');
      expect(player.container.classList.contains('playing')).toBe(true);
      expect(player.container.classList.contains('paused')).toBe(false);
    });

    it('a failed load restores the play state it displaced', async () => {
      const player = makeSetupPlayer('load-e7c');

      await player.ready();
      expect(player.playState()).toBe('idle');

      const slot = deferredLoadSlot();

      wireDeferredBackend(player, [slot]);
      const loadPromise = player.load(ITEM);

      await slot.started;
      expect(player.playState()).toBe('loading');

      slot.fail(new Error('mount failed'));
      await expect(loadPromise).rejects.toThrow('mount failed');

      expect(player.playState()).toBe('idle');
    });

    it('a successful re-load clears "error" back through "loading" to "paused"', async () => {
      const player = makeSetupPlayer('load-e7d');

      await player.ready();

      player.emit('fatal', makePlayerErrorEvent(
        stateError('core:test/unrecoverable', 'backend exploded'),
        'fatal',
        { kind: 'core' },
      ));

      expect(player.playState()).toBe('error');

      const slot = deferredLoadSlot();

      wireDeferredBackend(player, [slot]);
      const loadPromise = player.load(ITEM);

      await slot.started;
      expect(player.playState()).toBe('loading');

      slot.release();
      await loadPromise;

      expect(player.playState()).toBe('paused');
    });

    it('a failed re-load out of "error" restores "error"', async () => {
      const player = makeSetupPlayer('load-e7e');

      await player.ready();

      player.emit('fatal', makePlayerErrorEvent(
        stateError('core:test/unrecoverable', 'backend exploded'),
        'fatal',
        { kind: 'core' },
      ));

      expect(player.playState()).toBe('error');

      const slot = deferredLoadSlot();

      wireDeferredBackend(player, [slot]);
      const loadPromise = player.load(ITEM);

      await slot.started;
      expect(player.playState()).toBe('loading');

      slot.fail(new Error('still broken'));
      await expect(loadPromise).rejects.toThrow('still broken');

      expect(player.playState()).toBe('error');
    });

    it('phase listeners observe the already-settled play state at event time', async () => {
      const player = makeSetupPlayer('load-e7f');

      await player.ready();

      const observed: Array<{ to: string; state: string }> = [];

      player.on('phase' as keyof BaseEventMap, (data: unknown) => {
        const phaseData = data as { to: string };

        observed.push({ to: phaseData.to, state: player.playState() });
      });

      const slot = deferredLoadSlot();

      wireDeferredBackend(player, [slot]);
      const loadPromise = player.load(ITEM);

      await slot.started;
      slot.release();
      await loadPromise;

      expect(observed).toContainEqual({ to: 'loading', state: 'loading' });
      expect(observed).toContainEqual({ to: 'ready', state: 'paused' });
    });

    it('a primed container keeps its resting class during a background load while playState reports "loading"', async () => {
      const player = makeSetupPlayer('load-e7g');

      await player.ready();
      expect(player.container.classList.contains('paused')).toBe(true);

      const slot = deferredLoadSlot();

      wireDeferredBackend(player, [slot]);
      const loadPromise = player.load(ITEM);

      await slot.started;

      expect(player.playState()).toBe('loading');
      expect(player.container.classList.contains('paused')).toBe(true);
      expect(player.container.classList.contains('loading')).toBe(false);

      slot.release();
      await loadPromise;

      expect(player.playState()).toBe('paused');
      expect(player.container.classList.contains('paused')).toBe(true);
    });

    it('an unprimed (remounted) container shows the "loading" token exactly while playState is "loading"', async () => {
      const player = makeSetupPlayer('load-e7h');

      await player.ready();

      const remounted = document.createElement('div');

      document.body.appendChild(remounted);
      player.container = remounted;

      const slot = deferredLoadSlot();

      wireDeferredBackend(player, [slot]);
      const loadPromise = player.load(ITEM);

      await slot.started;

      expect(player.playState()).toBe('loading');
      expect(remounted.classList.contains('loading')).toBe(true);

      slot.release();
      await loadPromise;

      expect(player.playState()).toBe('paused');
      expect(remounted.classList.contains('paused')).toBe(true);
      expect(remounted.classList.contains('loading')).toBe(false);
    });

    it('a stale load failing after a newer load started does not clobber the newer "loading" state', async () => {
      const player = makeSetupPlayer('load-e7i');

      await player.ready();

      const slotA = deferredLoadSlot();
      const slotB = deferredLoadSlot();

      wireDeferredBackend(player, [slotA, slotB]);

      const loadA = player.load(ITEM);

      await slotA.started;
      const loadB = player.load(ITEM_B);

      await slotB.started;
      expect(player.playState()).toBe('loading');

      slotA.fail(new Error('stale mount failed'));
      await expect(loadA).rejects.toThrow('stale mount failed');
      expect(player.playState()).toBe('loading');

      slotB.release();
      await loadB;
      expect(player.playState()).toBe('paused');
    });
  });
});

describe('loadingMethods — fadeIn interrupted by a newer load', () => {
  beforeEach(() => {
    MockPlayer._resetRegistry();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
  });

  it('returns the volume to the user level when a newer load supersedes the ramp', async () => {
    const player = makeSetupPlayer('load-fade-1');

    await player.ready();
    wireBackend(player, { load: async (): Promise<void> => {} });
    const volume = player as unknown as { volume: { (): number; (level: number): Promise<void> } };

    await volume.volume(80);

    const loadA = player.load(ITEM, { fadeIn: 2 });

    await vi.advanceTimersByTimeAsync(500);
    expect(volume.volume()).toBeLessThan(80);

    const loadB = player.load(ITEM_B);

    await vi.advanceTimersByTimeAsync(500);
    await Promise.all([loadA, loadB]);

    expect(volume.volume()).toBe(80);
  });

  it('uses the user level, not a partial step, as the target of the next fade', async () => {
    const player = makeSetupPlayer('load-fade-2');

    await player.ready();
    wireBackend(player, { load: async (): Promise<void> => {} });
    const volume = player as unknown as { volume: { (): number; (level: number): Promise<void> } };

    await volume.volume(80);

    const loadA = player.load(ITEM, { fadeIn: 2 });

    await vi.advanceTimersByTimeAsync(500);
    const loadB = player.load(ITEM_B, { fadeIn: 2 });

    await vi.advanceTimersByTimeAsync(3000);
    await Promise.all([loadA, loadB]);

    expect(volume.volume()).toBe(80);
  });
});

// A new file plays its own default rendition, so the last item's audio pick no
// longer describes what plays and must not survive the load.
describe('loadingMethods — a new item clears the last item\'s audio pick', () => {
  beforeEach(() => {
    MockPlayer._resetRegistry();
  });

  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
  });

  it('reports the next item\'s default audio at mediaReady', async () => {
    const player = makeSetupPlayer('load-audio-pick');

    await player.ready();

    const firstTracks = [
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

    const nextDefault = {
      id: 'b0',
      language: 'eng',
      label: 'English',
      default: true,
    };
    let tracks: AudioTrack[] = [];

    wireBackend(player, {
      load: async (url): Promise<void> => {
        tracks = url === ITEM_B.url
          ? [nextDefault, firstTracks[1]!]
          : firstTracks;
      },
      audioTracks: () => tracks,
      setAudioTrack: (): void => {},
    });

    await player.load(ITEM);
    await player.audioTrack(1);

    expect(player.audioTrack()?.track.id).toBe('a1');
    expect(player.audioTrackMode()).toBe('manual');

    let trackAtMediaReady: CurrentAudioTrackSelection | null | undefined;
    let modeAtMediaReady: AudioTrackState | undefined;

    player.on('mediaReady', () => {
      trackAtMediaReady = player.audioTrack();
      modeAtMediaReady = player.audioTrackMode();
    });

    await player.load(ITEM_B);

    expect(trackAtMediaReady).toMatchObject({ index: 0, track: { id: 'b0' } });
    expect(modeAtMediaReady).toBe('default');
    expect(player.audioTrack()?.track.id).toBe('b0');
    expect(player.audioTrackMode()).toBe('default');
  });
});
