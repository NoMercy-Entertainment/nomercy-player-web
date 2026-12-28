// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { Verdict } from '../adapters/quality/verdicts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BUSY_AFTER_MS, FREE_AFTER_MS, ProcessorLoad } from '../adapters/quality/processor-load';
import { SourceJudge } from '../adapters/quality/source-judge';

type State = 'nominal' | 'fair' | 'serious' | 'critical';
type Listener = (records: Array<{ state: State }>) => void;

let tell: (state: State) => void;

function openBrowser(observe: () => Promise<void> = () => Promise.resolve()): void {
  vi.stubGlobal('PressureObserver', class {
    observe = observe;
    disconnect = (): void => { tell = () => {}; };

    constructor(listener: Listener) {
      tell = (state) => listener([{ state }]);
    }
  });
}

async function pictureVerdict(load: ProcessorLoad, width: number): Promise<Verdict | undefined> {
  const judge = new SourceJudge({
    host: () => ({
      opens: () => true,
      isTypeSupported: () => true,
      isUnreliable: () => false,
      screen: () => ({
        ranges: [],
        mapsRange: true,
      }),
      output: () => ({}),
      decodingInfo: async () => ({
        supported: true,
        smooth: true,
        powerEfficient: true,
      }),
    }),
    restrictions: () => load.restrictions(),
  });
  const { verdicts } = await judge.judge({
    id: 'film',
    url: 'https://example.com/film.m3u8',
    container: 'hls_fmp4',
    video: {
      codec: 'H264',
      width,
      height: Math.round(width * 9 / 16),
      frameRate: 24,
      bitDepth: 8,
      range: 'sdr',
    },
    sound: [],
  });

  return verdicts.video_decoder;
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('ProcessorLoad', () => {
  it.each(['serious', 'critical'] as const)('refuses a large picture for now when the load is %s', async (state) => {
    openBrowser();
    const load = new ProcessorLoad(() => {});

    load.start();
    tell(state);
    vi.advanceTimersByTime(BUSY_AFTER_MS);

    expect(await pictureVerdict(load, 2560)).toMatchObject({
      answer: 'no',
      reason: 'device_busy',
      lasts: 'now',
      property: 'load',
      source: 2560,
      device: 1920,
    });
  });

  it('keeps a picture that is light enough', async () => {
    openBrowser();
    const load = new ProcessorLoad(() => {});

    load.start();
    tell('critical');
    vi.advanceTimersByTime(BUSY_AFTER_MS);

    expect(await pictureVerdict(load, 1920)).toMatchObject({ reason: 'system_says_smooth' });
  });

  it('forgives a short peak', () => {
    openBrowser();
    const onChange = vi.fn();
    const load = new ProcessorLoad(onChange);

    load.start();
    tell('critical');
    vi.advanceTimersByTime(BUSY_AFTER_MS - 1);
    tell('fair');
    vi.advanceTimersByTime(FREE_AFTER_MS);

    expect([load.restrictions(), onChange.mock.calls.length]).toEqual([[], 0]);
  });

  it('gives the large picture back only after a long calm time, and tells it', () => {
    openBrowser();
    const seen: number[] = [];
    const load = new ProcessorLoad(() => seen.push(load.restrictions().length));

    load.start();
    tell('serious');
    vi.advanceTimersByTime(BUSY_AFTER_MS);
    tell('nominal');
    vi.advanceTimersByTime(FREE_AFTER_MS - 1);

    const before = [...seen];

    vi.advanceTimersByTime(1);

    expect([before, seen]).toEqual([[1], [1, 0]]);
  });

  it('restricts nothing when the page may not ask', async () => {
    openBrowser(() => Promise.reject(new Error('NotAllowedError')));
    const load = new ProcessorLoad(() => {});

    load.start();
    await vi.advanceTimersByTimeAsync(0);
    tell('critical');
    vi.advanceTimersByTime(BUSY_AFTER_MS);

    expect(load.restrictions()).toEqual([]);
  });

  it('restricts nothing after it stopped', () => {
    openBrowser();
    const load = new ProcessorLoad(() => {});

    load.start();
    tell('critical');
    load.stop();
    vi.advanceTimersByTime(BUSY_AFTER_MS);

    expect(load.restrictions()).toEqual([]);
  });
});
