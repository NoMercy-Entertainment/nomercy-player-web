// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { reasonOfLostPlaylist } from '../adapters/video-backend/playlist-retry';
import { PROBE_TIMEOUT_MS, probeSignal } from '../adapters/video-backend/probe-signal';

describe('a check request on a TV browser without AbortSignal.timeout', () => {
  beforeEach(() => {
    vi.useFakeTimers();

    vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => {
      throw new TypeError('AbortSignal.timeout is not a function');
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('ends when its time is over', () => {
    const signal = probeSignal();

    vi.advanceTimersByTime(PROBE_TIMEOUT_MS - 1);
    expect(signal.aborted).toBe(false);

    vi.advanceTimersByTime(1);
    expect(signal.aborted).toBe(true);
  });

  it('still tells a redirect loop from a lost line', async () => {
    const ask = vi.fn().mockResolvedValue({ type: 'opaqueredirect' });
    const reason = await reasonOfLostPlaylist('https://media.example.com/film.m3u8', 0, ask);

    expect(reason).toBe('server_error');
  });
});
