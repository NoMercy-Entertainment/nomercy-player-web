// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlayerError, ReasonCode } from '@nomercy-entertainment/nomercy-player-core';
import type { FaultRecoveryOptions, RecoveryLimits } from './recovery-limits';
import type { Stallable } from './stall-watch';
import { reasonOfStatus, StreamError } from '@nomercy-entertainment/nomercy-player-core';
import { playlistRetry, reasonOfLostPlaylist } from './playlist-retry';
import { DEFAULT_RECOVERY_LIMITS } from './recovery-limits';
import { definiteFailureCode, MEDIA_ABSENT, UNAUTHENTICATED } from './source-outage';
import { StallWatch } from './stall-watch';

const EMPTY_PLAYLIST = 'core:media/empty-playlist';
/** While a new sign-in is under way, loading is tried again this often. */
const SIGN_IN_RETRY_MS = 5_000;
const PLAYLIST_FAILURE = /^(?:manifest|level|audioTrack)(?:Load|Parsing)(?:Error|TimeOut)$/;

export interface HlsFailure {
  type?: string;
  fatal: boolean;
  details: string;
  response?: { code?: number };
  frag?: {
    sn?: number | string;
    type?: string;
    gap?: boolean;
  };
}

export interface HlsFaultHost {
  element: () => Stallable;
  hls: () => { loadSource: (url: string) => void; startLoad: () => void } | undefined;
  url: () => string;
  isLoading: () => boolean;
  escalate: (code: string, reason: ReasonCode, message: string) => void;
  warn: (error: PlayerError) => void;
  retrying?: (details: string, attempt: number, maxAttempts: number) => void;
}

/** What hls.js does not get over, or gets over in silence, gets an end or a way on here. */
export class HlsFaultRecovery {
  private readonly _watch: StallWatch;
  private _options: FaultRecoveryOptions = {};
  private readonly _missing = new Set<number>();
  private _playlistTries = 0;
  /** The source was given up; what still fails after that says nothing new. */
  private _isOver = false;
  private _retryTimer: ReturnType<typeof setTimeout> | undefined;
  private _signInTimer: ReturnType<typeof setInterval> | undefined;

  constructor(private readonly _host: HlsFaultHost) {
    this._watch = new StallWatch({
      element: _host.element,
      isLoading: _host.isLoading,
      limits: () => this.limits(),
      onLost: () => this._end('core:network/stalled', 'network_unreachable', 'Nothing came in for too long.'),
      onSlow: () => this._warn('core:network/slow-line', 'line_too_slow', 'The line is too slow for this stream.'),
    });
  }

  configure(options: FaultRecoveryOptions): void {
    this._options = options;
  }

  limits(): RecoveryLimits {
    return {
      ...DEFAULT_RECOVERY_LIMITS,
      ...this._options.limits,
    };
  }

  watch(): void {
    this._watch.start();
  }

  track(request: EventTarget): void {
    this._watch.track(request);
  }

  reset(): void {
    this._watch.stop();
    this._missing.clear();
    this._playlistTries = 0;
    this._isOver = false;
    clearTimeout(this._retryTimer);
    this._retryTimer = undefined;
    this._endSignIn();
  }

  /** A piece came in: the source is well again. */
  loaded(): void {
    this._missing.clear();
    this._playlistTries = 0;
    this._isOver = false;
    this._endSignIn();
  }

  /** `true` when the failure is dealt with here. */
  takes(failure: HlsFailure): boolean {
    const status = failure.response?.code ?? 0;

    if (this._isOver)
      return true;

    if (failure.details === 'levelEmptyError') {
      this._end(EMPTY_PLAYLIST, 'source_corrupt', 'The playlist names no pieces.');

      return true;
    }

    if (status === 401 && !this._host.isLoading())
      return this._renewSignIn();

    if (!failure.fatal)
      return false;

    // Once it plays, hls.js loads a playlist again on startLoad(), which the outage ladder does.
    if (PLAYLIST_FAILURE.test(failure.details))
      return this._host.isLoading() && this._retryPlaylist(failure.details, status);

    const isAbsent = status === 404 || status === 410;

    return isAbsent && failure.details === 'fragLoadError' && this._skipPiece(failure);
  }

  private _end(code: string, reason: ReasonCode, message: string): void {
    this.reset();
    this._isOver = true;
    this._host.escalate(code, reason, message);
  }

  private _warn(code: string, reason: ReasonCode, message: string): void {
    this._host.warn(new StreamError({
      code,
      severity: 'warning',
      scope: {
        kind: 'backend',
        id: 'html5',
      },
      message,
      reason,
    }));
  }

  private _retryPlaylist(details: string, status: number): boolean {
    // A server that answered for good keeps its own code.
    if (definiteFailureCode(status, this._host.isLoading()))
      return false;

    // A playlist that does not read is the same text on every try.
    if (details.includes('Parsing'))
      return false;

    if (this._retryTimer !== undefined)
      return true;

    const attempt = this._playlistTries + 1;
    const retry = playlistRetry(status, attempt, this._options.retryPolicy);

    if (!retry) {
      this._isOver = true;
      void this._giveUpPlaylist(details, status);

      return true;
    }

    this._playlistTries = attempt;
    this._host.retrying?.(details, attempt, retry.attempts);

    this._retryTimer = setTimeout(() => {
      this._retryTimer = undefined;

      // hls.js loads a main playlist again only when it is given again.
      if (details.startsWith('manifest')) {
        this._host.hls()?.loadSource(this._host.url());
      } else {
        this._host.hls()?.startLoad();
      }
    }, retry.delayMs);

    return true;
  }

  private async _giveUpPlaylist(details: string, status: number): Promise<void> {
    const url = this._host.url();
    const reason = status === 0
      ? await reasonOfLostPlaylist(url, status, this._options.fetch ?? globalThis.fetch)
      : reasonOfStatus(status);

    // Another source may be loading by now.
    if (this._host.url() === url) {
      this._end(details, reason, `The playlist did not load: ${details}`);
    }
  }

  private _skipPiece({ frag }: HlsFailure): boolean {
    if (!frag)
      return false;

    // Without its init piece nothing of the source plays.
    if (typeof frag.sn !== 'number') {
      this._end(MEDIA_ABSENT, 'source_missing', 'A piece of the media is missing.');

      return true;
    }

    this._missing.add(frag.sn);

    if (this._missing.size >= this.limits().missingPiecesInARow) {
      this._end(MEDIA_ABSENT, 'source_missing', 'Several pieces in a row are missing.');

      return true;
    }

    frag.gap = true;
    this._warn(MEDIA_ABSENT, 'source_missing', 'A piece of the media is missing; playback goes on after it.');
    this._host.hls()?.startLoad();

    return true;
  }

  private _renewSignIn(): boolean {
    if (this._signInTimer !== undefined)
      return true;

    const renew = this._options.renewSignIn;

    if (!renew)
      return false;

    const endsAt = Date.now() + this.limits().signInSeconds * 1_000;

    void renew().catch(() => { /* the time limit below ends the source */ });

    this._signInTimer = setInterval(() => {
      if (Date.now() >= endsAt) {
        this._end(UNAUTHENTICATED, 'access_denied', 'No new sign-in came in time.');

        return;
      }

      this._host.hls()?.startLoad();
    }, SIGN_IN_RETRY_MS);

    return true;
  }

  private _endSignIn(): void {
    clearInterval(this._signInTimer);
    this._signInTimer = undefined;
  }
}
