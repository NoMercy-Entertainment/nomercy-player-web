// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { BackendId, PlayerError, ReasonCode } from '../../index';
import type { FaultRecoveryOptions, RecoveryLimits } from './recovery-limits';
import type { Stallable } from './stall-watch';
import { StreamError } from '../../errors';
import { reasonOfStatus } from '../../errors/reason';
import { resetMediaElement } from '../media-element/helpers';
import { playlistRetry, reasonOfLostPlaylist } from './playlist-retry';
import { DEFAULT_RECOVERY_LIMITS } from './recovery-limits';
import {
  definiteFailureCode,
  MEDIA_ABSENT,
  SERVER_ERROR,
  UNAUTHENTICATED,
} from './source-outage';
import { StallWatch } from './stall-watch';

const EMPTY_PLAYLIST = 'core:media/empty-playlist';
const STALLED = 'core:network/stalled';
/** While a new sign-in is under way, loading is tried again this often. */
const SIGN_IN_RETRY_MS = 5_000;
/** A piece that is still being made is asked for again this often. */
const MADE_PIECE_RETRY_MS = 2_000;
/** A piece this much longer than its playlist line has a jump in its timestamps. */
const TIMESTAMP_JUMP_SECONDS = 5;
const GAP_LOOK_MS = 250;
/** A picture that waits this near a gap has reached it. */
const GAP_NEAR_SECONDS = 0.5;
const PLAYLIST_FAILURE = /^(?:manifest|level|audioTrack)(?:Load|Parsing)(?:Error|TimeOut)$/;

export interface HlsFailure {
  type?: string;
  fatal: boolean;
  details: string;
  response?: { code?: number };
  frag?: {
    sn?: number | string;
    type?: string;
    level?: number;
    start?: number;
    duration?: number;
    gap?: boolean;
    tagList?: string[][];
  };
}

/** A piece with the times hls.js read in it. */
export interface HlsReadPiece {
  sn?: number | string;
  startDTS?: number;
  endDTS?: number;
  /** Where the lengths in the playlist put the piece. */
  playlistOffset?: number;
  type?: string;
  tagList?: string[][];
}

export interface HlsFaultHost {
  backendId?: () => BackendId;
  /** Loads the source once more and goes on at the viewer's place. */
  openAgain: () => void;
  element: () => Stallable;
  hls: () => {
    loadSource: (url: string) => void;
    startLoad: (startPosition?: number) => void;
    levels?: ReadonlyArray<{ details?: { endSN?: number; live?: boolean } }>;
  } | undefined;
  url: () => string;
  isLoading: () => boolean;
  /** `true` while the playlist has no end mark yet. */
  isGrowing?: () => boolean;
  lowerLevel?: (level: number) => void;
  escalate: (code: string, reason: ReasonCode, message: string) => void;
  /** Stops the picture at a gap, so that a later `play` is seen again. */
  hold: () => void;
  warn: (error: PlayerError) => void;
  retrying?: (details: string, attempt: number, maxAttempts: number) => void;
}

/** What hls.js does not get over, or gets over in silence, gets an end or a way on here. */
export class HlsFaultRecovery {
  private readonly _watch: StallWatch;
  private _options: FaultRecoveryOptions = {};
  private readonly _missing = new Set<number>();
  /** Pieces where the timestamps jump without the playlist saying so. */
  private readonly _jumps = new Set<number>();
  /** Pieces hls.js was left to try once more, in another rendition if it has one. */
  private readonly _triedAgain = new Set<string>();
  /** Pieces left out, each with the second it starts at. */
  private readonly _leftOut = new Map<string, number | undefined>();
  /** The gap that ends the source; known until another source is loaded. */
  private _gap: {
    from: number;
    to: number;
    message: string;
  } | undefined;

  private _gapTimer: ReturnType<typeof setInterval> | undefined;
  /** Kept over `reset`: opening again resets, and one piece gets one new open. */
  private readonly _reopenedFor = new Set<string>();
  private _generation = 0;
  /** When each piece that is still being made was missed first. */
  private readonly _awaited = new Map<string, number>();
  private _awaitTimer: ReturnType<typeof setTimeout> | undefined;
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
      isNative: () => !_host.hls(),
      onLost: (status) => this._lost(status),
      onWaiting: () => this._warn(STALLED, 'network_unreachable', 'Waiting for the server.'),
      onSlow: () => this._warn('core:network/slow-line', 'line_too_slow', 'The line is too slow for this stream.'),
      onStanding: () => this._warn('core:media/stalled', 'source_corrupt', 'The picture stands and nothing more is asked for.'),
      onStuck: () => this._end('core:media/stalled', 'source_corrupt', 'The picture stood and nothing more was asked for.'),
    });
  }

  private _lost(status: number | undefined): void {
    const reason = status === undefined
      ? 'network_unreachable'
      : reasonOfStatus(status);
    const code = reason === 'server_error'
      ? SERVER_ERROR
      : STALLED;
    const element = this._host.element();

    // A pending native load can emit stalled after itemFailed and restore the spinner.
    if (!this._host.hls() && this._host.isLoading() && element instanceof HTMLMediaElement) {
      resetMediaElement(element);
    }

    this._end(code, reason, 'Nothing came in for too long.');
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
    this._generation++;
    this._watch.reset();
    this._missing.clear();
    this._jumps.clear();
    this._triedAgain.clear();
    this._leftOut.clear();
    this._playlistTries = 0;
    this._isOver = false;
    clearTimeout(this._retryTimer);
    this._retryTimer = undefined;
    this._endWait();
    this._endSignIn();
  }

  /** Another source: what was known about the pieces of the last one is gone. */
  forget(): void {
    this.reset();
    this._reopenedFor.clear();
    clearInterval(this._gapTimer);
    this._gapTimer = undefined;
    this._gap = undefined;
  }

  /** A piece came in: the source is well again. */
  loaded(): void {
    this._missing.clear();
    this._triedAgain.clear();
    this._playlistTries = 0;
    this._isOver = false;
    this._endWait();
    this._endSignIn();
  }

  /** hls.js holds one picture over an unmarked timestamp jump, so open again with a break there. */
  entered({
    sn,
    startDTS,
    endDTS,
    tagList,
  }: HlsReadPiece): void {
    const listed = Number(tagList?.find(([tag]) => tag === 'INF')?.[1]);
    const read = (endDTS ?? Number.NaN) - (startDTS ?? Number.NaN);

    this._breakAt(sn, read - listed);
  }

  private _breakAt(sn: HlsReadPiece['sn'], offBy: number): void {
    if (typeof sn === 'number' && !this._jumps.has(sn) && offBy > TIMESTAMP_JUMP_SECONDS) {
      this._jumps.add(sn);
      this._host.openAgain();
    }
  }

  /** After a jump back hls.js lays a piece over earlier ones, and that much of the film is lost. */
  placed({
    sn,
    startDTS,
    playlistOffset,
  }: HlsReadPiece): void {
    // A live window slides, so its places in the playlist say nothing about the timeline.
    if (this._host.isGrowing?.()) return;

    this._breakAt(sn, (playlistOffset ?? Number.NaN) - (startDTS ?? Number.NaN));
  }

  /** A playlist was read: every break found before is put into it again. */
  listed(pieces: Array<{ sn?: number | string; cc: number }>): void {
    for (const piece of pieces) {
      const { sn } = piece;

      if (typeof sn === 'number') {
        piece.cc += [...this._jumps].filter((jump) => jump <= sn).length;
      }
    }
  }

  /** `true` when the failure is dealt with here. */
  takes(failure: HlsFailure): boolean {
    const status = failure.response?.code ?? 0;

    if (this._isOver)
      return true;

    if (failure.details === 'bufferNudgeOnStall') {
      this._watch.nudged();

      return false;
    }

    if (failure.details === 'levelEmptyError') {
      this._end(EMPTY_PLAYLIST, 'source_corrupt', 'The playlist names no pieces.');

      return true;
    }

    if (status === 401 && !this._host.isLoading())
      return this._renewSignIn();

    // hls.js never calls a missing piece fatal when it has one rendition, and asks for it forever.
    if (failure.details === 'fragLoadError' && (status === 404 || status === 410))
      return this._absentPiece(failure, status);

    if (failure.details === 'bufferAppendNoProgress')
      return this._reopenForEmptyPiece(failure.frag);

    if (!failure.fatal)
      return false;

    // Once it plays, hls.js loads a playlist again on startLoad(), which the outage ladder does.
    if (PLAYLIST_FAILURE.test(failure.details))
      return this._host.isLoading() && this._retryPlaylist(failure.details, status);

    return false;
  }

  /** hls.js keeps such a piece as loaded; a new open reads the pieces in one run. */
  private _reopenForEmptyPiece(frag: HlsFailure['frag']): boolean {
    const start = frag?.start ?? 0;
    const end = start + (frag?.duration ?? 0);
    const piece = `${this._host.url()}:${frag?.sn}`;

    // hls.js reports a full piece too when the buffer already held it.
    const alreadyPlayed = end <= this._host.element().currentTime;
    const alreadyBuffered = this._isBuffered((start + end) / 2);

    if (alreadyPlayed || alreadyBuffered)
      return false;

    if (this._reopenedFor.has(piece)) {
      if (!this._host.lowerLevel || !frag?.level)
        return false;

      this._host.lowerLevel(frag.level);

      return true;
    }

    this._reopenedFor.add(piece);
    this._host.openAgain();

    return true;
  }

  private _isBuffered(time: number): boolean {
    const { buffered } = this._host.element();

    for (let index = 0; index < (buffered?.length ?? 0); index++) {
      if (buffered!.start(index) <= time && time <= buffered!.end(index))
        return true;
    }

    return false;
  }

  private _absentPiece(failure: HlsFailure, status: number): boolean {
    const piece = `${failure.frag?.type}:${failure.frag?.sn}`;

    // 404 is "not made yet"; 410 says it is gone for good.
    if (status === 404 && this._isStillMade(piece))
      return this._awaitPiece(failure.fatal);

    // hls.js does not ask again for a piece right behind a gap, so its first refusal counts.
    if (!failure.fatal && !this._triedAgain.has(piece) && !this._followsGap(failure.frag)) {
      this._triedAgain.add(piece);

      return false;
    }

    return this._skipPiece(failure);
  }

  private _followsGap(frag: HlsFailure['frag']): boolean {
    return typeof frag?.sn === 'number' && this._leftOut.has(`${frag.level}:${frag.type}:${frag.sn - 1}`);
  }

  private _isStillMade(piece: string): boolean {
    if (!this._options.isMadeNow?.() && !this._host.isGrowing?.())
      return false;

    const since = this._awaited.get(piece) ?? Date.now();

    this._awaited.set(piece, since);

    return Date.now() - since < this.limits().noLineSeconds * 1_000;
  }

  /** hls.js asks again by itself until it calls the failure fatal. */
  private _awaitPiece(isFatal: boolean): boolean {
    this._watch.heard();

    if (!isFatal)
      return false;

    this._awaitTimer ??= setTimeout(() => {
      this._awaitTimer = undefined;
      this._host.hls()?.startLoad();
    }, MADE_PIECE_RETRY_MS);

    return true;
  }

  private _endWait(): void {
    this._awaited.clear();
    clearTimeout(this._awaitTimer);
    this._awaitTimer = undefined;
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
        id: this._host.backendId?.() ?? 'html5',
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
    const generation = this._generation;
    const url = this._host.url();
    const reason = status === 0
      ? await reasonOfLostPlaylist(url, status, this._options.fetch ?? globalThis.fetch)
      : reasonOfStatus(status);

    // Another source may be loading by now.
    if (generation === this._generation && this._host.url() === url) {
      this._end(details, reason, `The playlist did not load: ${details}`);
    }
  }

  private _skipPiece({ frag }: HlsFailure): boolean {
    if (!frag)
      return false;

    const place = `${frag.level}:${frag.type}:${frag.sn}`;

    // Without its init piece nothing more of the source plays. A piece that was left out and
    // fails again is such a case too: hls.js names the piece that needs the init piece.
    if (typeof frag.sn !== 'number' || this._leftOut.has(place)) {
      this._endAtGap(this._bufferedEnd(), Number.POSITIVE_INFINITY, 'A piece of the media is missing.');

      return true;
    }

    this._leftOut.set(place, frag.start);
    this._missing.add(frag.sn);
    // Without the tag hls.js takes the mark back and asks for the piece again.
    frag.gap = true;
    frag.tagList?.push(['GAP']);

    if (this._missing.size >= this.limits().missingPiecesInARow) {
      const to = (frag.start ?? 0) + (frag.duration ?? 0);

      this._endAtGap(this._gapStart(frag.level, frag.type, frag.sn), to, 'Several pieces in a row are missing.');

      return true;
    }

    // Nothing is left to play on with, and the picture would stand at the gap.
    if (this._isTailGone(frag.level ?? 0, frag.sn)) {
      this._endAtGap(this._gapStart(frag.level, frag.type, frag.sn), Number.POSITIVE_INFINITY, 'The last piece is missing.');

      return true;
    }

    // Inside a gap that already ends the source, nothing goes on after this piece.
    if (this._gap && (frag.start ?? 0) >= this._gap.from && (frag.start ?? 0) < this._gap.to)
      return true;

    this._warn(MEDIA_ABSENT, 'source_missing', 'A piece of the media is missing; playback goes on after it.');
    // With nothing loaded yet hls.js waits at the gap, so it is told to start after it.
    const isFirst = this._host.isLoading() &&
      frag.start !== undefined && frag.duration !== undefined;

    this._host.hls()?.startLoad(isFirst
      ? frag.start! + frag.duration!
      : undefined);

    return true;
  }

  /** Where the run of left out pieces that ends at `sn` starts. */
  private _gapStart(
    level: number | undefined,
    type: string | undefined,
    sn: number,
  ): number | undefined {
    let first = sn;

    while (this._leftOut.has(`${level}:${type}:${first - 1}`)) {
      first--;
    }

    return this._leftOut.get(`${level}:${type}:${first}`);
  }

  private _bufferedEnd(): number | undefined {
    const { buffered, currentTime } = this._host.element();

    for (let index = 0; index < (buffered?.length ?? 0); index++) {
      if (buffered!.start(index) <= currentTime && currentTime < buffered!.end(index))
        return buffered!.end(index);
    }

    return undefined;
  }

  /** Ends the source each time the playhead gets to the gap, or at once with nothing before it. */
  private _endAtGap(from: number | undefined, to: number, message: string): void {
    if (from === undefined) {
      this._end(MEDIA_ABSENT, 'source_missing', message);

      return;
    }

    const isNew = this._gap === undefined;

    this._gap = {
      from,
      to,
      message,
    };

    this._gapTimer ??= setInterval(() => {
      if (!this._host.element().paused && this._isAtGap()) {
        this._endHeld();
      }
    }, GAP_LOOK_MS);

    if (this._isAtGap()) {
      this._endHeld();

      return;
    }

    if (isNew) {
      this._warn(MEDIA_ABSENT, 'source_missing', 'A piece of the media is missing; playback ends where it starts.');
      this._host.hls()?.startLoad();
    }
  }

  private _isAtGap(): boolean {
    const { currentTime, readyState = 4 } = this._host.element();
    const { from = Number.POSITIVE_INFINITY, to = 0 } = this._gap ?? {};

    const nearGap = readyState < 3 && currentTime >= from - GAP_NEAR_SECONDS;

    return currentTime < to && (currentTime >= from || nearGap);
  }

  private _endHeld(): void {
    this._host.hold();
    this._end(MEDIA_ABSENT, 'source_missing', this._gap?.message ?? '');
  }

  /** The last piece of a finished list is gone. */
  private _isTailGone(level: number, sn: number): boolean {
    const details = this._host.hls()?.levels?.[level]?.details;

    return details?.live === false && details.endSN === sn;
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
