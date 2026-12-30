// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { RecoveryLimits } from './recovery-limits';
import { isHls } from '../media-element/helpers';

const TICK_MS = 1_000;
/** Bytes younger than this still count as coming in. */
const FRESH_MS = 2_000;
/** This near the end, a picture that stands is the end. */
const END_SECONDS = 0.5;

export interface Stallable {
  paused: boolean;
  ended: boolean;
  currentTime: number;
  duration: number;
  readyState?: number;
  buffered?: TimeRanges;
  seeking?: boolean;
}

export interface StallWatchHost {
  element: () => Stallable;
  isLoading: () => boolean;
  limits: () => RecoveryLimits;
  isNative: () => boolean;
  /** No bytes come: a silent request, or no line at all. */
  onLost: (status: number | undefined) => void;
  onWaiting: () => void;
  onSlow: () => void;
  /** The picture stands, the line is well and no request is under way. */
  onStanding: () => void;
  /** It stood like that for the whole wait. */
  onStuck: () => void;
}

/** Looks one time per second whether the picture stands, and why. */
export class StallWatch {
  private readonly _open = new Set<EventTarget>();
  private _timer: ReturnType<typeof setInterval> | undefined;
  private _lastByteAt = 0;
  private _lastAskedAt = 0;
  private _quietSince: number | undefined;
  private _lastSeconds = -1;
  private nudgedAt: number | undefined;
  private _failure: number | undefined;
  private _toldWaiting = false;
  private _media: EventTarget | undefined;
  private _isAnswered = false;

  constructor(private readonly _host: StallWatchHost) {}

  /** Follows one request, so that its bytes are seen. */
  track(request: EventTarget): void {
    if (this._open.has(request)) return;

    this._open.add(request);
    this._lastAskedAt = Date.now();

    // Error pages also send progress events. They must not extend the outage deadline.
    request.addEventListener('progress', (event) => {
      if (!this._open.has(request)) return;

      if ('responseURL' in request && isHls(String(request.responseURL))) return;

      if ('status' in request && Number(request.status) >= 400) return;

      if ('loaded' in event && Number(event.loaded) > 0) {
        this.heard();
      }
    });

    request.addEventListener('load', () =>
      this._answered(request));

    const unanswered = () => {
      if (this._open.has(request)) {
        this._isAnswered = false;
      }
    };

    request.addEventListener('abort', unanswered);
    request.addEventListener('timeout', unanswered);

    request.addEventListener('error', () => {
      if (!this._open.has(request)) return;

      this._isAnswered = false;
      this._failure = 0;
    });

    request.addEventListener('loadend', () => {
      this._open.delete(request);
    });
  }

  // A refused request fires load, not error. Missing media is a definite answer.
  private _answered(request: EventTarget): void {
    if (!this._open.has(request)) return;

    const failed = 'status' in request && Number(request.status) >= 400;
    const status = failed
      ? Number(request.status)
      : undefined;

    this._isAnswered = status === undefined || status === 404 || status === 410;

    this._failure = this._isAnswered
      ? undefined
      : status;
  }

  /** The server answered, if not with bytes: the line is there. */
  heard(): void {
    this._lastByteAt = Date.now();
    this._failure = undefined;
  }

  private readonly _progress = () => this.heard();
  private readonly _waiting = () => {
    this._quietSince ??= Date.now();
  };

  private readonly _moving = () => {
    this._quietSince = undefined;
    this._toldWaiting = false;
  };

  start(): void {
    this.stop();
    const element = this._host.element();

    if (this._host.isLoading()) {
      this._waiting();
    }

    if (element instanceof EventTarget) {
      this._media = element;
      element.addEventListener('waiting', this._waiting);
      element.addEventListener('playing', this._moving);

      if (this._host.isNative()) {
        element.addEventListener('progress', this._progress);
      }
    }

    this._timer = setInterval(() => this._tick(), TICK_MS);
  }

  /** hls.js nudged the picture itself; this watch adds no nudge of its own at that place. */
  nudged(): void {
    this.nudgedAt = this._host.element().currentTime;
  }

  reset(): void {
    this.nudgedAt = undefined;
    this.stop();
    this._open.clear();
    this._lastAskedAt = 0;
    this._lastByteAt = 0;
    this._failure = undefined;
    this._isAnswered = false;
  }

  private stop(): void {
    clearInterval(this._timer);
    this._timer = undefined;
    this._media?.removeEventListener('waiting', this._waiting);
    this._media?.removeEventListener('playing', this._moving);
    this._media?.removeEventListener('progress', this._progress);
    this._media = undefined;
    this._moving();
    this._lastSeconds = -1;
  }

  private _isStalled(): boolean {
    const element = this._host.element();
    const isStanding = element.currentTime === this._lastSeconds || element.seeking;

    this._lastSeconds = element.currentTime;

    if (this._host.isLoading())
      return true;

    if (element.duration > 0 && element.currentTime > element.duration + END_SECONDS)
      return !element.paused && !element.ended;

    // An element that still waits for data has not reached its end.
    const waiting = element.readyState !== undefined && element.readyState < 3;
    const isAtEnd = !waiting &&
      element.duration > 0 &&
      element.currentTime >= element.duration - END_SECONDS;

    return (isStanding || waiting) && !element.paused && !element.ended && !isAtEnd;
  }

  private _tick(): void {
    // A paused player waits for the viewer; `play` starts the watch again.
    if (!this._host.isLoading() && this._host.element().paused) {
      this.stop();

      return;
    }

    if (!this._isStalled()) {
      this._moving();

      return;
    }

    const now = Date.now();

    this._quietSince ??= now;
    this.nudgeBuffered(now - this._quietSince);
    this._warnWaiting(now, now - this._quietSince);

    if (!this._host.isLoading() && this._open.size === 0 && this._isAnswered) {
      // A request just made means someone still works on it.
      const lastActivity = Math.max(this._quietSince, this._lastByteAt, this._lastAskedAt);

      this._tickStanding(now - lastActivity);

      return;
    }

    const { silentPieceSeconds, noLineSeconds } = this._host.limits();
    // Requests that fail since the last byte mean the line is away, not that one piece hangs.
    const nativeRequest = this._media instanceof HTMLMediaElement &&
      this._media.networkState === HTMLMediaElement.NETWORK_LOADING && this._host.isNative();
    const pending = this._open.size > 0 || nativeRequest;
    const isSilentPiece = pending && this._failure === undefined;
    const allowed = isSilentPiece
      ? silentPieceSeconds
      : noLineSeconds;

    if (now - Math.max(this._quietSince, this._lastByteAt) >= allowed * TICK_MS) {
      this.stop();
      this._host.onLost(this._failure);
    }
  }

  private nudgeBuffered(quiet: number): void {
    const element = this._host.element();
    const { buffered, currentTime, seeking } = element;

    const settled = quiet >= FRESH_MS && !this._host.isLoading() && !seeking;

    if (!settled) return;

    const stepSeconds = 0.1;
    const target = currentTime + stepSeconds;
    // Standing where the nudge left it: nothing played, and another nudge hides the fault.
    const isNudged = this.nudgedAt !== undefined &&
      currentTime >= this.nudgedAt &&
      currentTime <= this.nudgedAt + stepSeconds;

    if (!buffered || isNudged) return;

    for (let i = 0; i < buffered.length; i++) {
      if (buffered.start(i) > currentTime || buffered.end(i) <= target) continue;

      this.nudgedAt = currentTime;
      element.currentTime = target;

      return;
    }
  }

  private _tickStanding(quietMs: number): void {
    const { slowLineSeconds, silentPieceSeconds } = this._host.limits();

    if (quietMs >= silentPieceSeconds * TICK_MS) {
      this.stop();
      this._host.onStuck();
    } else if (quietMs >= slowLineSeconds * TICK_MS && !this._toldWaiting) {
      this._toldWaiting = true;
      this._host.onStanding();
    }
  }

  private _warnWaiting(now: number, elapsed: number): void {
    if (this._toldWaiting) return;

    const limit = this._host.limits().slowLineSeconds * TICK_MS;
    const receiving = now - this._lastByteAt <= FRESH_MS;

    if (receiving && elapsed >= limit) {
      this._toldWaiting = true;
      this._host.onSlow();
    } else if (!receiving && this._host.element().seeking && elapsed + TICK_MS >= limit) {
      this._toldWaiting = true;
      this._host.onWaiting();
    }
  }
}
