// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NMVideoPlayer } from '../index';

describe('a title that reached its end', () => {
  beforeEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry?: () => void })._resetRegistry?.();
    document.body.innerHTML = '';
  });

  it('is not playing any more, and no pause is told for it', async () => {
    const div = document.createElement('div');

    div.id = 'ended-state';
    document.body.appendChild(div);
    const player = new NMVideoPlayer('ended-state');

    player.setup({
      playlist: [
        {
          id: 'a',
          title: 'A',
          url: '/a.mp4',
        },
      ],
      autoAdvance: false,
    });

    await player.ready();

    const backend = player.backend() as unknown as {
      emit: (event: string, payload: unknown) => void;
    };
    const paused = vi.fn();

    backend.emit('play', new Event('play'));
    player.on('pause', paused);
    backend.emit('ended', new Event('ended'));

    expect(player.playState()).toBe('paused');
    expect(paused).not.toHaveBeenCalled();
  });
});
