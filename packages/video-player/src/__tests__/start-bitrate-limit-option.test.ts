// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** `startBitrateLimit` is a public player option; the backend gets it before the first load. */

import type { VideoPlayerConfig } from '../types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Html5VideoBackend } from '../adapters/video-backend/html5';
import { NMVideoPlayer } from '../index';

describe('NMVideoPlayer startBitrateLimit option', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="start-bitrate-limit-test"></div>';
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it.each([
    ['the limit of the app', { startBitrateLimit: 2_000_000 }, 2_000_000],
    ['no limit when none is set, so the default holds', {}, undefined],
  ] satisfies Array<[string, VideoPlayerConfig, number | undefined]>)(
    'passes %s',
    (_name, config, expected) => {
      const limits: Array<number | undefined> = [];

      vi.spyOn(Html5VideoBackend.prototype, 'setStartBitrateLimit')
        .mockImplementation((limit) => {
          limits.push(limit);
        });

      const player = new NMVideoPlayer('start-bitrate-limit-test').setup(config);

      player.backend();
      player.dispose();

      expect(limits).toEqual([expected]);
    },
  );
});
