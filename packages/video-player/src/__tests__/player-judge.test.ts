// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SourceVersion } from '@nomercy-entertainment/nomercy-player-core';
import type { VideoPlayerConfig } from '../types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NMVideoPlayer } from '../index';

/** hls.js plays this pair; for Safari's own player nobody measured it. */
const H265_IN_TRANSPORT_STREAM = {
  id: 'film',
  url: 'https://example.com/film.m3u8',
  container: 'hls_ts',
  video: {
    codec: 'H265',
    width: 1920,
    height: 1080,
  },
  sound: [],
} as const satisfies SourceVersion;

const PLAYER_ID = 'player-judge';

async function containerReason(config: VideoPlayerConfig): Promise<string | undefined> {
  const player = new NMVideoPlayer(PLAYER_ID).setup(config);
  const { container } = await player.judge(H265_IN_TRANSPORT_STREAM);

  await player.dispose();

  return container?.reason;
}

describe('judge() before the first load asks the way this player will open HLS', () => {
  beforeEach(() => {
    document.body.innerHTML = `<div id="${PLAYER_ID}"></div>`;
    vi.stubGlobal('MediaSource', class {});
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('probably');
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('Safari plays it itself, so nobody knows', async () => {
    expect(await containerReason({})).toBe('system_no_answer');
  });

  it('Safari with hls.js preferred opens it', async () => {
    expect(await containerReason({ preferHlsJs: true })).toBe('system_says_yes');
  });

  it('a browser without HLS of its own opens it with hls.js', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('');

    expect(await containerReason({})).toBe('system_says_yes');
  });
});
