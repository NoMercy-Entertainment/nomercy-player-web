// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** No call of the video player may stay open. */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Html5VideoBackend } from '../adapters/video-backend/html5';
import { StandbyDecoder } from '../adapters/video-backend/standby-decoder';
import { NMVideoPlayer } from '../index';
import { clipStreamFactory } from '../plugins/twitch/clip';

const reset = (): void => (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();

/** `'open'` when the promise has not settled after a short wait. */
function outcome(work: Promise<unknown>): Promise<'settled' | 'open'> {
  return Promise.race([
    work.then(() => 'settled' as const, () =>
      'settled' as const),
    new Promise<'open'>((resolve) => setTimeout(resolve, 100, 'open')),
  ]);
}

describe('video waits', () => {
  beforeEach(() => {
    reset();
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    // A real browser keeps play() pending on an element without a source.
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => new Promise<void>(() => {}));
  });

  afterEach(() => {
    reset();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it.each(['play', 'togglePlayback', 'restart'] as const)('%s() with nothing loaded settles and says why', async (method) => {
    const div = document.createElement('div');

    div.id = 'empty';
    document.body.appendChild(div);

    const player = new NMVideoPlayer(div.id).setup({});

    player.backend();
    await player.ready();

    const reasons: string[] = [];

    player.on('playPrevented', (data) =>
      reasons.push(data.reason));

    expect(await outcome(player[method]())).toBe('settled');
    expect(reasons).toEqual(['nothing-loaded']);
  });

  it.each(['unload', 'dispose'] as const)('load() settles when %s() drops the file', async (method) => {
    const backend = new Html5VideoBackend(document.body);
    const loaded = vi.fn();

    backend.on('loadedmetadata', loaded);

    const loading = backend.load('https://example.test/a.mp4');

    await Promise.resolve();
    backend[method]();

    expect(await outcome(loading)).toBe('settled');
    expect(loaded).not.toHaveBeenCalled();
    backend.dispose();
  });

  it('a standby prepare() settles when the standby is dropped', async () => {
    const standby = new StandbyDecoder({
      createElement: () => document.createElement('video'),
      createHls: () => ({
        on: () => {},
        loadSource: () => {},
        attachMedia: () => {},
        destroy: () => {},
      }),
      errorEvent: 'error',
    });
    const preparing = standby.prepare('https://example.test/a.m3u8', 10);

    standby.dispose();

    expect(await outcome(preparing)).toBe('settled');
  });

  it.each(['during the lookup', 'during the load'])('a clip attach() settles when detached %s', async (when) => {
    let answer: (url: string) => void = () => {};
    const element = document.createElement('video');
    const source = clipStreamFactory(() => new Promise<string>((resolve) => { answer = resolve; }))
      .create({ url: 'https://clips.twitch.tv/SomeSlug' } as never);
    const attaching = source.attach(element);

    if (when === 'during the load') {
      answer('https://example.test/clip.mp4');
      await Promise.resolve();
      await Promise.resolve();
    }

    source.detach();
    answer('https://example.test/clip.mp4');

    expect(await outcome(attaching)).toBe('settled');
    expect(source.state()).toBe('idle');
    expect(element.getAttribute('src')).toBeNull();
  });
});
