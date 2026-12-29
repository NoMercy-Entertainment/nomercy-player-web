// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SubtitleCueChange } from '@nomercy-entertainment/nomercy-player-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NMVideoPlayer } from '../index';
import { subtitleOverlayPlugin } from '../plugins/subtitle-overlay';

function reset(): void {
  (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
}

function mount(): void {
  reset();
  const div = document.createElement('div');

  div.id = 'parts';
  document.body.appendChild(div);

  vi.stubGlobal('ResizeObserver', vi.fn(function () {
    return {
      observe: vi.fn(),
      disconnect: vi.fn(),
      unobserve: vi.fn(),
    };
  }));
}

function emitCue(player: NMVideoPlayer, text: string): void {
  const change: SubtitleCueChange = {
    language: 'en',
    cues: [{
      text,
      plainText: text,
      align: 'center',
      size: 100,
    }],
  };

  (player as unknown as { emit: (event: string, data: unknown) => void }).emit('subtitleCue', change);
}

describe('replaceable video parts', () => {
  beforeEach(mount);
  afterEach(reset);

  it('draws subtitle text with the given subtitleRenderer', async () => {
    const player = new NMVideoPlayer('parts').setup({
      subtitleRenderer: {
        render: (markup: string) => {
          const element = document.createElement('mark');

          element.textContent = `own:${markup}`;

          return element;
        },
      },
    });

    await player.addPlugin(subtitleOverlayPlugin).ready();
    emitCue(player, 'hello');

    expect(player.container.querySelector('mark')?.textContent).toBe('own:hello');
  });

  it('keeps the built-in subtitle markup without a renderer', async () => {
    const player = new NMVideoPlayer('parts').setup({});

    await player.addPlugin(subtitleOverlayPlugin).ready();
    emitCue(player, '<i>hello</i>');

    expect(player.container.querySelector('mark')).toBeNull();
    expect(player.container.querySelector('i')?.textContent).toBe('hello');
  });

  it('asks the given displayRangeProbe when the video backend starts', async () => {
    const matches = vi.fn(() => true);
    const player = new NMVideoPlayer('parts').setup({ displayRangeProbe: { matches } });

    await player.ready();
    player.backend();

    expect(matches).toHaveBeenCalledWith('(video-dynamic-range: high)');
    expect(player.device().hdrDisplay).toBe(true);
  });
});
