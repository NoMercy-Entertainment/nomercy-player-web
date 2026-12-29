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
}

export interface StallWatchHost {
  element: () => Stallable;
  isLoading: () => boolean;
  limits: () => RecoveryLimits;
  /** No bytes come: a silent request, or no line at all. */
  onLost: () => void;
  onSlow: () => void;
}

/** Looks one time per second whether the picture stands, and why. */
export class StallWatch {
  private readonly _open = new Set<EventTarget>();
  private _timer: ReturnType<typeof setInterval> | undefined;
  private _lastByteAt = 0;
  private _lastFailureAt = 0;
  private _quietSince: number | undefined;
  private _lastSeconds = -1;
  private _slowSeconds = 0;

  constructor(private readonly _host: StallWatchHost) {}

  /** Follows one request, so that its bytes are seen. */
  track(request: EventTarget): void {
    this._open.add(request);

    // Only bytes count: a new try, or the progress event of a failed one, says nothing of the line.
    request.addEventListener('progress', (event) => {
      if ('loaded' in event && Number(event.loaded) > 0) {
        this._lastByteAt = Date.now();
      }
    });

    request.addEventListener('error', () => { this._lastFailureAt = Date.now(); });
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

    const isAtEnd = element.duration > 0 && element.currentTime >= element.duration - END_SECONDS;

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

      return;
    }

    const now = Date.now();

    this._quietSince ??= now;
    this._countSlow(now);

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

  private _countSlow(now: number): void {
    if (now - this._lastByteAt > FRESH_MS) return;

    this._slowSeconds++;

    if (this._slowSeconds === this._host.limits().slowLineSeconds) {
      this._host.onSlow();
    }
  }
}
