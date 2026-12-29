// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NMMusicPlayer } from '../index';

const playlist = [
  {
    id: 'a',
    url: 'http://example.test/a.mp3',
    name: 'A',
  },
  {
    id: 'b',
    url: 'http://example.test/b.mp3',
    name: 'B',
  },
];

function mount(): void {
  NMMusicPlayer._resetRegistry();
  const div = document.createElement('div');

  div.id = 'parts';
  document.body.appendChild(div);
}

function unmount(): void {
  NMMusicPlayer._resetRegistry();
  document.body.innerHTML = '';
}

describe('replaceable music parts', () => {
  beforeEach(mount);
  afterEach(unmount);

  it('asks the given similarityEngine about the current item', async () => {
    const findSimilar = vi.fn(async () => [playlist[1]!]);
    const player = new NMMusicPlayer('parts').setup({ similarityEngine: { id: 'own', findSimilar } });

    await player.ready();
    player.queue(playlist);
    player.item(0);

    await expect(player.similar({ limit: 1 })).resolves.toEqual([playlist[1]]);
    expect(findSimilar).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }), { limit: 1 });
  });

  it('has nothing similar without an engine or without a current item', async () => {
    const findSimilar = vi.fn(async () => playlist);
    const player = new NMMusicPlayer('parts').setup({ similarityEngine: { id: 'own', findSimilar } });

    await player.ready();

    await expect(player.similar()).resolves.toEqual([]);
    expect(findSimilar).not.toHaveBeenCalled();
  });
});
