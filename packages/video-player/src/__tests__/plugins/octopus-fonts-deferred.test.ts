// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * OctopusPlugin — item fonts wait for the first frame when a fallback font exists.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NMVideoPlayer } from '../../index';
import { OctopusPlugin, octopusPlugin } from '../../plugins/octopus';

const octopusCalls: Record<string, unknown>[] = [];

vi.mock('@nomercy-entertainment/nomercy-subtitle-octopus', () => {
  function MockOctopus(this: Record<string, unknown>, options: Record<string, unknown>) {
    octopusCalls.push(options);
    this['on'] = () => {};
    this['dispose'] = () => {};
  }

  return { NMSubtitleOctopus: MockOctopus };
});

const fetchedUrls: string[] = [];
const SUB = 'https://cdn.example.com/sub.ass';
const FONT = 'https://cdn.example.com/fonts/Albino.TTF';

function setup(opts: Record<string, unknown>): NMVideoPlayer {
  const player = new NMVideoPlayer('test').setup({});

  (player as unknown as { videoElement: HTMLVideoElement }).videoElement = document.createElement('video');
  player.addPlugin(octopusPlugin, opts as never);
  (player as unknown as { item: () => unknown }).item = () => ({ fonts: [{ file: FONT }] });

  return player;
}

beforeEach(() => {
  (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
  octopusCalls.length = 0;
  fetchedUrls.length = 0;

  const div = document.createElement('div');

  div.id = 'test';
  document.body.appendChild(div);

  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input: unknown) => {
    const url = input instanceof Request
      ? input.url
      : String(input);

    fetchedUrls.push(url);

    return url === SUB
      ? new Response('[Script Info]\n', { status: 200 })
      : new Response(new Uint8Array([1, 2, 3]), { status: 200 });
  });

  vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:mock-${Math.random()}`);
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
});

afterEach(() => {
  (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('OctopusPlugin — fonts after the first frame', () => {
  it('starts the renderer without item fonts and requests none before firstFrame', async () => {
    const player = setup({ fallbackFont: 'https://cdn.example.com/fallback.ttf' });

    await player.ready();
    await player.getPlugin(OctopusPlugin)!.subtitle(SUB);

    expect(octopusCalls).toHaveLength(1);
    expect(octopusCalls[0]!['availableFonts']).toEqual({});
    expect(fetchedUrls).toEqual([SUB]);
  });

  it('fetches the item fonts after firstFrame and reloads the renderer once with them', async () => {
    const player = setup({ fallbackFont: 'https://cdn.example.com/fallback.ttf' });

    await player.ready();
    const plugin = player.getPlugin(OctopusPlugin)!;

    await plugin.subtitle(SUB);
    player.emit('firstFrame' as never);

    await vi.waitFor(() => expect(octopusCalls).toHaveLength(2));
    expect(fetchedUrls).toContain(FONT);
    expect(Object.keys(octopusCalls[1]!['availableFonts'] as object)).toContain('albino');
    expect(plugin.subtitle()).toBe(SUB);
  });

  it('keeps fonts-first loading when no fallbackFont is set', async () => {
    const player = setup({});

    await player.ready();
    await player.getPlugin(OctopusPlugin)!.subtitle(SUB);

    expect(octopusCalls).toHaveLength(1);
    expect(fetchedUrls).toContain(FONT);
    expect(Object.keys(octopusCalls[0]!['availableFonts'] as object)).toContain('albino');
  });
});
