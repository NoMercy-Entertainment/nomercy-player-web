// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { BackendEventPayload } from './IVideoBackend';
import {
  definiteFailureCode,
  reasonOfStatus,
  SOURCE_OUTAGE_BACKOFF_MS,
  sourceOutageRetryLimit,
} from '@nomercy-entertainment/nomercy-player-core';

export interface NetworkFailure {
  details: string;
  response?: { code?: number };
  /** The level of the playlist that did not come. */
  level?: number;
  frag?: {
    level?: number;
    type?: string;
    sn?: number | string;
    gap?: boolean;
  };
}

type EscalationWhy = Pick<BackendEventPayload['stream:error'], 'status' | 'reason' | 'part' | 'rawCodec'>;

export interface OutageRecoveryOptions {
  hls: () => { startLoad: () => void } | undefined;
  isLoading: () => boolean;
  escalate: (details: string, message: string, why: EscalationWhy, place?: { level?: number }) => void;
  tell: (change: BackendEventPayload['stream:recovering']) => void;
}

/** Rides out a source the server stopped serving: retries on a back-off, then waits for a route. */
export class OutageRecovery {
  /**
   * Retry count for the current fatal network-error sequence. Reset on
   *  successful playback resume.
   */
  private _netRetryCount = 0;
  /** Timer handle for exponential back-off retries. Cleared on unload/dispose. */
  private _retryTimer: ReturnType<typeof setTimeout> | undefined;
  /**
   * Whether this outage already failed below the HTTP layer, which is what
   * tells a restarting server's 404 apart from a video that is genuinely gone.
   */
  private _sawConnectionFailure = false;
  /** The ladder was spent and the error escalated; a later fragment load clears it. */
  private _networkErrorEscalated = false;
  /**
   * True while the ladder is riding out a source the server stopped serving.
   *
   * The backend is the first thing a consumer has that learns the origin is
   * gone: it asks for bytes constantly, while a realtime socket through the
   * same tunnel can stay up long after the server behind it died. An app
   * watches this to raise its own server-offline screen on the player's
   * evidence rather than waiting for a socket that may never drop.
   */
  private _recoveringFromOutage = false;
  /** Retries the moment the device has a route again, rather than waiting out a rung. */
  private _onlineHandler: (() => void) | undefined;

  constructor(private readonly _options: OutageRecoveryOptions) {}

  get isRecovering(): boolean {
    return this._recoveringFromOutage;
  }

  /** The ladder was spent; a later fragment load sets it back to `false`. */
  get isEscalated(): boolean {
    return this._networkErrorEscalated;
  }

  set isEscalated(value: boolean) {
    this._networkErrorEscalated = value;
  }

  /** Reset all recovery counters. Call on successful playback resume or unload. */
  reset(): void {
    if (this._retryTimer !== undefined) {
      clearTimeout(this._retryTimer);
      this._retryTimer = undefined;
    }

    this._netRetryCount = 0;
    this._sawConnectionFailure = false;
    this._networkErrorEscalated = false;
    this._recoveringFromOutage = false;

    if (this._onlineHandler !== undefined) {
      globalThis.removeEventListener?.('online', this._onlineHandler);
      this._onlineHandler = undefined;
    }
  }

  markRecovering(): void {
    this._recoveringFromOutage = true;
  }

  clearRecovering(): void {
    this._recoveringFromOutage = false;
  }

  /** A successful fragment load means the stream is healthy: prior attempts stop counting. */
  resetRetries(): void {
    if (this._netRetryCount > 0) {
      this._netRetryCount = 0;
    }
  }

  cancelRetry(): void {
    if (this._retryTimer !== undefined) {
      clearTimeout(this._retryTimer);
      this._retryTimer = undefined;
    }
  }

  /**
   * A server that went away is an outage to ride out, not a dead file.
   *
   * Escalating after three tries over seven seconds is what made a host
   * restart read to a viewer as a broken film: the ladder was spent before
   * the server had finished booting. The budget now matches how long a real
   * restart takes, and how many rungs a failure earns depends on what it was
   * — an origin-down status or a refused connection gets all of them, a cold
   * 4xx gets five, because a URL that is genuinely gone answers the same way
   * every time and a viewer should be told so rather than shown a spinner.
   */
  rideOut(data: NetworkFailure): void {
    const httpStatus = data.response?.code ?? 0;
    // A picked level can fail before it is on screen. A sound piece has no level of its own.
    const level = data.level ?? (data.frag?.type === 'main'
      ? data.frag.level
      : undefined);
    const place = level === undefined
      ? {}
      : { level };

    if (httpStatus === 0) {
      this._sawConnectionFailure = true;
    }

    const limit = sourceOutageRetryLimit(httpStatus, this._sawConnectionFailure);

    // The server answered that this item has no media. Waiting cannot change
    // that, and a consumer can act on it — offer the next item — but only if
    // it is told which failure this was, so it gets its own code rather than
    // the generic network one every outage ends with.
    const definiteCode = this._sawConnectionFailure
      ? undefined
      : definiteFailureCode(httpStatus, this._options.isLoading());

    if (definiteCode) {
      this._recoveringFromOutage = false;

      this._options.escalate(definiteCode, `HTTP ${httpStatus}: ${data.details}`, {
        status: httpStatus,
        reason: reasonOfStatus(httpStatus),
      }, place);

      return;
    }

    if (this._netRetryCount >= limit) {
      // The ladder is spent, but a device that gets a route back later
      // still deserves its session rather than a dead error overlay.
      this._watchForConnectivityReturn();
      this._recoveringFromOutage = false;
      this._networkErrorEscalated = true;

      this._options.escalate(data.details, `HLS network error after ${limit} retries: ${data.details}`, {
        reason: reasonOfStatus(httpStatus),
      }, place);

      return;
    }

    // An outage on THIS device's side is not evidence that the server is
    // gone, so it must not spend the budget — a two-minute Wi-Fi drop would
    // burn the whole ladder without a single attempt ever having a route to
    // try. Hold at the current rung and let the `online` event take over.
    const deviceOffline = globalThis.navigator?.onLine === false;
    const attempt = this._netRetryCount;

    if (!deviceOffline) {
      this._netRetryCount = attempt + 1;
    }

    this._watchForConnectivityReturn();

    this._recoveringFromOutage = true;

    this._options.tell({
      details: data.details,
      attempt: attempt + 1,
      maxAttempts: limit,
    });

    this._retryTimer = setTimeout(() => {
      this._retryTimer = undefined;

      const hls = this._options.hls();

      if (!hls) return;

      try { hls.startLoad(); } catch { this._options.escalate(data.details, `HLS startLoad failed: ${data.details}`, { reason: 'engine_failed' }); }
    }, SOURCE_OUTAGE_BACKOFF_MS[attempt]);
  }

  /**
   * Retries the moment the device has a route again, so an outage longer than
   * the ladder still ends in playback. Without it a Wi-Fi drop that outlasts
   * the budget leaves the session unrecoverable until the viewer reloads.
   */
  private _watchForConnectivityReturn(): void {
    if (this._onlineHandler !== undefined) return;

    this._onlineHandler = () => {
      // A fresh outage deserves the whole ladder: the attempts spent
      // waiting for the network to come back say nothing about whether
      // the server answers now.
      this._netRetryCount = 0;
      this._sawConnectionFailure = false;

      if (this._retryTimer !== undefined) {
        clearTimeout(this._retryTimer);
        this._retryTimer = undefined;
      }

      try { this._options.hls()?.startLoad(); } catch { /* the ladder's next failure reports it; a throw here is not the viewer's problem */ }
    };

    globalThis.addEventListener?.('online', this._onlineHandler);
  }
}
