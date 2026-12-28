// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { MeasuredResult } from './source-judge';

export interface PlaybackWatchLimits {
  /** Seconds of playback without one frame, or without sound data, before it counts. */
  emptySeconds: number;
  /** Seconds the clock stands still while data is there. */
  frozenSeconds: number;
  /** Seconds of playback in one count of dropped frames. */
  frameWindowSeconds: number;
  /** Share of dropped frames that a viewer sees as stutter. */
  droppedFrameShare: number;
  /** Counts in a row above that share; one bad moment is no verdict. */
  droppedWindows: number;
}

export const DEFAULT_WATCH_LIMITS = {
  emptySeconds: 5,
  frozenSeconds: 10,
  frameWindowSeconds: 5,
  droppedFrameShare: 0.15,
  droppedWindows: 2,
} as const satisfies PlaybackWatchLimits;

/** Data this far ahead of the playhead, in seconds, means that the network is not the cause. */
const DATA_AHEAD_SECONDS = 2;

/** One look at the player. A value this browser does not count is left out. */
export interface PlaybackSample {
  /** Position in the source. */
  seconds: number;
  /** A clock that only goes forward. */
  nowMs: number;
  /** `false` when paused, seeking, hidden or fast: nothing is measured then. */
  isWatchable: boolean;
  bufferedAheadSeconds: number;
  /** Counted since the source started. Left out when the source has no picture. */
  frames?: { presented: number; dropped: number };
  /** Decoded since the source started. Left out when it has no sound, or is muted. */
  soundBytes?: number;
}

/** Sound that was muted, or frames that were not counted, start to count from now. */
function isCountedLike(sample: PlaybackSample, before: PlaybackSample): boolean {
  return (sample.frames === undefined) === (before.frames === undefined) &&
    (sample.soundBytes === undefined) === (before.soundBytes === undefined);
}

/** Sees from samples of the player when a source does not come out as it should. */
export class PlaybackWatch {
  private readonly _limits: PlaybackWatchLimits;
  private _first: PlaybackSample | undefined;
  private _moved: PlaybackSample | undefined;
  private _window: PlaybackSample | undefined;
  private _droppedWindows = 0;

  constructor(limits: Partial<PlaybackWatchLimits> = {}) {
    this._limits = {
      ...DEFAULT_WATCH_LIMITS,
      ...limits,
    };
  }

  /** Another source plays, or the same one from another place. */
  restart(): void {
    this._first = undefined;
    this._moved = undefined;
    this._window = undefined;
    this._droppedWindows = 0;
  }

  take(sample: PlaybackSample): MeasuredResult | undefined {
    if (!sample.isWatchable) {
      this.restart();

      return undefined;
    }

    if (this._moved && !isCountedLike(sample, this._moved)) {
      this.restart();
    }

    this._first ??= sample;
    this._window ??= sample;

    const isWaitingForData = sample.bufferedAheadSeconds < DATA_AHEAD_SECONDS;

    if (isWaitingForData || sample.seconds !== this._moved?.seconds) {
      this._moved = sample;
    }

    const reason = this._reasonOf(sample, this._first, this._moved);

    return reason && {
      reason,
      atSeconds: sample.seconds,
    };
  }

  private _reasonOf(
    sample: PlaybackSample,
    first: PlaybackSample,
    moved: PlaybackSample,
  ): MeasuredResult['reason'] | undefined {
    const { emptySeconds, frozenSeconds } = this._limits;

    if (sample.nowMs - moved.nowMs >= frozenSeconds * 1000)
      return 'measured_decode_error';

    if (sample.seconds - first.seconds >= emptySeconds) {
      if (sample.frames?.presented === 0)
        return 'measured_black_picture';

      if (sample.soundBytes === 0)
        return 'measured_no_sound';
    }

    return this._isStuttering(sample)
      ? 'measured_dropped_frames'
      : undefined;
  }

  private _isStuttering(sample: PlaybackSample): boolean {
    const { frameWindowSeconds, droppedFrameShare, droppedWindows } = this._limits;
    const start = this._window;

    if (!start?.frames || !sample.frames)
      return false;

    if (sample.seconds - start.seconds < frameWindowSeconds)
      return false;

    const dropped = sample.frames.dropped - start.frames.dropped;
    const total = dropped + sample.frames.presented - start.frames.presented;

    this._window = sample;

    this._droppedWindows = total > 0 && dropped / total > droppedFrameShare
      ? this._droppedWindows + 1
      : 0;

    return this._droppedWindows >= droppedWindows;
  }
}
