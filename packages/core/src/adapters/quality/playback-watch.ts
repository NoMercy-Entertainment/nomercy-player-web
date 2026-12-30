// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { MeasuredPart, MeasuredResult } from './source-judge';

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
  hasPicture?: boolean;
  soundBuffers?: number;
}

function soundCount(sample: PlaybackSample): number | undefined {
  return sample.soundBytes ?? sample.soundBuffers;
}

function pictureSeen(sample: PlaybackSample): boolean | undefined {
  if (sample.hasPicture !== undefined)
    return sample.hasPicture;

  return sample.frames && sample.frames.presented > 0;
}

/** Sound that was muted, or frames that were not counted, start to count from now. */
function isCountedLike(sample: PlaybackSample, before: PlaybackSample): boolean {
  return (sample.frames === undefined) === (before.frames === undefined) &&
    (sample.hasPicture === undefined) === (before.hasPicture === undefined) &&
    (soundCount(sample) === undefined) === (soundCount(before) === undefined);
}

/** Sees from samples of the player when a source does not come out as it should. */
export class PlaybackWatch {
  private readonly _limits: PlaybackWatchLimits;
  private _first: PlaybackSample | undefined;
  private _moved: PlaybackSample | undefined;
  private _window: PlaybackSample | undefined;
  private _droppedWindows = 0;
  private _isProven = false;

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
    this._isProven = false;
  }

  /** A finding, or one time `measured_smooth` when the source is seen to come out as it should. */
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

    if (!reason)
      return this._proofOf(sample, this._first);

    return {
      reason,
      atSeconds: sample.seconds,
      isFromStart: this._isFromStart(reason, sample),
    };
  }

  /** No picture or sound counts since the source started; stutter is judged over the same span. */
  private _isFromStart(reason: MeasuredResult['reason'], { frames }: PlaybackSample): boolean {
    if (reason !== 'measured_dropped_frames')
      return reason !== 'measured_decode_error';

    return frames !== undefined &&
      frames.dropped / (frames.dropped + frames.presented) > this._limits.droppedFrameShare;
  }

  private _proofOf(sample: PlaybackSample, first: PlaybackSample): MeasuredResult | undefined {
    const { frameWindowSeconds, droppedWindows } = this._limits;
    const parts: MeasuredPart[] = [];

    if (pictureSeen(sample)) {
      parts.push('picture');
    }

    const sound = soundCount(sample);

    if (sound !== undefined && sound > 0) {
      parts.push('sound');
    }

    const isLongEnough = sample.seconds - first.seconds >= frameWindowSeconds * (droppedWindows + 1);

    if (this._isProven || !isLongEnough || this._droppedWindows > 0 || parts.length === 0)
      return undefined;

    this._isProven = true;

    return {
      reason: 'measured_smooth',
      atSeconds: sample.seconds,
      parts,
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
      if (pictureSeen(sample) === false)
        return 'measured_black_picture';

      if (soundCount(sample) === 0)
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
