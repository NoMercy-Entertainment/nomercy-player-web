// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlaybackSample } from '../adapters/quality/playback-watch';
import { describe, expect, it } from 'vitest';
import { PlaybackWatch } from '../adapters/quality/playback-watch';

type SampleAt = (second: number) => Partial<PlaybackSample>;

const FRAMES_PER_SECOND = 24;

/** The reasons a watch gives when it looks one time per second. */
function reasonsDuring(seconds: number, sampleAt: SampleAt): string[] {
  const watch = new PlaybackWatch();

  return Array.from({ length: seconds + 1 }, (_sample, second) =>
    watch.take({
      seconds: second,
      nowMs: second * 1000,
      isWatchable: true,
      bufferedAheadSeconds: 20,
      frames: {
        presented: second * FRAMES_PER_SECOND,
        dropped: 0,
      },
      soundBytes: second * 1000,
      ...sampleAt(second),
    })).flatMap((result) =>
    result
      ? [`${result.reason} at ${result.atSeconds}`]
      : []);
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
    const watch = new PlaybackWatch();
    const results = [0, 30].map((second) => watch.take({
      seconds: second,
      nowMs: second * 1000,
      isWatchable: true,
      bufferedAheadSeconds: 20,
    }));

    expect(results).toEqual([undefined, undefined]);
  });
});
