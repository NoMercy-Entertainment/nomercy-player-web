// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { HostState, SourceVersion } from '@nomercy-entertainment/nomercy-player-core';
import type { VideoPlayerConfig } from '../types';
import { MemoryStorageBackend } from '@nomercy-entertainment/nomercy-player-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Html5VideoBackend } from '../adapters/video-backend/html5';
import { NMVideoPlayer } from '../index';

const PLAYER_ID = 'measured-storage';

const FILM = {
  id: 'film',
  url: 'https://example.com/film.m3u8',
  container: 'hls_fmp4',
  video: {
    codec: 'H265',
    width: 3840,
    height: 2160,
    frameRate: 24,
    bitDepth: 10,
    range: 'hdr10',
  },
  sound: [],
} as const satisfies SourceVersion;

/** The knowledge that a new player hands to its backend. */
async function hostStateOf(config: VideoPlayerConfig): Promise<HostState | undefined> {
  const setHostState = vi.spyOn(Html5VideoBackend.prototype, 'setHostState');
  const player = new NMVideoPlayer(PLAYER_ID).setup(config);

  player.backend();
  const host = setHostState.mock.lastCall?.[0];

  await host?.memory.ready();
  await player.dispose();

  return host;
}

describe('what playback showed on this device', () => {
  beforeEach(() => {
    document.body.innerHTML = `<div id="${PLAYER_ID}"></div>`;
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each([
    ['is known to the next player with the storage of the app', true, true, 'measured_decode_error'],
    ['ends with the player when the app gives no storage', false, true, undefined],
    ['is damage of a file when it did not fail from the start', true, false, undefined],
  ])('%s', async (_name, hasStorage, isFromStart, expected) => {
    const config = hasStorage
      ? { storage: new MemoryStorageBackend() }
      : {};
    const first = await hostStateOf(config);

    for (const url of ['https://example.com/one.m3u8', 'https://example.com/two.m3u8']) {
      await first?.memory.add({ ...FILM, url }, {
        reason: 'measured_decode_error',
        atSeconds: isFromStart
          ? 0
          : 312,
        isFromStart,
      });
    }

    const next = await hostStateOf(config);

    expect([next === first, next?.memory.find(FILM).picture?.reason]).toEqual([false, expected]);
  });

  it('counts only for the screen it was seen on', async () => {
    const host = await hostStateOf({});

    await host?.memory.add(FILM, {
      reason: 'measured_decode_error',
      atSeconds: 312,
    });

    const here = host?.memory.find(FILM).picture?.reason;

    vi.stubGlobal('screen', {
      width: 2560,
      height: 1440,
      colorDepth: 24,
    });

    expect([here, host?.memory.find(FILM)]).toEqual(['measured_decode_error', {}]);
  });
});
