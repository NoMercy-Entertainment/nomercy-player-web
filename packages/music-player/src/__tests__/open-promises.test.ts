// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** No call of the music player may stay open. */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AudioElementBackend } from '../adapters/audio-backend/html5-audio';
import { WebAudioBackend } from '../adapters/audio-backend/web-audio';
import { NMMusicPlayer } from '../index';

const reset = (): void => (NMMusicPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();

/** `'open'` when the promise has not settled after a short wait. */
function outcome(work: Promise<unknown>): Promise<'settled' | 'open'> {
  return Promise.race([
    work.then(() => 'settled' as const, () =>
      'settled' as const),
    new Promise<'open'>((resolve) => setTimeout(resolve, 100, 'open')),
  ]);
}

class Node {
  gain = {
    value: 1,
    setTargetAtTime: vi.fn(),
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  };

  fftSize = 0;
  connect = vi.fn();
  disconnect = vi.fn();
}

class Context {
  state = 'running';
  currentTime = 0;
  destination = {};
  createGain = (): Node => new Node();
  createAnalyser = (): Node => new Node();
  createMediaElementSource = (): Node => new Node();
  resume = (): Promise<void> => Promise.resolve();
}

describe('nothing loaded', () => {
  beforeEach(() => {
    reset();
    // A real browser keeps play() pending on an element without a source.
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => new Promise<void>(() => {}));
  });

  afterEach(() => {
    reset();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  async function emptyPlayer(): Promise<NMMusicPlayer> {
    const div = document.createElement('div');

    div.id = 'empty';
    document.body.appendChild(div);

    const player = new NMMusicPlayer(div.id);

    player.setup({});
    player.backend();
    await player.ready();

    return player;
  }

  it.each(['play', 'togglePlayback', 'restart'] as const)('%s() settles and says why', async (method) => {
    const player = await emptyPlayer();
    const reasons: string[] = [];

    player.on('playPrevented', (data) =>
      reasons.push(data.reason));

    expect(await outcome(player[method]())).toBe('settled');
    expect(reasons).toEqual(['nothing-loaded']);
    expect(player.playState()).not.toBe('playing');
  });
});

describe.each([
  ['audio element', () => new AudioElementBackend()],
  ['web audio', () => new WebAudioBackend()],
])('%s waits end with their source', (_name, make) => {
  beforeEach(() => {
    (globalThis as unknown as { AudioContext: unknown }).AudioContext = Context;
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  });

  afterEach(() => {
    delete (globalThis as unknown as { AudioContext?: unknown }).AudioContext;
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('load() settles when unload() drops the file', async () => {
    const backend = make();
    const loaded = vi.fn();

    backend.on('backend:loaded', loaded);

    const loading = backend.load('https://example.test/a.mp3');

    backend.unload();

    expect(await outcome(loading)).toBe('settled');
    expect(loaded).not.toHaveBeenCalled();
    backend.dispose();
  });

  it('loadSecondary() settles when the slot is released', async () => {
    const backend = make();
    const loading = backend.loadSecondary('https://example.test/b.mp3');

    await Promise.resolve();
    backend.disposeSecondary();

    expect(await outcome(loading)).toBe('settled');
    backend.dispose();
  });

  it('primeSecondary() settles when the slot is released', async () => {
    const backend = make();
    const loading = backend.loadSecondary('https://example.test/b.mp3');

    await Promise.resolve();
    document.querySelectorAll('audio').forEach((element) => element.dispatchEvent(new Event('loadedmetadata')));
    const slot = backend as unknown as { _secondary?: HTMLAudioElement; _secondaryEl?: HTMLAudioElement };

    (slot._secondary ?? slot._secondaryEl)?.dispatchEvent(new Event('loadedmetadata'));
    await loading;

    const priming = backend.primeSecondary();

    backend.disposeSecondary();

    expect(await outcome(priming)).toBe('settled');
    backend.dispose();
  });
});
