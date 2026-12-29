// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { RecoveryLimits } from './recovery-limits';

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
}

export interface StallWatchHost {
  element: () => Stallable;
  isLoading: () => boolean;
  limits: () => RecoveryLimits;
  /** No bytes come: a silent request, or no line at all. */
  onLost: () => void;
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
  private _lastFailureAt = 0;
  private _lastAskedAt = 0;
  private _quietSince: number | undefined;
  private _lastSeconds = -1;
  private _slowSeconds = 0;
  private _isAnswered = false;
  private _toldStanding = false;

  constructor(private readonly _host: StallWatchHost) {}

  /** Follows one request, so that its bytes are seen. */
  track(request: EventTarget): void {
    this._open.add(request);
    this._lastAskedAt = Date.now();

    // Only bytes count: a new try, or the progress event of a failed one, says nothing of the line.
    request.addEventListener('progress', (event) => {
      if ('loaded' in event && Number(event.loaded) > 0) {
        this._lastByteAt = Date.now();
      }
    });

    // A refused request fires `load`, not `error`. A missing file is an answer that stays.
    request.addEventListener('load', () => {
      const status = 'status' in request
        ? Number(request.status)
        : 200;

      this._isAnswered = status < 400 || status === 404 || status === 410;
    });

    request.addEventListener('abort', () => { this._isAnswered = false; });
    request.addEventListener('timeout', () => { this._isAnswered = false; });

    request.addEventListener('error', () => {
      this._isAnswered = false;
      this._lastFailureAt = Date.now();
    });

    request.addEventListener('loadend', () => { this._open.delete(request); });
  }

  /** The server answered, if not with bytes: the line is there. */
  heard(): void {
    this._lastByteAt = Date.now();
  }

  start(): void {
    this.stop();
    this._timer = setInterval(() => this._tick(), TICK_MS);
  }

  stop(): void {
    clearInterval(this._timer);
    this._timer = undefined;
    this._quietSince = undefined;
    this._lastSeconds = -1;
    this._slowSeconds = 0;
  }

  private _isStalled(): boolean {
    const element = this._host.element();
    const isStanding = element.currentTime === this._lastSeconds;

    this._lastSeconds = element.currentTime;

    if (this._host.isLoading())
      return true;

    // An element that still waits for data has not reached its end.
    const isAtEnd = (element.readyState ?? 4) >= 3 &&
      element.duration > 0 &&
      element.currentTime >= element.duration - END_SECONDS;

    return isStanding && !element.paused && !element.ended && !isAtEnd;
  }

  private _tick(): void {
    // A paused player waits for the viewer; `play` starts the watch again.
    if (!this._host.isLoading() && this._host.element().paused) {
      this.stop();

      return;
    }

    if (!this._isStalled()) {
      this._quietSince = undefined;
      this._toldStanding = false;

      return;
    }

    const now = Date.now();

    this._quietSince ??= now;
    this._countSlow(now);

    if (!this._host.isLoading() && this._open.size === 0 && this._isAnswered) {
      // A request just made means someone still works on it.
      this._tickStanding(now - Math.max(this._quietSince, this._lastByteAt, this._lastAskedAt));

      return;
    }

    const { silentPieceSeconds, noLineSeconds } = this._host.limits();
    // Requests that fail since the last byte mean the line is away, not that one piece hangs.
    const isSilentPiece = this._open.size > 0 && this._lastFailureAt <= this._lastByteAt;
    const allowed = isSilentPiece
      ? silentPieceSeconds
      : noLineSeconds;

    if (now - Math.max(this._quietSince, this._lastByteAt) >= allowed * TICK_MS) {
      this.stop();
      this._host.onLost();
    }
  }

  private _tickStanding(quietMs: number): void {
    const { slowLineSeconds, silentPieceSeconds } = this._host.limits();

    if (quietMs >= silentPieceSeconds * TICK_MS) {
      this.stop();
      this._host.onStuck();
    } else if (quietMs >= slowLineSeconds * TICK_MS && !this._toldStanding) {
      this._toldStanding = true;
      this._host.onStanding();
    }
  }

  private _countSlow(now: number): void {
    if (now - this._lastByteAt > FRESH_MS) return;

    this._slowSeconds++;

    if (this._slowSeconds === this._host.limits().slowLineSeconds) {
      this._host.onSlow();
    }
  }
}
