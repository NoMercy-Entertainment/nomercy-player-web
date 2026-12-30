// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Metrics instrumentation lock-in.
 *
 * Tests the per-event hooks installed during `setup()`:
 *  - TTFF (time-to-first-frame): captured on first `play` → `firstFrame` pair.
 *  - joinTime: ready→firstFrame total.
 *  - rebufferRatio: cumulative `backend:waiting` durations / session duration.
 *  - Periodic `playback:metrics` emit per `metricsIntervalMs`.
 *
 * Runs on a fake clock, so a busy machine cannot change a measured time.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  composeMixins,
  playerCoreMethods,
} from '../index';
import { MockPlayerBase } from './helpers/mock-player-base';

class MockPlayer extends MockPlayerBase {
  declare setup: (config: any) => this;
  declare ready: () => Promise<void>;
  declare dispose: () => void;
  declare metrics: () => any;
  declare recordMetric: (name: string, value: number) => void;
}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

function make(divId: string, opts?: any): MockPlayer {
  const div = document.createElement('div');

  div.id = divId;
  document.body.appendChild(div);

  return new MockPlayer(divId).setup(opts ?? {});
}

describe('metrics instrumentation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    MockPlayer._resetRegistry();
  });

  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
    vi.useRealTimers();
  });

  it('records TTFF on the first play → firstFrame pair', async () => {
    const mockPlayer = make('m1', { metricsIntervalMs: 0 });

    await mockPlayer.ready();

    expect(mockPlayer.metrics().ttff).toBe(0);

    mockPlayer.emit('play', {});
    vi.advanceTimersByTime(30);
    mockPlayer.emit('firstFrame');

    expect(mockPlayer.metrics().ttff).toBe(30);

    expect(mockPlayer.metrics()).toMatchObject({
      ttffMs: 30,
      startupSeconds: 0.03,
      ttfbMs: null,
    });
  });

  it('does not overwrite TTFF on a second play→firstFrame pair', async () => {
    const mockPlayer = make('m2', { metricsIntervalMs: 0 });

    await mockPlayer.ready();

    mockPlayer.emit('play', {});
    vi.advanceTimersByTime(20);
    mockPlayer.emit('firstFrame');

    // Second play+frame — should NOT reset TTFF.
    mockPlayer.emit('play', {});
    vi.advanceTimersByTime(50);
    mockPlayer.emit('firstFrame');

    expect(mockPlayer.metrics().ttff).toBe(20);
  });

  it('records joinTime as ready→firstFrame elapsed', async () => {
    const mockPlayer = make('m3', { metricsIntervalMs: 0 });

    await mockPlayer.ready();

    expect(mockPlayer.metrics().joinTime).toBe(0);

    vi.advanceTimersByTime(10);
    mockPlayer.emit('play', {});
    vi.advanceTimersByTime(25);
    mockPlayer.emit('firstFrame');

    expect(mockPlayer.metrics().joinTime).toBe(35);
    expect(mockPlayer.metrics().joinTimeMs).toBe(35);
  });

  it('accumulates rebufferRatio across multiple stalls', async () => {
    const mockPlayer = make('m4', { metricsIntervalMs: 0 });

    await mockPlayer.ready();

    expect(mockPlayer.metrics().rebufferRatio).toBe(0);

    // Stall 1
    mockPlayer.emit('backend:waiting');
    vi.advanceTimersByTime(30);
    mockPlayer.emit('backend:loaded');

    vi.advanceTimersByTime(40);

    // Stall 2
    mockPlayer.emit('backend:waiting');
    vi.advanceTimersByTime(30);
    mockPlayer.emit('play', {});

    expect(mockPlayer.metrics().rebufferRatio).toBeCloseTo(0.6);
    expect(mockPlayer.metrics()).toMatchObject({ bufferingEvents: 2, bufferingSeconds: 0.06 });
  });

  it('says that the engine waits or stalled when the player does', async () => {
    const mockPlayer = make('m6', { metricsIntervalMs: 0 });

    await mockPlayer.ready();

    const told: string[] = [];

    mockPlayer.on('backend:waiting', () =>
      told.push('waiting'));

    mockPlayer.on('backend:stalled', (data: { time: number }) =>
      told.push(`stalled ${data.time}`));

    mockPlayer.emit('waiting');
    mockPlayer.emit('stalled');

    expect(told).toEqual(['waiting', 'stalled 0']);
  });

  it('counts a dry stream until the player plays again, not a load or a seek', async () => {
    const mockPlayer = make('m7', { metricsIntervalMs: 0 });

    await mockPlayer.ready();

    // The wait of a new item, then of a seek.
    for (const start of ['item', 'seek']) {
      mockPlayer.emit(start, {});
      mockPlayer.emit('waiting');
      vi.advanceTimersByTime(20);
      mockPlayer.emit('canplay');
      mockPlayer.emit('playing');
    }

    mockPlayer.emit('waiting');
    vi.advanceTimersByTime(60);
    mockPlayer.emit('playing');

    expect(mockPlayer.metrics().rebufferRatio).toBeCloseTo(0.6);
  });

  it('recordMetric writes custom fields to the snapshot', async () => {
    const mockPlayer = make('m5', { metricsIntervalMs: 0 });

    await mockPlayer.ready();

    mockPlayer.recordMetric('customFoo', 42);
    expect(mockPlayer.metrics().customFoo).toBe(42);
    const snapshot = mockPlayer.metrics();

    mockPlayer.recordMetric('customFoo', 55);
    expect(snapshot.custom).toEqual({ customFoo: 42 });
    expect(mockPlayer.metrics().custom).toEqual({ customFoo: 55 });
  });

  it('records milliseconds under either time name', async () => {
    const player = make('metric-alias');

    await player.ready();

    player.recordMetric('ttffMs', 1250);
    player.recordMetric('ttfbMs', 125);
    player.recordMetric('joinTimeMs', 1400);

    expect(player.metrics()).toMatchObject({
      ttff: 1250,
      ttfb: 125,
      joinTime: 1400,
      startupSeconds: 1.25,
      custom: {},
    });
  });

  it('metrics() snapshot includes a fresh sessionDurationMs', async () => {
    const mockPlayer = make('m6', { metricsIntervalMs: 0 });

    await mockPlayer.ready();

    vi.advanceTimersByTime(30);

    expect(mockPlayer.metrics().sessionDurationMs).toBe(30);
  });

  it('periodic playback:metrics emit fires per metricsIntervalMs', async () => {
    const mockPlayer = make('m7', { metricsIntervalMs: 50 });

    await mockPlayer.ready();

    const onMetrics = vi.fn();

    mockPlayer.on('playback:metrics', onMetrics);
    vi.advanceTimersByTime(130);

    expect(onMetrics).toHaveBeenCalledTimes(2);
  });

  it('metricsIntervalMs: 0 disables periodic emit', async () => {
    const mockPlayer = make('m8', { metricsIntervalMs: 0 });

    await mockPlayer.ready();

    const onMetrics = vi.fn();

    mockPlayer.on('playback:metrics', onMetrics);
    vi.advanceTimersByTime(60_000);

    expect(onMetrics).not.toHaveBeenCalled();
  });
});
