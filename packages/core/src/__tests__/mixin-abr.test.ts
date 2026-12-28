// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Slice 03 — consequence-pinning tests for `abrMethods`.
 *
 * Pinned consequences:
 *  1. `bandwidth()` returns 0 before any estimator is set.
 *  2. `bandwidthEstimator(fn)` stores the function; `bandwidthEstimator()` returns it.
 *  3. `canPlay({ contentType })` returns an object with `{ supported: boolean }` shape.
 *  4. `bandwidthEstimator(fn)` makes `bandwidth()` return `fn()`'s value — the
 *     override actually feeds the getter, not just a separate cache slot.
 *  5. `bandwidth()` falls through to the active backend's own
 *     `bandwidthEstimate()` when no consumer override is set.
 *  6. A consumer-set `bandwidthEstimator(fn)` still wins over a wired
 *     backend estimate.
 *  7. `bandwidth()` returns 0 (never `NaN`) when the wired backend has no
 *     `bandwidthEstimate` capability.
 */

import type { PlaybackCapabilities, SourceVersion, Verdicts } from '../index';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CONTAINERS } from '../adapters/quality/source-offer';
import {
  composeMixins,
  playerCoreMethods,
  setPlayerAudioContext,
} from '../index';
import { MockPlayerBase } from './helpers/mock-player-base';

class MockPlayer extends MockPlayerBase {
  declare setup: (config: any) => this;
  declare ready: () => Promise<void>;
  declare dispose: () => void;
  declare bandwidth: () => number;
  declare bandwidthEstimator: { (): (() => number) | undefined; (fn: () => number): void };
  declare canPlay: (profile: {
    contentType: string;
    width?: number;
    height?: number;
    bitrate?: number;
    framerate?: number;
  }) => Promise<{
    supported: boolean;
    smooth: boolean;
    powerEfficient: boolean;
  }>;

  declare capabilities: () => Promise<PlaybackCapabilities>;
  declare judge: (source: SourceVersion) => Promise<Verdicts>;
}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

function makePlayer(divId: string): MockPlayer {
  const div = document.createElement('div');

  div.id = divId;
  document.body.appendChild(div);

  return new MockPlayer(divId);
}

const FILM = {
  id: 'film',
  url: 'https://example.com/film.mp4',
  container: 'mp4',
  bitrate: 8_000_000,
  sound: [],
} as const satisfies SourceVersion;

interface BandwidthBackend {
  bandwidthEstimate?: () => number;
  measuredBandwidth?: () => number | undefined;
}

function wireBackend(player: MockPlayer, backend: BandwidthBackend): void {
  (player as unknown as { backend: () => unknown }).backend = (): unknown => backend;
}

describe('abrMethods (slice 03)', () => {
  beforeEach(() => {
    MockPlayer._resetRegistry();
  });

  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
  });

  it('bandwidth() returns 0 before any estimator is wired', () => {
    const player = makePlayer('abr-1');

    const result = player.bandwidth();

    expect(result).toBe(0);
  });

  it('bandwidthEstimator(fn) stores the function; bandwidthEstimator() returns that exact reference', () => {
    const player = makePlayer('abr-2');
    const estimator = (): number => 1234;

    player.bandwidthEstimator(estimator);
    const stored = player.bandwidthEstimator();

    expect(stored).toBe(estimator);
  });

  it('canPlay({ contentType }) returns an object with a boolean `supported` field', async () => {
    const player = makePlayer('abr-3');

    const result = await player.canPlay({ contentType: 'video/mp4' });

    expect(result).toBeDefined();
    expect(typeof result.supported).toBe('boolean');
  });

  it('bandwidthEstimator(fn) makes bandwidth() return fn()\'s value', () => {
    const player = makePlayer('abr-4');

    player.bandwidthEstimator(() => 12_345);

    expect(player.bandwidth()).toBe(12_345);
  });

  it('bandwidth() returns the backend\'s live bandwidthEstimate() when no estimator is wired', () => {
    const player = makePlayer('abr-5');

    wireBackend(player, { bandwidthEstimate: () => 2_500_000 });

    expect(player.bandwidth()).toBe(2_500_000);
  });

  it('a consumer-set bandwidthEstimator(fn) wins over a wired backend estimate', () => {
    const player = makePlayer('abr-6');

    wireBackend(player, { bandwidthEstimate: () => 2_500_000 });

    player.bandwidthEstimator(() => 999);

    expect(player.bandwidth()).toBe(999);
  });

  it('bandwidth() returns 0 when the wired backend has no bandwidthEstimate capability', () => {
    const player = makePlayer('abr-7');

    wireBackend(player, {});

    expect(player.bandwidth()).toBe(0);
  });

  it('judge() says that nobody measured the connection while hls.js only has its default', async () => {
    const player = makePlayer('abr-8');

    wireBackend(player, {
      bandwidthEstimate: () => 500_000,
      measuredBandwidth: () => undefined,
    });

    const { line } = await player.judge(FILM);

    expect(line?.reason).toBe('line_not_measured');
  });

  it.each([
    [3_000_000, 'line_too_slow'],
    [8_000_000, 'line_fits'],
  ] as const)('judge() compares the film with a measured connection of %d', async (measured, reason) => {
    const player = makePlayer('abr-9');

    wireBackend(player, { measuredBandwidth: () => measured });
    const { line } = await player.judge(FILM);

    expect(line?.reason).toBe(reason);
  });

  it('judge() hears about the output from the audio context of the player', async () => {
    const player = makePlayer('abr-12');
    const film = {
      ...FILM,
      sound: [{
        codec: 'Aac',
        channels: 6,
      }],
    };
    const stereo: AudioContext = Object.assign(Object.create(null), {
      sampleRate: 48_000,
      destination: {
        channelCount: 2,
        maxChannelCount: 2,
      },
    });
    const before = await player.judge(film);

    setPlayerAudioContext(player, stereo);
    const after = await player.judge(film);

    expect([before.sound_output?.reason, after.sound_output?.reason])
      .toEqual(['output_plays', 'output_downmixed']);
  });

  it('judge() believes the estimator of the app before the backend', async () => {
    const player = makePlayer('abr-10');

    wireBackend(player, { measuredBandwidth: () => 3_000_000 });
    player.bandwidthEstimator(() => 9_000_000);
    const { line } = await player.judge(FILM);

    expect(line?.reason).toBe('line_fits');
  });

  it('capabilities() names every container with a verdict', async () => {
    const { containers } = await makePlayer('abr-11').capabilities();

    expect(Object.keys(containers)).toEqual(CONTAINERS.filter((name) => name !== 'other'));
  });
});
