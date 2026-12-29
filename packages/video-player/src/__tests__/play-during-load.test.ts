// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** play() while a load is still open waits for the source of that load. */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NMVideoPlayer } from '../index';

const reset = (): void => (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
const item = {
  id: 'a',
  url: 'https://example.test/a.mp4',
};

async function openLoad(): Promise<{
  player: NMVideoPlayer;
  said: string[];
  engine: string[];
  finish: (failure?: Error) => void;
}> {
  const div = document.createElement('div');

  div.id = 'opening';
  document.body.appendChild(div);

  const player = new NMVideoPlayer(div.id).setup({});
  const backend = player.backend() as unknown as {
    load: (url: string) => Promise<void>;
    play: () => Promise<void>;
    hasSource: () => boolean;
  };
  const engine: string[] = [];
  const said: string[] = [];
  let source = false;
  let finish: (failure?: Error) => void = () => {};

  vi.spyOn(backend, 'load').mockImplementation(() => new Promise<void>((resolve, reject) => {
    finish = (failure) => {
      if (failure) {
        reject(failure);

        return;
      }

      source = true;
      resolve();
    };
  }));

  vi.spyOn(backend, 'hasSource').mockImplementation(() =>
    source);

  vi.spyOn(backend, 'play').mockImplementation(async () => {
    engine.push(source
      ? 'play'
      : 'play without a source');
  });

  await player.ready();

  for (const name of ['play', 'playPrevented', 'itemFailed'] as const) {
    player.on(name, () =>
      said.push(name));
  }

  void player.load(item).catch(() => {});

  return {
    player,
    said,
    engine,
    finish: (failure) => finish(failure),
  };
}

const settle = (): Promise<unknown> => new Promise((resolve) => setTimeout(resolve, 20));

describe('play() during an open load', () => {
  beforeEach(() => {
    reset();
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  });

  afterEach(() => {
    reset();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('starts the engine once the source is there', async () => {
    const { player, said, engine, finish } = await openLoad();
    const playing = player.play();

    await settle();

    expect(engine).toEqual([]);
    expect(said).toEqual([]);

    finish();
    await playing;

    expect(engine).toEqual(['play']);
    expect(said).toEqual(['play']);
  });

  it('does not start after a pause() that came during the wait', async () => {
    const { player, said, engine, finish } = await openLoad();
    const playing = player.play();

    await settle();
    await player.pause({ silent: true });
    finish();
    await playing;

    expect(engine).toEqual([]);
    expect(said).toEqual([]);
  });

  it('never says playing when the load fails', async () => {
    const { player, said, engine, finish } = await openLoad();
    const playing = player.play();

    await settle();
    finish(new Error('no file'));
    await playing;

    expect(engine).toEqual([]);
    expect(said).not.toContain('play');
    expect(player.playState()).not.toBe('playing');
  });
});
