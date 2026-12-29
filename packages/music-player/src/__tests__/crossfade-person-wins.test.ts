// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** `crossfadeTo()` during the automatic window: what a person asks wins. */

import type { FakeBackend } from './helpers/fakeTransitionBackend';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AudioElementBackend } from '../adapters/audio-backend/html5-audio';
import { NMMusicPlayer } from '../index';
import { makeFakeBackend } from './helpers/fakeTransitionBackend';

const reset = (): void => (NMMusicPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();

const items = ['a', 'b', 'c'].map((id) => ({
  id,
  name: id,
  url: `/${id}.mp3`,
}));

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 5));

let counter = 0;

/** A backend whose fades end only when the test ends them or the slot is released. */
async function setup(): Promise<{
  player: NMMusicPlayer;
  backend: FakeBackend;
  fades: Array<() => void>;
  done: string[];
}> {
  counter += 1;
  const div = document.createElement('div');

  div.id = `person-wins-${counter}`;
  document.body.appendChild(div);

  const backend = makeFakeBackend();
  const fades: Array<() => void> = [];

  backend.crossfade = vi.fn(() => new Promise<void>((resolve) => fades.push(resolve)));
  backend.disposeSecondary = vi.fn(() => fades.at(-1)?.());

  const player = new NMMusicPlayer(div.id);

  player.setup({ baseUrl: 'https://example.test', backendFactory: () => backend });
  await player.ready();
  player.queue(items);
  await player.item(items[0]!);
  player.backend();

  const done: string[] = [];

  player.on('crossfadeComplete', (data) =>
    done.push(String(data.item.id)));

  return {
    player,
    backend,
    fades,
    done,
  };
}

describe('a person against the automatic crossfade', () => {
  beforeEach(reset);

  afterEach(() => {
    reset();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('discards the ready partner when that track is removed', async () => {
    const { player, fades, done } = await setup();
    const fade = player.crossfadeTo(items[1]!, { duration: 1, source: 'auto-advance' });

    await vi.waitFor(() => expect(fades).toHaveLength(1));
    player.queueRemove('b');
    fades[0]?.();
    await fade;

    expect(done).toEqual([]);
    expect(player.item()?.id).toBe('a');
  });

  it('drops a partner removed while the fade is being requested', async () => {
    const { player, backend, done } = await setup();

    backend.crossfade = async () => {};
    const fade = player.crossfadeTo(items[1]!, { duration: 1, source: 'auto-advance' });

    player.queueRemove('b');
    await fade;

    expect(done).toEqual([]);
    expect(player.item()?.id).toBe('a');
  });

  it('ends the running automatic fade and starts the asked one', async () => {
    const { player, backend, fades, done } = await setup();

    player.emit('transitionStart', { outgoing: items[0]!, incoming: items[1]! } as never);
    await flush();
    expect(fades).toHaveLength(1);

    const asked = player.crossfadeTo(items[2]!, { duration: 1 });

    await flush();
    expect(backend.disposeSecondary).toHaveBeenCalled();
    expect(fades).toHaveLength(2);

    fades[1]!();
    await asked;

    expect(done).toEqual(['c']);
    expect(player.item()?.id).toBe('c');
  });

  it('keeps the asked fade when the automatic window opens during it', async () => {
    const { player, fades, done } = await setup();
    const asked = player.crossfadeTo(items[2]!, { duration: 1 });

    await flush();
    player.emit('transitionStart', { outgoing: items[0]!, incoming: items[1]! } as never);
    await flush();
    expect(fades).toHaveLength(1);

    fades[0]!();
    await asked;

    expect(done).toEqual(['c']);
  });

  it('a released ramp leaves the old volume and keeps the old element', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());

    const backend = new AudioElementBackend();
    const primary = backend.mediaElement();

    primary.volume = 0.6;

    const loading = backend.loadSecondary('https://example.test/b.mp3');

    await Promise.resolve();
    (backend as unknown as { _secondary: HTMLAudioElement })._secondary.dispatchEvent(new Event('loadedmetadata'));
    await loading;

    const fading = backend.crossfade(200);

    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(primary.volume).toBeLessThan(0.6);
    backend.disposeSecondary();

    expect(primary.volume).toBeCloseTo(0.6);
    await fading;
    await new Promise((resolve) => setTimeout(resolve, 220));

    expect(primary.volume).toBeCloseTo(0.6);
    expect(backend.mediaElement()).toBe(primary);
    backend.dispose();
  });
});
