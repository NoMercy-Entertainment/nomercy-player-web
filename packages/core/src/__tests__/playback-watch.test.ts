// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlaybackSample } from '../adapters/quality/playback-watch';
import type { MeasuredResult } from '../adapters/quality/source-judge';
import { describe, expect, it } from 'vitest';
import { PlaybackWatch } from '../adapters/quality/playback-watch';

type SampleAt = (second: number) => Partial<PlaybackSample>;

const FRAMES_PER_SECOND = 24;

/** A second of playback in a browser that counts neither frames nor sound. */
function uncounted(second: number): PlaybackSample {
  return {
    seconds: second,
    nowMs: second * 1000,
    isWatchable: true,
    bufferedAheadSeconds: 20,
  };
}

/** The reasons a watch gives when it looks one time per second. */
function reasonsOf(seconds: number, sampleAt: (second: number) => PlaybackSample): string[] {
  const watch = new PlaybackWatch();
  const results = Array.from({ length: seconds + 1 }, (_sample, second) =>
    watch.take(sampleAt(second)));

  return results.flatMap((result) =>
    result && result.reason !== 'measured_smooth'
      ? [`${result.reason} at ${result.atSeconds}`]
      : []);
}

/** Everything a watch tells about a source sampled for `seconds`, with all counts on. */
function findingsDuring(seconds: number, sampleAt: SampleAt): MeasuredResult[] {
  const watch = new PlaybackWatch();

  return Array.from({ length: seconds + 1 }, (_sample, second) =>
    watch.take({
      ...uncounted(second),
      frames: {
        presented: second * FRAMES_PER_SECOND,
        dropped: 0,
      },
      soundBytes: second * 1000,
      ...sampleAt(second),
    })).filter((result) => result !== undefined);
}

function reasonsDuring(seconds: number, sampleAt: SampleAt): string[] {
  return reasonsOf(seconds, (second) => ({
    ...uncounted(second),
    frames: {
      presented: second * FRAMES_PER_SECOND,
      dropped: 0,
    },
    soundBytes: second * 1000,
    ...sampleAt(second),
  }));
}

function dropping(share: number, fromSecond = 0, toSecond = Infinity): SampleAt {
  return (second) => {
    const bad = Math.max(Math.min(second, toSecond) - fromSecond, 0);
    const dropped = bad * FRAMES_PER_SECOND * share;

    return {
      frames: {
        presented: second * FRAMES_PER_SECOND - dropped,
        dropped,
      },
    };
  };
}

describe('PlaybackWatch', () => {
  it('has nothing to say about a source that plays', () => {
    expect(reasonsDuring(60, () => ({}))).toEqual([]);
  });

  it.each([
    { sample: { hasPicture: false }, reason: 'measured_black_picture' },
    { sample: { soundBuffers: 0 }, reason: 'measured_no_sound' },
  ])('detects $reason without byte or frame counters', ({ sample, reason }) => {
    expect(reasonsOf(5, (second) => ({ ...uncounted(second), ...sample }))).toEqual([`${reason} at 5`]);
  });

  it('sees sound without one frame of picture', () => {
    const [first] = reasonsDuring(6, () => ({
      frames: {
        presented: 0,
        dropped: 0,
      },
    }));

    expect(first).toBe('measured_black_picture at 5');
  });

  it('sees a picture without sound data', () => {
    expect(reasonsDuring(5, () => ({ soundBytes: 0 }))).toEqual(['measured_no_sound at 5']);
  });

  it('sees a clock that stands still while data is there', () => {
    const [first] = reasonsDuring(14, (second) => ({ seconds: Math.min(second, 3) }));

    expect(first).toBe('measured_decode_error at 3');
  });

  it('leaves a clock that waits for the network to the network', () => {
    expect(reasonsDuring(60, (second) => ({
      seconds: Math.min(second, 3),
      bufferedAheadSeconds: 0,
    }))).toEqual([]);
  });

  it('gives the player time to go on when the network comes back', () => {
    expect(reasonsDuring(40, (second) => ({
      seconds: second < 32
        ? Math.min(second, 3)
        : second - 29,
      bufferedAheadSeconds: second > 3 && second < 30
        ? 0
        : 20,
    }))).toEqual([]);
  });

  it('gives sound that was muted the same time to start as any other', () => {
    expect(reasonsOf(33, (second) =>
      second < 30
        ? uncounted(second)
        : {
            ...uncounted(second),
            soundBytes: 0,
          })).toEqual([]);
  });

  it('counts dropped frames from the moment the browser counts them', () => {
    expect(reasonsOf(20, (second) =>
      second < 10
        ? uncounted(second)
        : {
            ...uncounted(second),
            ...dropping(0.2)(second),
          })).toEqual(['measured_dropped_frames at 20']);
  });

  it('sees one in five frames dropped for ten seconds', () => {
    expect(reasonsDuring(10, dropping(0.2))).toEqual(['measured_dropped_frames at 10']);
  });

  it('forgives one bad moment', () => {
    expect(reasonsDuring(30, dropping(0.6, 5, 9))).toEqual([]);
  });

  it('measures nothing while paused, hidden or seeking', () => {
    expect(reasonsDuring(60, () => ({
      isWatchable: false,
      soundBytes: 0,
    }))).toEqual([]);
  });

  it('gives no verdict on what the browser does not count', () => {
    expect(reasonsOf(30, uncounted)).toEqual([]);
  });

  it.each<[string, SampleAt, number, boolean]>([
    ['no picture', () => ({
      frames: {
        presented: 0,
        dropped: 0,
      },
    }), 5, true],
    ['no sound', () => ({ soundBytes: 0 }), 5, true],
    ['a clock that stops', (second) => ({ seconds: Math.min(second, 3) }), 13, false],
    ['stutter from the first frame', dropping(0.2), 10, true],
    ['stutter that begins later', dropping(0.6, 60), 70, false],
  ])('says whether %s was there from the start', (_name, sampleAt, seconds, isFromStart) => {
    const bad = findingsDuring(seconds, sampleAt).find((result) => result.reason !== 'measured_smooth');

    expect(bad?.isFromStart).toBe(isFromStart);
  });

  it('tells once what played well', () => {
    expect(findingsDuring(60, () => ({}))).toEqual([{
      reason: 'measured_smooth',
      atSeconds: 15,
      parts: ['picture', 'sound'],
    }]);
  });

  it('tells nothing good about frames that are being dropped', () => {
    expect(findingsDuring(20, dropping(0.2)).map((result) => result.reason))
      .not.toContain('measured_smooth');
  });
});
