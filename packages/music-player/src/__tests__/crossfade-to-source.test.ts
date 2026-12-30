/**
 * `crossfadeTo(item, { at })` plans the fade on the audio clock, and
 * `crossfadeToSource(url, opts)` swaps the sound to a file that is not a
 * queue item: the cursor, `item`, and the item's position stay untouched.
 */

import type { MusicPlaylistItem } from '../types';
import type { FakeBackend } from './helpers/fakeTransitionBackend';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NMMusicPlayer } from '../index';
import { makeFakeBackend } from './helpers/fakeTransitionBackend';

const items: MusicPlaylistItem[] = [
  {
    id: 'a',
    name: 'item a',
    url: '/a.mp3',
  },
  {
    id: 'b',
    name: 'item b',
    url: '/b.mp3',
  },
];

let counter = 0;

async function setup(): Promise<{ player: NMMusicPlayer; backend: FakeBackend }> {
  counter += 1;
  const div = document.createElement('div');

  div.id = `xfade-source-${counter}`;
  document.body.appendChild(div);

  const backend = makeFakeBackend();
  const player = new NMMusicPlayer(div.id);

  player.setup({ baseUrl: 'https://example.test', backendFactory: () => backend } as any);
  await player.ready();
  player.queue(items);
  await player.item(items[0]!);

  return { player, backend };
}

describe('crossfade on a planned time and to a non-item source', () => {
  beforeEach(() => {
    (NMMusicPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
  });

  afterEach(() => {
    (NMMusicPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    document.body.innerHTML = '';
  });

  it.each([{ startAtMs: 1250 }, { startAt: 1250 }])('primes the same incoming moment with %o', async (offset) => {
    const { player, backend } = await setup();
    const [first, second] = items;

    if (!first || !second)
      throw new Error('Two songs required');

    const options = { ...offset, duration: 0.1 };

    await player.crossfadeTo(second, options);
    expect(backend.primeSecondary).toHaveBeenNthCalledWith(1, 1250);
    await player.crossfadeToSource('/intro.ogg', options);
    expect(backend.primeSecondary).toHaveBeenNthCalledWith(2, 1250);
  });

  it('keeps the favorite toggle link separate from the stream URL', async () => {
    const { player } = await setup();
    const song: MusicPlaylistItem = {
      id: 'song',
      name: 'Ballad',
      url: '/song.mp3',
      favorite: true,
      link: '/songs/song/favorite',
    };

    player.queue([song]);
    expect(player.queue()[0]).toEqual(song);
  });

  it('crossfadeTo passes `at` and `startAt` to the backend', async () => {
    const { player, backend } = await setup();

    await player.crossfadeTo(items[1]!, {
      duration: 0.03,
      at: 12.5,
      startAt: 4000,
    });

    expect(backend.primeSecondary).toHaveBeenCalledWith(4000);
    expect(backend.crossfade).toHaveBeenCalledWith(30, undefined, 12.5);
    expect(player.item()?.id).toBe('b');
  });

  it('crossfadeToSource swaps the sound but keeps the cursor and emits no item', async () => {
    const { player, backend } = await setup();
    const seen: string[] = [];

    player.on('item', () =>
      seen.push('item'));

    player.on('crossfadeStart', () =>
      seen.push('crossfadeStart'));

    await player.crossfadeToSource('/transitions/file.ogg', { duration: 0.03, at: 3 });

    expect(backend.loadSecondary).toHaveBeenCalledWith('https://example.test/transitions/file.ogg');
    expect(backend.crossfade).toHaveBeenCalledWith(30, undefined, 3);
    expect(player.item()?.id).toBe('a');
    expect(seen).toEqual([]);
  });

  it('drops the file\'s positions and its end while it sounds', async () => {
    const { player, backend } = await setup();
    const seen: string[] = [];

    await player.crossfadeToSource('/transitions/file.ogg', { duration: 0.03 });

    player.on('time', () =>
      seen.push('time'));

    player.on('ended', () =>
      seen.push('ended'));

    backend.position = 1.2;
    backend.fire('timeupdate');
    backend.fire('ended');

    expect(seen).toEqual([]);
  });

  it('cancelCrossfade drops a planned crossfadeTo: the cursor stays and no item fires', async () => {
    const { player, backend } = await setup();
    const seen: string[] = [];
    let wake = (): void => {};

    backend.crossfade = (() => new Promise<void>((resolve) => {
      wake = resolve;
    })) as any;

    player.on('item', () =>
      seen.push('item'));

    const pending = player.crossfadeTo(items[1]!, { duration: 0.03, at: 50 });

    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });

    player.cancelCrossfade();
    wake();
    await pending;

    expect(backend.disposeSecondary).toHaveBeenCalled();
    expect(player.item()?.id).toBe('a');
    expect(player.isTransitioning()).toBe(false);
    expect(seen).toEqual([]);
  });

  it('rejects with source-late and drops the file when it was not ready by `at`', async () => {
    const { player, backend } = await setup();

    backend.clock = 10;

    await expect(player.crossfadeToSource('/transitions/file.ogg', { duration: 0.03, at: 9 }))
      .rejects
      .toMatchObject({ code: 'core:player/source-late' });

    expect(backend.crossfade).not.toHaveBeenCalled();
    expect(backend.disposeSecondary).toHaveBeenCalled();
    expect(player.item()?.id).toBe('a');
  });
});
