// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { ActionOptions, BasePlaylistItem, LoadOptions } from '../../types';

import type { Internals } from '../state';
import { makePlayerErrorEvent, PlayerError } from '../../errors';
import { reportItemFailed } from '../item-failure';
import { seekStep } from '../seekStep';
import { PlayState, RepeatState } from '../state';
import { callerReportedLoads } from './loading';
import { isSeekValue, seekTarget } from './time';

/**
 * The transport mixin's slice of player state — composed into `PlayerCoreState`.
 */
export interface TransportState {
  _playState: PlayState;
}

/** Relative seeks offer the delta in beforeSeek. A listener can replace it with an absolute time. */
async function _dispatchSeek(
  self: Internals,
  targetTime: number,
  opts: ActionOptions,
  beforeSeekTime: number = targetTime,
): Promise<boolean> {
  if (!isSeekValue(targetTime) || !isSeekValue(beforeSeekTime))
    return false;

  self._assertReady();

  const result = await self._dispatchBefore<{ time: number; source?: string }>('beforeSeek', {
    time: beforeSeekTime,
    ...(opts.source !== undefined
      ? { source: opts.source }
      : {}),
  });

  if (result.prevented) {
    self.emit('seekPrevented', {
      reason: result.reason ?? 'listener-prevented',
      cause: result.cause,
    });

    return false;
  }

  // A listener that changed data.time chose an absolute target, as in time().
  const requestedTime = result.data.time === beforeSeekTime
    ? targetTime
    : result.data.time;

  if (!isSeekValue(requestedTime))
    return false;

  const finalTime = seekTarget(self, requestedTime);

  self._seekingTransition(() => {
    self._internalCurrentTime = finalTime;

    self.emit('seek', {
      time: finalTime,
      source: result.data.source,
    });
  });

  self._seekBackend(finalTime);
  self.emit('seeked', { time: finalTime });

  return true;
}

function _httpStatusOf(err: unknown): number {
  const status = err instanceof PlayerError
    ? err.context?.['httpStatus']
    : undefined;

  return typeof status === 'number'
    ? status
    : 0;
}

/** Load `item`; on a 401 refresh the token and retry up to `retryAfterRefresh` times (default 1). */
async function _loadWithAuthRetry(
  self: Internals,
  item: BasePlaylistItem,
  opts: LoadOptions,
): Promise<void> {
  const maxRefreshes = self._authConfig?.retryAfterRefresh ?? 1;

  // A 401 the refresh repairs is no failed start: report only the final error.
  callerReportedLoads.add(opts);

  try {
    for (let refreshes = 0; ; refreshes++) {
      try {
        await self.load(item, opts);

        return;
      } catch (err) {
        if (_httpStatusOf(err) !== 401 || refreshes >= maxRefreshes)
          throw err;

        await self.refreshAuth();
      }
    }
  } catch (err) {
    const epoch = self._loadEpoch;

    await reportItemFailed(self, item, err, () =>
      self._loadEpoch === epoch);

    throw err;
  }
}

// An engine told to play before the open load gave it a source rejects the play.
async function _sourceOfOpenLoad(
  self: Internals,
  backend: { hasSource?: () => boolean } | undefined,
): Promise<boolean> {
  const holds = self._holds;
  let failed = false;

  while (self._openLoads) {
    failed = false;
    // The load told the failure with `itemFailed`.
    await self._openLoad?.catch(() => { failed = true; });
  }

  if (failed || self._holds !== holds)
    return false;

  if (backend?.hasSource?.() !== false)
    return true;

  // A `beforeLoad` listener dropped the load.
  self.emit('playPrevented', { reason: 'nothing-loaded' });

  return false;
}

// Loads the queue's current or first item into an empty engine, which never settles
// a play(). An item without a url is the app's to load.
async function _hasSomethingToPlay(self: Internals): Promise<boolean> {
  const holds = self._holds;
  const backend = self._resolveBackend() as { hasSource?: () => boolean } | undefined;

  if (self._offered?.viewer)
    return true;

  const current = (self as { item?: () => BasePlaylistItem | undefined }).item?.();
  // A failed open leaves its source in the engine, so play() opens the item again.
  const isUnopened = current !== undefined && current.id === self._unopenedItemId;

  if (!isUnopened && backend?.hasSource?.() !== false)
    return true;

  if (self._openLoads)
    return _sourceOfOpenLoad(self, backend);

  const item = current ?? self._queueList?.get()[0];

  if (item && !self._offered && (item.url || item.offer)) {
    try {
      await self.load(item);
    } catch {
      // The load told the failure with `itemFailed`.
      return false;
    }

    if (self._holds !== holds)
      return false;

    if (backend?.hasSource?.() !== false)
      return true;
  } else if (current !== undefined) {
    return true;
  }

  self.emit('playPrevented', { reason: 'nothing-loaded' });

  return false;
}

/**
 * Load `item` into the backend then begin playback. Used by `next()` and
 * `previous()` — the repeat-mode branches all do the same two steps; this
 * helper eliminates the triplication.
 *
 * `data` carries the (possibly mutated) `LoadOptions` from the `beforeNext` /
 * `beforePrevious` dispatch outcome so `source` and `startAt` are forwarded
 * consistently.
 */
async function _loadAndPlay(
  self: Internals,
  item: BasePlaylistItem,
  data: LoadOptions,
  skipMissing = false,
): Promise<void> {
  const holds = self._holds;
  const loadOpts: LoadOptions = {
    ...(data.source !== undefined
      ? { source: data.source }
      : {}),
    ...(data.startAt !== undefined
      ? { startAt: data.startAt }
      : {}),
  };
  let current = item;
  // Ids tried in this call: a run of missing items ends at the queue's end.
  const tried = new Set<unknown>();

  for (;;) {
    tried.add(current.id);

    try {
      await _loadWithAuthRetry(self, current, loadOpts);
      break;
    } catch (err) {
      const status = _httpStatusOf(err);

      if (status >= 500 && status <= 599 && err instanceof PlayerError) {
        self.emit('fatal', makePlayerErrorEvent(err, 'fatal', { kind: 'core' }));
        throw err;
      }

      if (!skipMissing || (status !== 404 && status !== 410))
        throw err;

      self.emit('itemSkipped', {
        item: current,
        status,
      });

      const following = self._queueList.peekNext();

      if (!following || tried.has(following.id)) {
        self.emit('queue:exhausted');

        return;
      }

      self._queueList.setCurrent(following);
      current = following;
    }
  }

  if (self._holds !== holds) return;

  if (self._refusedLoadEpoch !== undefined && self._refusedLoadEpoch === self._loadEpoch) return;

  // Same reason as the autoplay continuation in queue.ts item(): a browser
  // that refuses playback without a gesture rejects here, nobody awaits it,
  // and a bare call leaves an unhandled rejection in the console.
  void self.play(data.source !== undefined
    ? { source: data.source }
    : {}).catch(() => { /* surfaces via playPrevented */ });
}

// ──────────────────────────────────────────────────────────────────────────
// Mixin: transport — play / pause / stop / seek / next / previous, the
// cancellable `before*` dispatch surface, and seek-phase round-trips. Every
// action runs `_assertReady` first and routes through a `beforeXxx` event so
// plugins can preventDefault on intent before any state mutation lands.
// ──────────────────────────────────────────────────────────────────────────

export const transportMethods = {
  seekStep,

  /**
   * Wrap a synchronous seek with a `seeking` phase round-trip: enter
   * `seeking` while the seek is in flight, return to the prior phase once
   * done. The round-trip is skipped when the prior phase isn't `playing` /
   * `paused` / `starting` — pre-play seeks during setup don't want to flash
   * `seeking` blips through the UI.
   *
   * With no real backend the seek "resolves" immediately. When a backend
   * lands that emits its own `seeked` callback, this helper can grow to
   * await it before transitioning back.
   */
  _seekingTransition(this: Internals, doSeek: () => void): void {
    const prior = this._phase;
    const shouldTransition = prior === 'playing' || prior === 'paused' || prior === 'starting';

    if (shouldTransition) {
      this._transitionPhase('seeking');
    }

    doSeek();

    if (shouldTransition) {
      this._transitionPhase(prior);
    }
  },

  /**
   * Start (or resume) playback. Dispatches `beforePlay` first — a listener
   * may `preventDefault()` to cancel, in which case `playPrevented` fires
   * with the reason and no state changes. Otherwise transitions to
   * `starting` (when prior phase was `ready` / `paused`), emits `play`, and
   * calls the backend's `play()`.
   */
  async play(this: Internals, opts: ActionOptions = {}): Promise<void> {
    this._assertReady();
    const result = await this._dispatchBefore<ActionOptions>('beforePlay', { ...opts });

    if (this._phase === 'disposing' || this._phase === 'disposed') return;

    if (result.prevented) {
      this.emit('playPrevented', {
        reason: result.reason ?? 'listener-prevented',
        cause: result.cause,
      });

      return;
    }

    // A stop issued immediately before this play commits during the dispatch above.
    const holds = this._holds;

    if (!await _hasSomethingToPlay(this)) return;

    if (this._holds !== holds) return;

    const priorPhase = this._phase;
    const loadEpoch = this._loadEpoch;

    this._playState = PlayState.PLAYING;

    if (this._phase === 'ready' || this._phase === 'paused') {
      this._transitionPhase('starting');
    }

    if (!result.data.silent) {
      this.emit('play', result.data);
    }

    const viewer = this._offered?.viewer;

    // A source of an offer is still opening; it starts by itself when it is there.
    if (viewer) {
      viewer.isPlaying = true;

      return;
    }

    try {
      await this._resolveBackend()?.play?.();
    } catch (cause) {
      // Interrupting a pending media play rejects it. Other refusals still reach the caller.
      const held = this._holds !== holds;
      const interrupted = cause instanceof DOMException && cause.name === 'AbortError';

      if (held && (interrupted || this._disposeAsked)) return;

      // A later command owns the state even when the old play genuinely failed.
      if (held || this._loadEpoch !== loadEpoch) {
        this.emit('playPrevented', {
          reason: 'backend-refused',
          cause,
        });

        throw cause;
      }

      // The optimistic state above assumed the backend would accept. When it
      // refuses — a browser declining autoplay without a gesture is the
      // common case — leaving `_playState` on PLAYING makes every UI that
      // renders from state show a Pause button over a silent element, and
      // the viewer's first click pauses what was never playing. `play` has
      // already gone out and the element never fires `pause` for a start it
      // refused, so listeners get the matching `pause` from here.
      const wasPlaying = this._playState === PlayState.PLAYING;

      this._playState = PlayState.PAUSED;

      if (this._phase === 'starting') {
        this._transitionPhase(priorPhase === 'ready'
          ? 'ready'
          : 'paused');
      }

      if (wasPlaying && !result.data.silent) {
        this.emit('pause', result.data);
      }

      this.emit('playPrevented', {
        reason: 'backend-refused',
        cause,
      });

      throw cause;
    }
  },

  /**
   * Pause playback. Dispatches `beforePause`; a listener may
   * `preventDefault()` and the call emits `pausePrevented` instead.
   * Otherwise transitions to `paused` (when prior phase was `playing` /
   * `starting`), emits `pause`, and calls the backend's `pause()`.
   */
  async pause(this: Internals, opts: ActionOptions = {}): Promise<void> {
    this._assertReady();
    const result = await this._dispatchBefore<ActionOptions>('beforePause', { ...opts });

    if (result.prevented) {
      this.emit('pausePrevented', {
        reason: result.reason ?? 'listener-prevented',
        cause: result.cause,
      });

      return;
    }

    this._holds = (this._holds ?? 0) + 1;
    this._playState = PlayState.PAUSED;

    if (this._phase === 'playing' || this._phase === 'starting') {
      this._transitionPhase('paused');
    }

    if (!result.data.silent) {
      this.emit('pause', result.data);
    }

    if (this._offered?.viewer) {
      this._offered.viewer.isPlaying = false;
    }

    this._resolveBackend()?.pause?.();
  },

  /**
   * Stop playback and release the source. Dispatches `beforeStop`; a
   * listener may `preventDefault()` and the call emits `stopPrevented`
   * instead. Otherwise transitions to `stopped`, emits `stop`, and calls
   * the backend's `stop()`.
   */
  async stop(this: Internals, opts: ActionOptions = {}): Promise<void> {
    this._assertReady();
    const result = await this._dispatchBefore<ActionOptions>('beforeStop', { ...opts });

    if (result.prevented) {
      this.emit('stopPrevented', {
        reason: result.reason ?? 'listener-prevented',
        cause: result.cause,
      });

      return;
    }

    this._holds = (this._holds ?? 0) + 1;
    this._playState = PlayState.STOPPED;
    this._transitionPhase('stopped');

    if (!result.data.silent) {
      this.emit('stop', result.data);
    }

    if (this._offered?.viewer) {
      this._offered.viewer.isPlaying = false;
    }

    this._resolveBackend()?.stop?.();
  },

  /**
   * Flip between play and pause depending on current `_playState`. Routes
   * through the underlying `play()` / `pause()` so the `beforePlay` /
   * `beforePause` dispatch chains still fire.
   */
  async togglePlayback(this: Internals, opts?: ActionOptions): Promise<void> {
    this._assertReady();

    if (this._playState === PlayState.PLAYING) {
      await this.pause(opts);
    } else {
      await this.play(opts);
    }
  },

  /**
   * Advance to the next queue item and start playback. Dispatches
   * `beforeNext`; preventable via `preventDefault()` (emits `nextPrevented`).
   *
   * Repeat mode (set via `repeatState()`) is honoured here:
   *  - `'one'`  — when the track ended on its own (`source: 'auto-advance'`),
   *               reload the current item; the queue cursor does not move.
   *               A user skip (any other source) advances as usual.
   *  - `'all'`  — when already at the last item, wrap to the first item
   *               instead of emitting `queue:exhausted`.
   *  - `'off'`  — emit `queue:exhausted` when there is no next item (default).
   */
  async next(this: Internals, opts: LoadOptions = {}): Promise<void> {
    this._assertReady();
    const result = await this._dispatchBefore<LoadOptions>('beforeNext', { ...opts });

    if (result.prevented) {
      this.emit('nextPrevented', {
        reason: result.reason ?? 'listener-prevented',
        cause: result.cause,
      });

      return;
    }

    const repeatMode = this._repeatState;

    // Repeat 'one' is a rule for the end of a track; a user skip moves on.
    if (repeatMode === RepeatState.ONE && result.data.source === 'auto-advance') {
      const currentItem = this._queueList.current();

      if (!currentItem) {
        this.emit('queue:exhausted');

        return;
      }

      if (!result.data.silent) {
        this.emit('next', result.data);
      }

      await _loadAndPlay(this, currentItem, result.data ?? {}, true);

      return;
    }

    const nextItem = this._queueList.peekNext();

    if (!nextItem) {
      if (repeatMode === RepeatState.ALL) {
        const allItems = this._queueList.get();
        const firstItem = allItems[0];

        if (!firstItem) {
          this.emit('queue:exhausted');

          return;
        }

        if (!result.data.silent) {
          this.emit('next', result.data);
        }

        this._queueList.setCurrent(0);
        await _loadAndPlay(this, firstItem, result.data ?? {}, true);

        return;
      }

      this.emit('queue:exhausted');

      return;
    }

    if (!result.data.silent) {
      this.emit('next', result.data);
    }

    // Cursor moves BEFORE the media switch — same order as item() — so
    // `current` fires immediately and the UI (title, poster, playlist
    // highlight) reflects the incoming item while its media still loads.
    this._queueList.setCurrent(nextItem);
    await _loadAndPlay(this, nextItem, result.data ?? {}, true);
  },

  /**
   * Go back to the previous queue item and start playback. Dispatches
   * `beforePrevious`; preventable via `preventDefault()` (emits
   * `previousPrevented`). Silently no-ops when no previous item exists
   * (no `queue:exhausted` symmetric event — going past the start is a
   * common gesture, not an error worth announcing).
   */
  async previous(this: Internals, opts: LoadOptions = {}): Promise<void> {
    this._assertReady();
    const result = await this._dispatchBefore<LoadOptions>('beforePrevious', { ...opts });

    if (result.prevented) {
      this.emit('previousPrevented', {
        reason: result.reason ?? 'listener-prevented',
        cause: result.cause,
      });

      return;
    }

    const prevItem = this._queueList.peekPrevious();

    if (!prevItem) {
      return;
    }

    if (!result.data.silent) {
      this.emit('previous', result.data);
    }

    // Cursor moves before the media switch — see next().
    this._queueList.setCurrent(prevItem);
    await _loadAndPlay(this, prevItem, result.data ?? {});
  },

  /**
   * Seek backwards by `seconds` or the current step. Dispatches `beforeSeek` with
   * the negative delta in `time`; preventable via `preventDefault()` (emits
   * `seekPrevented`). Clamps the result to 0 — rewinding past the start
   * lands at the start, not at a negative time.
   */
  async rewind(this: Internals, seconds = this.seekStep(), opts: ActionOptions = {}): Promise<void> {
    const target = this._internalCurrentTime - seconds;

    await _dispatchSeek(this, target, opts, -seconds);
  },

  /**
   * Seek forwards by `seconds` or the current step. Dispatches `beforeSeek` with
   * the positive delta in `time`; preventable via `preventDefault()` (emits
   * `seekPrevented`). Clamped to a known duration, as `time()` is.
   */
  async forward(this: Internals, seconds = this.seekStep(), opts: ActionOptions = {}): Promise<void> {
    const target = this._internalCurrentTime + seconds;

    await _dispatchSeek(this, target, opts, seconds);
  },

  /**
   * Seek to time 0 and play. Dispatches `beforeSeek` with `time: 0`;
   * preventable via `preventDefault()` (emits `seekPrevented`). When the
   * seek is cancelled the subsequent `play()` is also skipped — restart
   * is an atomic intent, not a seek-then-play sequence.
   */
  async restart(this: Internals, opts: ActionOptions = {}): Promise<void> {
    const proceeded = await _dispatchSeek(this, 0, opts);

    if (proceeded) {
      await this.play(opts);
    }
  },
} as const;
