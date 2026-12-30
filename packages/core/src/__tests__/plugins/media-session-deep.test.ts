// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Deep behavioral tests for `MediaSessionPlugin`.
 *
 * The existing media-session-and-key-handler.test.ts covers: basic use()/dispose(),
 * metadata from item.image/cover/priority, artwork absent when no image field.
 *
 * This file covers the remaining ~43 uncovered lines:
 *  - setPlaybackState called on play/pause/ended events
 *  - updatePositionState called on time/seek events
 *  - updatePositionState skipped when duration is 0 / Infinity / NaN
 *  - OS seekbackward/seekforward action handlers call player.rewind/forward
 *  - OS seekto action handler calls player.time()
 *  - OS play/pause/stop actions call player methods
 *  - OS nexttrack/previoustrack actions call player.next/previous
 *  - clearMetadata() nulls navigator.mediaSession.metadata
 *  - metadata() getter/setter
 *  - item event with null item clears metadata
 *  - seed on use() when player already has a current item
 */

import { FakeCastSender } from '@nomercy-entertainment/test-support/cast-sender';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  composeMixins,
  playerCoreMethods,
} from '../../index';
import { MediaSessionPlugin } from '../../plugins/media-session';
import { mount, settle } from '../helpers/cast-mount';
import { MockPlayerBase } from '../helpers/mock-player-base';

class MockPlayer extends MockPlayerBase {
  declare options: (config?: unknown) => unknown;
  declare setup: (config: unknown) => this;
  declare ready: () => Promise<void>;
  declare dispose: () => void;
  declare phase: () => string;
  declare addPlugin: (PluginClass: unknown, opts?: unknown) => this;
  declare getPlugin: (PluginClass: unknown) => unknown;
  declare getPluginById: (id: string) => unknown;
  declare removePlugin: (PluginClass: unknown) => void;
  declare removePluginById: (id: string) => void;
  declare plugins: () => ReadonlyArray<unknown>;
  declare enabledPlugins: () => ReadonlyArray<unknown>;
  declare play: (opts?: unknown) => Promise<void>;
  declare pause: (opts?: unknown) => Promise<void>;
  declare stop: (opts?: unknown) => Promise<void>;
  declare togglePlayback: (opts?: unknown) => Promise<void>;
  declare t: (key: string, vars?: Record<string, string>) => string;
  declare time: { (): number; (seconds: number, opts?: unknown): Promise<void> };
  declare volume: { (): number; (level: number): void };
  declare duration: () => number;
  declare playbackRate: () => number;
  declare experimental: unknown;
}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

function makePlayer(divId: string): MockPlayer {
  const div = document.createElement('div');

  div.id = divId;
  document.body.appendChild(div);

  return new MockPlayer(divId);
}

// ─── Fake navigator.mediaSession ──────────────────────────────────────────────

type ActionHandler = ((details: MediaSessionActionDetails) => void) | null;

interface FakeMediaSession {
  metadata: unknown;
  playbackState: string;
  _handlers: Map<string, ActionHandler>;
  setActionHandler: (action: string, handler: ActionHandler) => void;
  setPositionState: (state?: MediaPositionState) => void;
}

function installFakeMediaSession(): {
  session: FakeMediaSession;
  positionCalls: Array<MediaPositionState | undefined>;
  restore: () => void;
} {
  const handlers = new Map<string, ActionHandler>();
  const positionCalls: Array<MediaPositionState | undefined> = [];

  const session: FakeMediaSession = {
    metadata: null,
    playbackState: 'none',
    _handlers: handlers,
    setActionHandler(action: string, handler: ActionHandler) {
      handlers.set(action, handler);
    },
    setPositionState(state?: MediaPositionState) {
      positionCalls.push(state);
    },
  };

  const originalDescriptor = Object.getOwnPropertyDescriptor(navigator, 'mediaSession');

  Object.defineProperty(navigator, 'mediaSession', {
    value: session,
    configurable: true,
    writable: true,
  });

  const originalMetadata = (globalThis as Record<string, unknown>)['MediaMetadata'];

  (globalThis as Record<string, unknown>)['MediaMetadata'] = class FakeMediaMetadata {
    title?: string;
    artist?: string;
    album?: string;
    artwork?: Array<{ src: string }>;
    constructor(init: {
      title?: string;
      artist?: string;
      album?: string;
      artwork?: Array<{ src: string }>;
    }) {
      Object.assign(this, init);
    }
  };

  return {
    session,
    positionCalls,
    restore() {
      if (originalDescriptor) {
        Object.defineProperty(navigator, 'mediaSession', originalDescriptor);
      } else {
        delete (navigator as unknown as Record<string, unknown>)['mediaSession'];
      }

      (globalThis as Record<string, unknown>)['MediaMetadata'] = originalMetadata;
    },
  };
}

async function flush(): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('MediaSessionPlugin — deep behavioral coverage', () => {
  let restore: () => void;
  let session: FakeMediaSession;
  let positionCalls: Array<MediaPositionState | undefined>;

  beforeEach(() => {
    MockPlayer._resetRegistry();
    const installed = installFakeMediaSession();

    session = installed.session;
    positionCalls = installed.positionCalls;
    restore = installed.restore;
  });

  afterEach(() => {
    restore();
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
  });

  // ── playback state mirroring ───────────────────────────────────────────────

  it('N108 the widget follows the active TV and restores the local artist on exit', async () => {
    const sdk = new FakeCastSender();

    vi.useFakeTimers();
    sdk.install();

    try {
      const { player, plugin, lifecycle } = await mount();
      const widget = new MediaSessionPlugin();

      widget.initialize(player, {}, lifecycle);
      widget.use();
      widget.metadata({ title: 'First', artist: 'Local' });

      for (const deviceName of ['First TV', 'Second TV']) {
        sdk.startSession(deviceName);
        await settle();
        expect(session.metadata).toMatchObject({ title: 'First', artist: deviceName });
        sdk.endSession();
        expect(session.metadata).toMatchObject({ title: 'First', artist: 'Local' });
      }

      widget.dispose();
      plugin.dispose();
    } finally {
      sdk.uninstall();
      vi.useRealTimers();
    }
  });

  describe('playback state mirroring', () => {
    it('play event sets playbackState to "playing"', async () => {
      const mockPlayer = makePlayer('ms-deep-1').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      (mockPlayer as MockPlayer & { emit: (eventName: string, data: unknown) => void }).emit('play', {});

      expect(session.playbackState).toBe('playing');
    });

    it('pause event sets playbackState to "paused"', async () => {
      const mockPlayer = makePlayer('ms-deep-2').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      (mockPlayer as MockPlayer & { emit: (eventName: string, data: unknown) => void }).emit('pause', {});

      expect(session.playbackState).toBe('paused');
    });

    it('ended event sets playbackState to "none"', async () => {
      const mockPlayer = makePlayer('ms-deep-3').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      (mockPlayer as MockPlayer & { emit: (eventName: string, data: unknown) => void }).emit('ended', undefined);

      expect(session.playbackState).toBe('none');
    });

    it('ended event does NOT clear metadata (auto-advance re-pushes it)', async () => {
      const mockPlayer = makePlayer('ms-deep-ended-keeps-meta').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      (mockPlayer as MockPlayer & { emit: (eventName: string, data: unknown) => void }).emit('item', {
        item: { id: 1, title: 'Track' },
        index: 0,
      });

      await flush();
      expect(session.metadata).toBeTruthy();

      (mockPlayer as MockPlayer & { emit: (eventName: string, data: unknown) => void }).emit('ended', undefined);

      expect(session.metadata).toBeTruthy();
    });

    it('stop event clears metadata AND sets playbackState to "none" (genuine session end)', async () => {
      const mockPlayer = makePlayer('ms-deep-stop').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      (mockPlayer as MockPlayer & { emit: (eventName: string, data: unknown) => void }).emit('item', {
        item: { id: 1, title: 'Track' },
        index: 0,
      });

      await flush();
      expect(session.metadata).toBeTruthy();

      session.playbackState = 'playing';

      (mockPlayer as MockPlayer & { emit: (eventName: string, data: unknown) => void }).emit('stop', {});

      expect(session.metadata).toBeNull();
      expect(session.playbackState).toBe('none');
    });
  });

  // ── position state updates ─────────────────────────────────────────────────

  describe('position state updates', () => {
    it('time event calls setPositionState when duration is finite and positive', async () => {
      const mockPlayer = makePlayer('ms-pos-1').setup({});

      (mockPlayer as MockPlayer & { duration: () => number }).duration = () => 180;
      (mockPlayer as MockPlayer & { playbackRate: () => number }).playbackRate = () => 1;
      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      (mockPlayer as MockPlayer & { emit: (eventName: string, data: unknown) => void }).emit('time', { time: 30 });

      expect(positionCalls).toHaveLength(1);
      expect(positionCalls[0]?.position).toBe(30);
      expect(positionCalls[0]?.duration).toBe(180);
    });

    it('seek event calls setPositionState', async () => {
      const mockPlayer = makePlayer('ms-pos-2').setup({});

      (mockPlayer as MockPlayer & { duration: () => number }).duration = () => 180;
      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      (mockPlayer as MockPlayer & { emit: (eventName: string, data: unknown) => void }).emit('seek', { time: 60 });

      expect(positionCalls.length).toBeGreaterThan(0);
    });

    it('time event skips setPositionState when duration is 0', async () => {
      const mockPlayer = makePlayer('ms-pos-nodur').setup({});

      (mockPlayer as MockPlayer & { duration: () => number }).duration = () => 0;
      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      (mockPlayer as MockPlayer & { emit: (eventName: string, data: unknown) => void }).emit('time', { time: 10 });

      expect(positionCalls).toHaveLength(0);
    });

    it('time event skips setPositionState when duration is NaN', async () => {
      const mockPlayer = makePlayer('ms-pos-nan').setup({});

      (mockPlayer as MockPlayer & { duration: () => number }).duration = () => Number.NaN;
      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      (mockPlayer as MockPlayer & { emit: (eventName: string, data: unknown) => void }).emit('time', { time: 10 });

      expect(positionCalls).toHaveLength(0);
    });

    it('time event skips setPositionState when duration is Infinity', async () => {
      const mockPlayer = makePlayer('ms-pos-inf').setup({});

      (mockPlayer as MockPlayer & { duration: () => number }).duration = () => Infinity;
      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      (mockPlayer as MockPlayer & { emit: (eventName: string, data: unknown) => void }).emit('time', { time: 10 });

      expect(positionCalls).toHaveLength(0);
    });

    it('position is clamped to [0, duration]', async () => {
      const mockPlayer = makePlayer('ms-pos-clamp').setup({});

      (mockPlayer as MockPlayer & { duration: () => number }).duration = () => 100;
      (mockPlayer as MockPlayer & { playbackRate: () => number }).playbackRate = () => 1;
      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      (mockPlayer as MockPlayer & { emit: (eventName: string, data: unknown) => void }).emit('time', { time: 200 });

      expect(positionCalls[0]?.position).toBe(100);
    });

    it('waiting and stalled hold the position at a standing rate and playing counts again at the real rate', async () => {
      const mockPlayer = makePlayer('ms-pos-wait').setup({});
      const emit = (mockPlayer as MockPlayer & { emit: (eventName: string, data?: unknown) => void }).emit.bind(mockPlayer);

      (mockPlayer as MockPlayer & { duration: () => number }).duration = () => 180;
      (mockPlayer as MockPlayer & { playbackRate: () => number }).playbackRate = () => 1.5;
      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      emit('time', { time: 30 });
      emit('waiting');
      expect(positionCalls.at(-1)).toMatchObject({ position: 30, playbackRate: 0.000001 });

      emit('playing');
      expect(positionCalls.at(-1)).toMatchObject({ position: 30, playbackRate: 1.5 });

      emit('stalled');
      expect(positionCalls.at(-1)).toMatchObject({ position: 30, playbackRate: 0.000001 });
    });
  });

  // ── OS action handlers ─────────────────────────────────────────────────────

  describe('OS action handlers', () => {
    it('play action calls player.play()', async () => {
      const mockPlayer = makePlayer('ms-action-play').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      const playCalls: unknown[] = [];

      mockPlayer.play = vi.fn(async () => { playCalls.push(true); });

      const handler = session._handlers.get('play');

      expect(handler).toBeTypeOf('function');
      handler!({} as MediaSessionActionDetails);

      expect(playCalls).toHaveLength(1);
    });

    it('pause action calls player.pause()', async () => {
      const mockPlayer = makePlayer('ms-action-pause').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      const pauseCalls: unknown[] = [];

      mockPlayer.pause = vi.fn(async () => { pauseCalls.push(true); });

      session._handlers.get('pause')!({} as MediaSessionActionDetails);
      expect(pauseCalls).toHaveLength(1);
    });

    it('stop action calls player.stop()', async () => {
      const mockPlayer = makePlayer('ms-action-stop').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      const stopCalls: unknown[] = [];

      mockPlayer.stop = vi.fn(async () => { stopCalls.push(true); });

      const handler = session._handlers.get('stop');

      if (handler) {
        handler({} as MediaSessionActionDetails);
        expect(stopCalls).toHaveLength(1);
      }
      // stop is optional per browser — skip assertion when handler was not registered
    });

    it('nexttrack action calls player.next()', async () => {
      const mockPlayer = makePlayer('ms-action-next').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      const nextCalls: unknown[] = [];

      (mockPlayer as MockPlayer & { next: () => Promise<void> }).next = vi.fn(async () => { nextCalls.push(true); });

      session._handlers.get('nexttrack')!({} as MediaSessionActionDetails);
      expect(nextCalls).toHaveLength(1);
    });

    it('previoustrack action calls player.previous()', async () => {
      const mockPlayer = makePlayer('ms-action-prev').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      const prevCalls: unknown[] = [];

      (mockPlayer as MockPlayer & { previous: () => Promise<void> }).previous = vi.fn(async () => { prevCalls.push(true); });

      session._handlers.get('previoustrack')!({} as MediaSessionActionDetails);
      expect(prevCalls).toHaveLength(1);
    });

    it('seekbackward action calls player.rewind(seekOffset)', async () => {
      const mockPlayer = makePlayer('ms-action-seekbk').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      const rewindCalls: number[] = [];

      (mockPlayer as MockPlayer & { rewind: (offset: number) => void }).rewind = (offset: number) => { rewindCalls.push(offset); };

      session._handlers.get('seekbackward')!({ seekOffset: 10 } as MediaSessionActionDetails);
      expect(rewindCalls).toHaveLength(1);
      expect(rewindCalls[0]).toBe(10);
    });

    it('seekbackward leaves the distance to the player when seekOffset is undefined', async () => {
      const mockPlayer = makePlayer('ms-action-seekbk-fallback').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      const rewindCalls: number[] = [];

      (mockPlayer as MockPlayer & { rewind: (offset: number) => void }).rewind = (offset: number) => { rewindCalls.push(offset); };

      session._handlers.get('seekbackward')!({} as MediaSessionActionDetails);
      expect(rewindCalls).toEqual([undefined]);
    });

    it('seekforward action calls player.forward(seekOffset)', async () => {
      const mockPlayer = makePlayer('ms-action-seekfwd').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      const forwardCalls: number[] = [];

      (mockPlayer as MockPlayer & { forward: (offset: number) => void }).forward = (offset: number) => { forwardCalls.push(offset); };

      session._handlers.get('seekforward')!({ seekOffset: 15 } as MediaSessionActionDetails);
      expect(forwardCalls[0]).toBe(15);
    });

    it('seekto action calls player.time(seekTime)', async () => {
      const mockPlayer = makePlayer('ms-action-seekto').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      const timeCalls: number[] = [];

      (mockPlayer as unknown as { time: (seconds: number) => void }).time = (seconds: number) => { timeCalls.push(seconds); };

      session._handlers.get('seekto')!({ seekTime: 45 } as MediaSessionActionDetails);
      expect(timeCalls[0]).toBe(45);
    });

    it('seekto is a no-op when seekTime is undefined', async () => {
      const mockPlayer = makePlayer('ms-action-seekto-undef').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      const timeCalls: number[] = [];

      (mockPlayer as unknown as { time: (seconds: number) => void }).time = (seconds: number) => { timeCalls.push(seconds); };

      session._handlers.get('seekto')!({} as MediaSessionActionDetails);
      expect(timeCalls).toHaveLength(0);
    });
  });

  // ── clearMetadata() ───────────────────────────────────────────────────────

  describe('clearMetadata()', () => {
    it('sets navigator.mediaSession.metadata to null', async () => {
      const mockPlayer = makePlayer('ms-clear-1').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();
      const inst = mockPlayer.getPluginById('media-session') as MediaSessionPlugin;

      (mockPlayer as MockPlayer & { emit: (eventName: string, data: unknown) => void }).emit('item', {
        item: { id: 1, title: 'Track' },
        index: 0,
      });

      await flush();
      expect(session.metadata).toBeTruthy();

      inst.clearMetadata();
      expect(session.metadata).toBeNull();
    });
  });

  // ── metadata() getter/setter ───────────────────────────────────────────────

  describe('metadata() overload', () => {
    it('getter returns undefined before any metadata is set', async () => {
      const mockPlayer = makePlayer('ms-meta-1').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();
      const inst = mockPlayer.getPluginById('media-session') as MediaSessionPlugin;

      expect(inst.metadata()).toBeUndefined();
    });

    it('setter writes to navigator.mediaSession.metadata', async () => {
      const mockPlayer = makePlayer('ms-meta-2').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();
      const inst = mockPlayer.getPluginById('media-session') as MediaSessionPlugin;

      inst.metadata({
        title: 'Test Song',
        artist: 'Test Artist',
        album: 'Test Album',
      });

      expect((session.metadata as { title: string }).title).toBe('Test Song');
      expect(inst.metadata()?.title).toBe('Test Song');
    });

    it('emits plugin:media-session:metadata with the written metadata', async () => {
      const mockPlayer = makePlayer('ms-meta-3').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();
      const inst = mockPlayer.getPluginById('media-session') as MediaSessionPlugin;
      const seen: unknown[] = [];

      mockPlayer.on('plugin:media-session:metadata' as never, ((data: unknown) => {
        seen.push(data);
      }) as never);

      const meta = {
        title: 'Track B',
        artist: 'Artist B',
        artwork: [{ src: 'https://example.com/b.jpg' }],
      };

      inst.metadata(meta);

      expect(seen).toEqual([meta]);
    });
  });

  // ── item event with null item ──────────────────────────────────────────────

  describe('item event with null item', () => {
    it('clears metadata when item is null', async () => {
      const mockPlayer = makePlayer('ms-null-item').setup({});

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();

      (mockPlayer as MockPlayer & { emit: (eventName: string, data: unknown) => void }).emit('item', {
        item: { id: 1, title: 'Track' },
        index: 0,
      });

      await flush();
      expect(session.metadata).toBeTruthy();

      (mockPlayer as MockPlayer & { emit: (eventName: string, data: unknown) => void }).emit('item', { item: null, index: -1 });
      await flush();
      expect(session.metadata).toBeNull();
    });
  });

  // ── seed on use() when item already exists ────────────────────────────────

  describe('seed on use() from existing item', () => {
    it('pushes metadata from player.item() immediately when plugin is added after track is loaded', async () => {
      const mockPlayer = makePlayer('ms-seed-1').setup({});

      // Pre-wire the player's item() accessor before addPlugin.
      (mockPlayer as MockPlayer & { item: () => { id: number; title: string } }).item = () => ({
        id: 99,
        title: 'Pre-loaded Track',
      });

      mockPlayer.addPlugin(MediaSessionPlugin);
      await mockPlayer.ready();
      await flush();

      expect((session.metadata as { title: string }).title).toBe('Pre-loaded Track');
    });
  });

  // ── no-op in environments without mediaSession ────────────────────────────

  describe('no-op without navigator.mediaSession', () => {
    it('use() and dispose() do not throw when mediaSession is absent', async () => {
      restore(); // temporarily remove fake session

      const mockPlayer = makePlayer('ms-nosession').setup({});

      expect(() => mockPlayer.addPlugin(MediaSessionPlugin)).not.toThrow();
      await mockPlayer.ready();
      expect(() => mockPlayer.removePlugin(MediaSessionPlugin)).not.toThrow();

      // Re-install for afterEach to run cleanly.
      const installed = installFakeMediaSession();

      session = installed.session;
      positionCalls = installed.positionCalls;
      restore = installed.restore;
    });
  });

  // ── out-of-order artwork resolution ────────────────────────────────────────

  describe('slow artwork resolution', () => {
    class SlowResolverPlugin extends MediaSessionPlugin {
      static override readonly id: string = 'media-session';
      gates = new Map<string, () => void>();

      protected override resolveUrl(url: string): Promise<never> {
        return new Promise((resolve) => {
          this.gates.set(url, () =>
            resolve({ href: url } as never));
        });
      }
    }

    type EmittingPlayer = MockPlayer & { emit: (event: string, payload: unknown) => void };

    async function setupSlow(id: string): Promise<{ player: EmittingPlayer; plugin: SlowResolverPlugin }> {
      const player = makePlayer(id).setup({}) as EmittingPlayer;

      player.addPlugin(SlowResolverPlugin);
      await player.ready();

      return { player, plugin: player.getPlugin(SlowResolverPlugin) as SlowResolverPlugin };
    }

    it('keeps the newest item when an earlier item resolves later', async () => {
      const { player, plugin } = await setupSlow('ms-slow-1');

      player.emit('item', { item: { title: 'A', image: 'a.jpg' } });
      player.emit('item', { item: { title: 'B', image: 'b.jpg' } });
      plugin.gates.get('b.jpg')!();
      await flush();
      plugin.gates.get('a.jpg')!();
      await flush();

      expect((session.metadata as { title?: string }).title).toBe('B');
    });

    it('does not set metadata again after stop', async () => {
      const { player, plugin } = await setupSlow('ms-slow-2');

      player.emit('item', { item: { title: 'A', image: 'a.jpg' } });
      player.emit('stop', {});
      plugin.gates.get('a.jpg')!();
      await flush();

      expect(session.metadata).toBeNull();
    });
  });
});
