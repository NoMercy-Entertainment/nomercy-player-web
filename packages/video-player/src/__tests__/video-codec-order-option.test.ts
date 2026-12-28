// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { VideoPlayerConfig } from '../types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Html5VideoBackend } from '../adapters/video-backend/html5';
import { NMVideoPlayer } from '../index';

const PLAYER_ID = 'video-codec-order';

describe('NMVideoPlayer videoCodecOrder option', () => {
  beforeEach(() => {
    document.body.innerHTML = `<div id="${PLAYER_ID}"></div>`;
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it.each([
    ['the order of the app', { videoCodecOrder: ['H264'] }, ['H264']],
    ['no order when none is set, so the default holds', {}, undefined],
  ] as const satisfies Array<[string, VideoPlayerConfig, ReadonlyArray<string> | undefined]>)(
    'passes %s to the backend',
    async (_name, config, expected) => {
      const setOrder = vi.spyOn(Html5VideoBackend.prototype, 'setVideoCodecOrder');
      const player = new NMVideoPlayer(PLAYER_ID).setup(config);

      player.backend();
      await player.dispose();

      expect(setOrder.mock.calls).toEqual([[expected]]);
    },
  );
});
