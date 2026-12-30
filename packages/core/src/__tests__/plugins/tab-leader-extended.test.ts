// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Extended coverage for `TabLeaderPlugin` — targets the uncovered functions:
 *  - requestLock() — returns existing pending promise when already pending
 *  - requestLock() — emits 'unsupported' when locks API is absent
 *  - requestLock() — calls navigator.locks.request and sets _isLeader
 *  - releaseLock() — leader-released emit + mute action
 *  - releaseLock() — no-op when not leader and no _release
 *  - getLockKey() — default key
 *  - dispose() delegates to releaseLock()
 */

import type { TabLeaderOptions } from '../../plugins/tab-leader';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LifecycleRegistry } from '../../adapters/lifecycle-registry/default';
import {
  composeMixins,
  playerCoreMethods,
} from '../../index';
import { TabLeaderPlugin } from '../../plugins/tab-leader';
import { MockPlayerBase } from '../helpers/mock-player-base';

class MockPlayer extends MockPlayerBase {
  declare setup: (config: any) => this;
  declare ready: () => Promise<void>;
  declare dispose: () => void;
  declare addPlugin: (PluginClass: any, opts?: any) => this;
  declare getPlugin: (PluginClass: any) => any;
  declare pause: (opts?: any) => Promise<void>;
  declare mute: () => void;
}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

function makePlayer(divId: string): MockPlayer {
  const div = document.createElement('div');

  div.id = divId;
  document.body.appendChild(div);
  const mockPlayer = new MockPlayer(divId);

  (mockPlayer as any).pause = vi.fn().mockResolvedValue(undefined);
  (mockPlayer as any).mute = vi.fn();

  return mockPlayer;
}

/** Every plugin a test made; disposed after the test so no tab group outlives it. */
const madePlugins: TabLeaderPlugin[] = [];

function makePlugin(player: MockPlayer, opts?: TabLeaderOptions): TabLeaderPlugin {
  const plugin = new TabLeaderPlugin();

  plugin.initialize(player as any, opts ?? {}, new LifecycleRegistry());
  madePlugins.push(plugin);

  return plugin;
}

interface LocksStub {
  request: (key: string, opts: { signal?: AbortSignal }, cb: (lock: unknown) => Promise<void>) => Promise<void>;
}

const originalLocksDescriptor = Object.getOwnPropertyDescriptor(navigator, 'locks');

function stubLocks(fn: LocksStub): void {
  Object.defineProperty(navigator, 'locks', {
    configurable: true,
    get: () => fn,
  });
}

function removeLocks(): void {
  Object.defineProperty(navigator, 'locks', {
    configurable: true,
    get: () => undefined,
  });
}

function restoreLocks(): void {
  if (originalLocksDescriptor) {
    Object.defineProperty(navigator, 'locks', originalLocksDescriptor);
  } else {
    removeLocks();
  }
}

describe('TabLeaderPlugin extended', () => {
  beforeEach(() => {
    MockPlayer._resetRegistry();
  });

  afterEach(() => {
    madePlugins.splice(0).forEach((plugin) => plugin.dispose());
    MockPlayer._resetRegistry();
    restoreLocks();
    document.body.innerHTML = '';
  });

  describe('requestLock() — unsupported environment', () => {
    it('emits unsupported and resolves when navigator.locks is absent', async () => {
      removeLocks();
      const mockPlayer = makePlayer('tl-1');
      const plugin = makePlugin(mockPlayer);
      const events: string[] = [];

      mockPlayer.on('plugin:tab-leader:unsupported' as any, () =>
        events.push('unsupported'));

      const result = await plugin.requestLock();

      expect(result).toBeUndefined();
      expect(events).toContain('unsupported');
    });
  });

  describe('requestLock() — Web Locks available', () => {
    it('returns the existing pending promise when called while already pending', () => {
      // Create a lock that we can control manually via _release
      let innerRelease!: () => void;
      const lockRequest = vi.fn((_key: string, _opts: { signal?: AbortSignal }, cb: (lock: unknown) => Promise<void>) => {
        // Simulate the lock being granted: cb runs immediately, its inner promise
        // only resolves when _release() is called later.
        const inner = new Promise<void>((res) => { innerRelease = res; });

        void cb({});

        return inner;
      });

      stubLocks({ request: lockRequest });
      const mockPlayer = makePlayer('tl-2');
      const plugin = makePlugin(mockPlayer);

      const p1 = plugin.requestLock();
      const p2 = plugin.requestLock();

      expect(p1).toBe(p2);

      // Clean up — let the inner promise settle so no dangling timers.
      innerRelease?.();
    });

    it('sets _isLeader to true and emits leader-acquired when lock granted', async () => {
      let innerRelease!: () => void;
      const lockRequest = vi.fn((_key: string, _opts: { signal?: AbortSignal }, cb: (lock: unknown) => Promise<void>) => {
        // Holds the lock open until innerRelease() is called below; the
        // promise object itself is never read, only its release callback.
        void new Promise<void>((res) => { innerRelease = res; });
        // cb is called synchronously — sets _isLeader inside it
        const cbResult = cb({});

        // Resolve the outer locks.request promise immediately after cb returns
        void cbResult;
        // The outer locks.request resolves when cb's returned promise resolves.
        // We simulate immediate resolution so requestLock()'s .then() fires.
        innerRelease();

        return Promise.resolve();
      });

      stubLocks({ request: lockRequest });
      const mockPlayer = makePlayer('tl-3');
      const plugin = makePlugin(mockPlayer);
      const events: string[] = [];

      mockPlayer.on('plugin:tab-leader:leader-acquired' as any, () =>
        events.push('acquired'));

      await plugin.requestLock();

      expect(plugin.isLeader()).toBe(true);
      expect(events).toContain('acquired');
    });

    it('clears _pending to null after lock resolves', async () => {
      const lockRequest = vi.fn((_key: string, _opts: { signal?: AbortSignal }, cb: (lock: unknown) => Promise<void>) => {
        void cb({});

        return Promise.resolve();
      });

      stubLocks({ request: lockRequest });
      const mockPlayer = makePlayer('tl-4');
      const plugin = makePlugin(mockPlayer);

      await plugin.requestLock();

      expect((plugin as any)._pending).toBeNull();
    });

    it('clears _pending to null when lock.request rejects', async () => {
      const lockRequest = vi.fn(() => Promise.reject(new Error('lock failed')));

      stubLocks({ request: lockRequest });
      const mockPlayer = makePlayer('tl-5');
      const plugin = makePlugin(mockPlayer);

      await plugin.requestLock();

      expect((plugin as any)._pending).toBeNull();
    });
  });

  describe('releaseLock()', () => {
    it('is a no-op when not leader and no _release', () => {
      removeLocks();
      const mockPlayer = makePlayer('tl-7');
      const plugin = makePlugin(mockPlayer);

      expect(() => plugin.releaseLock()).not.toThrow();
    });

    it('emits leader-released and calls pause (onLost: "pause" default)', () => {
      removeLocks();
      const mockPlayer = makePlayer('tl-8');
      const plugin = makePlugin(mockPlayer, { onLost: 'pause' });

      const events: string[] = [];

      mockPlayer.on('plugin:tab-leader:leader-released' as any, () =>
        events.push('released'));

      (plugin as any)._isLeader = true;
      (plugin as any)._release = (): void => {};

      plugin.releaseLock();

      expect(events).toContain('released');
      expect((mockPlayer as any).pause).toHaveBeenCalled();
    });

    it('calls mute when onLost is "mute"', () => {
      removeLocks();
      const mockPlayer = makePlayer('tl-9');
      const plugin = makePlugin(mockPlayer, { onLost: 'mute' });

      (plugin as any)._isLeader = true;
      (plugin as any)._release = (): void => {};

      plugin.releaseLock();

      expect((mockPlayer as any).mute).toHaveBeenCalled();
      expect((mockPlayer as any).pause).not.toHaveBeenCalled();
    });

    it('does not emit leader-released when _isLeader was false but _release exists', () => {
      removeLocks();
      const mockPlayer = makePlayer('tl-10');
      const plugin = makePlugin(mockPlayer);
      const events: string[] = [];

      mockPlayer.on('plugin:tab-leader:leader-released' as any, () =>
        events.push('released'));

      (plugin as any)._isLeader = false;
      (plugin as any)._release = (): void => {};

      plugin.releaseLock();

      expect(events).not.toContain('released');
    });

    it('swallows errors thrown by the release function', () => {
      removeLocks();
      const mockPlayer = makePlayer('tl-11');
      const plugin = makePlugin(mockPlayer);

      (plugin as any)._isLeader = true;
      (plugin as any)._release = (): void => { throw new Error('oops'); };

      expect(() => plugin.releaseLock()).not.toThrow();
    });
  });

  describe('dispose()', () => {
    it('calls releaseLock() on dispose', () => {
      removeLocks();
      const mockPlayer = makePlayer('tl-13');
      const plugin = makePlugin(mockPlayer);
      const releaseSpy = vi.spyOn(plugin, 'releaseLock');

      plugin.dispose();
      expect(releaseSpy).toHaveBeenCalled();
    });
  });

  describe('requestLock() — abort on dispose while queued', () => {
    it('aborts the AbortSignal passed to navigator.locks.request() when disposed before the lock is granted', () => {
      let capturedSignal: AbortSignal | undefined;
      const lockRequest = vi.fn((_key: string, opts: { signal?: AbortSignal }, _cb: (lock: unknown) => Promise<void>) => {
        capturedSignal = opts.signal;

        return new Promise<void>(() => {});
      });

      Object.defineProperty(navigator, 'locks', {
        configurable: true,
        get: () => ({ request: lockRequest }),
      });

      const mockPlayer = makePlayer('tl-16');
      const plugin = makePlugin(mockPlayer);

      void plugin.requestLock();

      expect(capturedSignal).toBeInstanceOf(AbortSignal);
      expect(capturedSignal?.aborted).toBe(false);
      expect(plugin.isLeader()).toBe(false);

      plugin.dispose();

      expect(capturedSignal?.aborted).toBe(true);
    });
  });

  describe('getLockKey()', () => {
    it('returns default key when no getLockKey opt given', () => {
      removeLocks();
      const mockPlayer = makePlayer('tl-14');
      const plugin = makePlugin(mockPlayer);

      expect((plugin as any).getLockKey()).toBe('nomercy-player-leader');
    });

    it.each([{ lockKey: 'custom-key' }, { getLockKey: () => 'custom-key' }])('returns the configured key from %o', (options) => {
      removeLocks();
      const mockPlayer = makePlayer('tl-15');
      const plugin = makePlugin(mockPlayer, options);

      expect((plugin as any).getLockKey()).toBe('custom-key');
    });
  });

  describe('two tabs on one origin', () => {
    interface Holder { reject: (reason: unknown) => void; resolve: () => void }

    /** The events of one real `play()`: the guard, the play, then the media element's own play without a source. */
    function playLike(player: MockPlayer, source?: string): void {
      const emitter = player as any;

      emitter.emit('beforePlay', { data: { source } });
      emitter.emit('play', { source });
      emitter.emit('play', undefined);
    }

    /** Minimal Web Locks model: one holder, a FIFO queue, `steal` and `signal` support. */
    function stubLockManager(): void {
      let holder: Holder | null = null;
      const queue: Array<() => void> = [];

      const grant = (callback: (lock: unknown) => Promise<void>): Promise<void> => new Promise<void>((resolve, reject) => {
        holder = { resolve, reject };

        callback({}).then(() => {
          holder = null;
          queue.shift()?.();
          resolve();
        }, reject);
      });

      stubLocks({
        request: (_key, opts: { signal?: AbortSignal; steal?: boolean }, callback) => {
          if (opts.steal) {
            holder?.reject(new DOMException('stolen', 'AbortError'));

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
        },
      });
    }

    it('pauses a play that starts in a tab that is not the leader', async () => {
      stubLockManager();
      const leaderPlugin = makePlugin(makePlayer('tl-two-1a'), { scope: 'tab-a' });
      const otherPlayer = makePlayer('tl-two-1b');
      const otherPlugin = makePlugin(otherPlayer, { scope: 'tab-b' });

      leaderPlugin.use();
      otherPlugin.use();
      await Promise.resolve();

      (otherPlayer as any).emit('play', {});

      expect(leaderPlugin.isLeader()).toBe(true);
      expect(otherPlugin.isLeader()).toBe(false);
      expect(otherPlayer.pause).toHaveBeenCalled();
    });

    it('lets the tab that becomes visible take over and pauses the old leader', async () => {
      stubLockManager();
      const leaderPlayer = makePlayer('tl-two-2a');
      const leaderPlugin = makePlugin(leaderPlayer, { scope: 'tab-a' });
      const otherPlugin = makePlugin(makePlayer('tl-two-2b'), { scope: 'tab-b', handoffOnVisible: true });

      leaderPlugin.use();
      otherPlugin.use();
      await Promise.resolve();

      document.dispatchEvent(new Event('visibilitychange'));
      await new Promise<void>((resolve) => setTimeout(resolve, 0));

      expect(otherPlugin.isLeader()).toBe(true);
      expect(leaderPlugin.isLeader()).toBe(false);
      expect(leaderPlayer.pause).toHaveBeenCalled();
    });

    it('lets two players in one tab lead together', async () => {
      stubLockManager();
      const musicPlugin = makePlugin(makePlayer('tl-two-3a'));
      const videoPlayer = makePlayer('tl-two-3b');
      const videoPlugin = makePlugin(videoPlayer);

      musicPlugin.use();
      videoPlugin.use();
      await Promise.resolve();

      (videoPlayer as any).emit('play', {});

      expect(musicPlugin.isLeader()).toBe(true);
      expect(videoPlugin.isLeader()).toBe(true);
      expect(videoPlayer.pause).not.toHaveBeenCalled();
    });

    it('keeps the lock in the tab when one of its two players is disposed', async () => {
      stubLockManager();
      const musicPlugin = makePlugin(makePlayer('tl-two-4a'));
      const videoPlugin = makePlugin(makePlayer('tl-two-4b'));
      const otherTabPlugin = makePlugin(makePlayer('tl-two-4c'), { scope: 'tab-b' });

      musicPlugin.use();
      videoPlugin.use();
      otherTabPlugin.use();
      await Promise.resolve();

      musicPlugin.dispose();
      await new Promise<void>((resolve) => setTimeout(resolve, 0));

      expect(videoPlugin.isLeader()).toBe(true);
      expect(otherTabPlugin.isLeader()).toBe(false);

      videoPlugin.dispose();
      await new Promise<void>((resolve) => setTimeout(resolve, 0));

      expect(otherTabPlugin.isLeader()).toBe(true);
    });

    it('takes over on play with takeOverOnPlay and pauses every player of the old tab', async () => {
      stubLockManager();
      const musicPlayer = makePlayer('tl-two-5a');
      const videoPlayer = makePlayer('tl-two-5b');
      const musicPlugin = makePlugin(musicPlayer, { scope: 'tab-a', takeOverOnPlay: true });
      const videoPlugin = makePlugin(videoPlayer, { scope: 'tab-a', takeOverOnPlay: true });
      const otherPlayer = makePlayer('tl-two-5c');
      const otherPlugin = makePlugin(otherPlayer, { scope: 'tab-b', takeOverOnPlay: true });

      musicPlugin.use();
      videoPlugin.use();
      otherPlugin.use();
      await Promise.resolve();

      playLike(otherPlayer);
      await new Promise<void>((resolve) => setTimeout(resolve, 0));

      expect(otherPlugin.isLeader()).toBe(true);
      expect(otherPlayer.pause).not.toHaveBeenCalled();
      expect(musicPlugin.isLeader()).toBe(false);
      expect(videoPlugin.isLeader()).toBe(false);
      expect(musicPlayer.pause).toHaveBeenCalled();
      expect(videoPlayer.pause).toHaveBeenCalled();
    });

    it('pauses the old tab as a remote action, so a sync plugin does not send it on', async () => {
      stubLockManager();
      const oldPlayer = makePlayer('tl-two-6a');
      const oldPlugin = makePlugin(oldPlayer, { scope: 'tab-a' });
      const newPlugin = makePlugin(makePlayer('tl-two-6b'), { scope: 'tab-b' });

      oldPlugin.use();
      newPlugin.use();
      await Promise.resolve();

      void newPlugin.takeOver();
      await new Promise<void>((resolve) => setTimeout(resolve, 0));

      expect(newPlugin.isLeader()).toBe(true);
      expect(oldPlayer.pause).toHaveBeenCalledWith({ source: 'remote' });
    });

    it('does not take over on a remote play, and pauses it', async () => {
      stubLockManager();
      const leaderPlugin = makePlugin(makePlayer('tl-two-7a'), { scope: 'tab-a', takeOverOnPlay: true });
      const otherPlayer = makePlayer('tl-two-7b');
      const otherPlugin = makePlugin(otherPlayer, { scope: 'tab-b', takeOverOnPlay: true });

      leaderPlugin.use();
      otherPlugin.use();
      await Promise.resolve();

      playLike(otherPlayer, 'remote');
      await new Promise<void>((resolve) => setTimeout(resolve, 0));

      expect(leaderPlugin.isLeader()).toBe(true);
      expect(otherPlugin.isLeader()).toBe(false);
      expect(otherPlayer.pause).toHaveBeenCalledWith({ source: 'remote' });
    });

    it('gives the lock back to the old tab when the tab that took over is gone', async () => {
      stubLockManager();
      const oldPlugin = makePlugin(makePlayer('tl-two-8a'), { scope: 'tab-a' });
      const newPlugin = makePlugin(makePlayer('tl-two-8b'), { scope: 'tab-b' });

      oldPlugin.use();
      newPlugin.use();
      await Promise.resolve();

      void newPlugin.takeOver();
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      newPlugin.dispose();
      await new Promise<void>((resolve) => setTimeout(resolve, 0));

      expect(oldPlugin.isLeader()).toBe(true);
    });
  });
});
