// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  ActionSource,
  BaseEventMap,
  BeforeEvent,
  IPlayer,
} from '../../types';
import { Plugin } from '../../core/plugin';
import { ACTION_SOURCE } from '../../types/player';

/** Options for {@link TabLeaderPlugin}. */
export interface TabLeaderOptions {
  /**
   * What to do when this tab loses leadership (another tab takes over).
   *
   * - `'pause'` — calls `player.pause()`. Default.
   * - `'mute'` — calls `player.mute()` so audio is silenced but playback
   *   continues (useful for background tabs that should keep buffering).
   */
  onLost?: 'pause' | 'mute';

  /**
   * When `true`, the tab attempts to reclaim leadership whenever it becomes
   * visible (via `document.visibilitychange`). Default `true`.
   */
  handoffOnVisible?: boolean;

  /**
   * Override the lock key used for the Web Locks API election. The default
   * key (`'nomercy-player-leader'`) is shared across all instances on the
   * same origin — one tab plays at a time globally.
   *
   * Provide a function that returns a per-player or per-session key to scope
   * leadership to a specific player or content item.
   */
  getLockKey?: () => string;
  lockKey?: string;

  /** `true`: a `play` in a tab that is not the leader takes the lock. `false` (default): that `play` gets `onLost`. */
  takeOverOnPlay?: boolean;

  /** Players in one tab with the same scope and lock key lead and lose together. Default: one scope per tab. */
  scope?: string;
}

/** Events emitted by {@link TabLeaderPlugin}. */
export interface TabLeaderEvents {
  /**
   * Fired when this tab successfully acquires the leader lock and is now the
   * only tab allowed to play.
   */
  'leader-acquired': void;

  /**
   * Fired when this tab releases the lock — either via `releaseLock()` / `dispose()`,
   * or via the `visibilitychange` handoff path.
   */
  'leader-released': void;

  /**
   * Fired when the Web Locks API is not available in the current environment.
   * The plugin is a no-op in those environments — it does not enforce
   * single-tab playback.
   */
  unsupported: void;

  [key: string]: unknown;
}

const DEFAULT_LOCK_KEY = 'nomercy-player-leader';
const DEFAULT_SCOPE = 'tab';

/** What a group needs from each of its members. */
interface TabLeaderMember {
  holdsLock: () => boolean;
  groupAcquired: () => void;
  groupLost: () => void;
}

/** The players of this tab that share one scope and lock key. */
interface TabLeaderGroup {
  members: Set<TabLeaderMember>;
  /** A member is taking the lock from another tab right now. */
  takingOver: boolean;
}

const groups = new Map<string, TabLeaderGroup>();

function groupLeads(group: TabLeaderGroup): boolean {
  return [...group.members].some((member) => member.holdsLock());
}

/**
 * Single-tab playback enforcer using the Web Locks API. Only one tab on the
 * same origin holds the named lock at a time. When a second tab calls
 * `requestLock()`, it queues behind the current holder; the browser hands the
 * lock over the moment the first tab releases it or is closed.
 *
 * **How it works:**
 * 1. On `use()`, the plugin calls `navigator.locks.request(key, callback)`.
 * 2. The browser gives the lock to the first requester. The callback resolves a
 *    manually-controlled promise so the plugin can release on demand.
 * 3. Non-leader tabs wait. When the leader tab closes or calls `releaseLock()`,
 *    the next queued tab's callback fires and it emits `leader-acquired`.
 *
 * **Environment support:** Web Locks (Safari 15.4+, Chrome 69+, Firefox 96+).
 * In environments without `navigator.locks` the plugin emits `unsupported` and
 * becomes a no-op — playback is unaffected.
 *
 * **Lock key scoping:** the default lock key is global to the origin. Pass
 * `opts.getLockKey` to scope it to a specific player, content item, or session:
 * ```ts
 * player.addPlugin(TabLeaderPlugin, {
 *   getLockKey: () => `nomercy-leader-${serverId}`,
 * });
 * ```
 *
 * **Typical usage:**
 * ```ts
 * const leader = player.getPlugin(TabLeaderPlugin);
 * if (leader.isLeader()) {
 *   // safe to play
 * }
 * player.on('plugin:tab-leader:leader-released', () => player.pause());
 * ```
 */
export class TabLeaderPlugin<P extends IPlayer<BaseEventMap> = IPlayer> extends Plugin<P, TabLeaderOptions, TabLeaderEvents> {
  static override readonly id: string = 'tab-leader';
  static override readonly version: string = '2.0.0';
  static override readonly description: string = 'Web Locks-based cross-tab leader election so only one tab plays at a time';

  private _isLeader: boolean = false;
  /** Resolves the held-lock callback so the lock auto-releases when called. */
  private _release: (() => void) | null = null;
  /** Outstanding acquire promise — guards against duplicate election calls. */
  private _pending: Promise<void> | null = null;
  /** Aborts a still-queued (not yet granted) lock request on release/dispose. */
  private _abortController: AbortController | null = null;

  /**
   * Checks for Web Locks support and initiates the leader-lock request.
   * Emits `plugin:tab-leader:unsupported` and returns silently in environments
   * that do not support `navigator.locks`.
   */
  override use(): void {
    if (!this._supported()) {
      this.emit('unsupported' as keyof TabLeaderEvents);

      return;
    }

    if (typeof document !== 'undefined') {
      this.listen(document, 'visibilitychange', () => {
        if (document.visibilityState === 'visible' && (this.opts?.handoffOnVisible !== false)) {
          void this.takeOver();
        }
      });
    }

    this._group().members.add(this._member);

    // `beforePlay` only: the media element's own `play` carries no source, so a remote one looks like a user's.
    this.on('beforePlay' as keyof BaseEventMap, ((event: BeforeEvent<{ source?: ActionSource }>) => {
      if (this.opts?.takeOverOnPlay === true && event.data.source !== ACTION_SOURCE.REMOTE) {
        void this.takeOver();
      }
    }) as never);

    this.on('play' as keyof BaseEventMap, (() => {
      if (!this.isLeader() && !this._group().takingOver) {
        this._applyLost();
      }
    }) as never);

    void this.requestLock();
  }

  /**
   * Voluntarily releases the leader lock so another waiting tab can take over.
   * Web Locks auto-release on page close, so this is a courtesy call — useful
   * when you want to hand off immediately (e.g. the user navigates away within
   * a SPA without unloading the page).
   */
  override dispose(): void {
    this.releaseLock();
    this._leaveGroup();
  }

  /** Returns `true` when this tab currently holds the leader lock. */
  isLeader(): boolean {
    return this._isLeader || groupLeads(this._group());
  }

  /**
   * Request the leader lock. The returned promise stays pending while this
   * tab holds the lock and resolves only once the lock is released, not when
   * leadership is first acquired. Listen for `plugin:tab-leader:leader-acquired`
   * to know when the grant happens.
   *
   * Calling `requestLock()` while an election is already in progress returns
   * the existing pending promise rather than starting a second election.
   *
   * Emits `plugin:tab-leader:leader-acquired` when the lock is granted.
   * No-ops and resolves immediately in environments without Web Locks support.
   */
  requestLock(): Promise<void> {
    if (!this._supported()) {
      this.emit('unsupported' as keyof TabLeaderEvents);

      return Promise.resolve();
    }

    if (this._pending)
      return this._pending;

    return this._acquire(false);
  }

  /** Queue for the lock, or with `steal` take it from the current holder. */
  private _acquire(steal: boolean): Promise<void> {
    const key = this.getLockKey();
    const locks = navigator.locks!;
    const controller = new AbortController();

    this._abortController = controller;
    let granted = false;

    const pending: Promise<void> = locks.request(key, steal
      ? { steal: true }
      : { signal: controller.signal }, () => {
      granted = true;
      this._abortController = null;
      const group = this._group();
      const ledBefore = groupLeads(group);

      group.takingOver = false;
      this._isLeader = true;
      this.emit('leader-acquired' as keyof TabLeaderEvents);

      if (!ledBefore) {
        this._tellOthers((member) => member.groupAcquired());
      }

      return new Promise<void>((resolve) => {
        this._release = resolve;
      });
    }).then(
      () => {
        if (this._pending === pending) {
          this._pending = null;
        }
      },
      (_err) => {
        if (this._pending === pending) {
          this._pending = null;
          this._abortController = null;
        }

        if (steal && !granted) {
          this._group().takingOver = false;
        }

        // A granted lock that rejects was stolen by another tab.
        if (granted && this._isLeader) {
          this._isLeader = false;
          this._release = null;
          this.emit('leader-released' as keyof TabLeaderEvents);
          this._applyLost();
          this._tellOthers((member) => member.groupLost());
          // Wait in line again, so this tab leads once the tab that took over is gone.
          void this._acquire(false);
        }
      },
    );

    this._pending = pending;

    return pending;
  }

  /** Take the lock from the tab that leads now; one player takes it for every player of its tab. */
  takeOver(): Promise<void> {
    if (!this._supported())
      return Promise.resolve();

    const group = this._group();

    if (this.isLeader() || group.takingOver)
      return Promise.resolve();

    group.takingOver = true;

    this._abortController?.abort();
    this._abortController = null;
    this._pending = null;

    return this._acquire(true);
  }

  /** This plugin as its group sees it. */
  private readonly _member: TabLeaderMember = {
    holdsLock: () => this._isLeader,
    groupAcquired: () => {
      this.emit('leader-acquired' as keyof TabLeaderEvents);
    },
    groupLost: () => {
      this.emit('leader-released' as keyof TabLeaderEvents);
      this._applyLost();
    },
  };

  private _groupId(): string {
    return `${this.opts?.scope ?? DEFAULT_SCOPE}\n${this.getLockKey()}`;
  }

  private _group(): TabLeaderGroup {
    const id = this._groupId();
    const known = groups.get(id);

    if (known)
      return known;

    const created: TabLeaderGroup = {
      members: new Set(),
      takingOver: false,
    };

    groups.set(id, created);

    return created;
  }

  private _leaveGroup(): void {
    const id = this._groupId();
    const group = groups.get(id);

    if (!group) return;

    group.members.delete(this._member);

    if (group.members.size === 0) {
      groups.delete(id);
    }
  }

  private _tellOthers(tell: (member: TabLeaderMember) => void): void {
    for (const member of this._group().members) {
      if (member !== this._member) {
        tell(member);
      }
    }
  }

  private _applyLost(): void {
    if ((this.opts?.onLost ?? 'pause') === 'mute') {
      this.player.mute?.();
    } else {
      // Another tab caused it: a sync plugin must not send this pause on.
      void this.player.pause?.({ source: ACTION_SOURCE.REMOTE });
    }
  }

  /**
   * Voluntarily release the leader lock. Any tab waiting in the queue will
   * receive the lock next.
   *
   * Emits `plugin:tab-leader:leader-released` when this tab was the leader.
   * No-ops if this tab is not currently the leader.
   */
  releaseLock(): void {
    if (this._abortController) {
      this._abortController.abort();
      this._abortController = null;
    }

    if (!this._isLeader && !this._release) return;

    const wasLeader = this._isLeader;

    this._isLeader = false;
    const release = this._release;

    this._release = null;

    if (release) {
      try {
        release();
      } catch {
        // Resolver throws are harmless — swallow.
      }
    }

    if (wasLeader) {
      this.emit('leader-released' as keyof TabLeaderEvents);
      this._applyLost();
    }
  }

  /**
   * Returns the lock key to use for the election. Calls `opts.getLockKey()`
   * when provided; otherwise returns the default shared key
   * `'nomercy-player-leader'`.
   *
   * Override in a subclass to derive the key from player configuration without
   * requiring callers to pass a function.
   */
  protected getLockKey(): string {
    const optHook = this.opts?.getLockKey;

    if (typeof optHook === 'function')
      return optHook();

    return this.opts?.lockKey ?? DEFAULT_LOCK_KEY;
  }

  private _supported(): boolean {
    return typeof navigator !== 'undefined' &&
      'locks' in navigator &&
      typeof navigator.locks?.request === 'function';
  }
}

/** Plugin alias for {@link TabLeaderPlugin}. Pass to `addPlugin(tabLeaderPlugin)`. */
export const tabLeaderPlugin = TabLeaderPlugin;
