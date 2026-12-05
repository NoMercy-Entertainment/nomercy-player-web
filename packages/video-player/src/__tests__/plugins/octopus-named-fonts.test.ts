// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * OctopusPlugin — a fonts.json that names each font's families lets the plugin fetch only the fonts the subtitle uses.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NMVideoPlayer } from '../../index';
import { OctopusPlugin, octopusPlugin } from '../../plugins/octopus';

vi.mock('@nomercy-entertainment/nomercy-subtitle-octopus', () => {
  function MockOctopus(this: Record<string, unknown>) {
    this['on'] = () => {};
    this['dispose'] = () => {};
  }

  return { NMSubtitleOctopus: MockOctopus };
});

const BASE = 'https://cdn.example.com/show';
const MANIFEST = `${BASE}/fonts/fonts.json`;
const SUB_A = `${BASE}/a.ass`;
const SUB_B = `${BASE}/b.ass`;

const SUBTITLE_A = [
  '[V4+ Styles]',
  'Style: Default,Albino,48,&H00FFFFFF',
  'Style: Sign,Arial,40,&H00FFFFFF',
  '[Events]',
  'Dialogue: 0,0:00:01.00,0:00:02.00,Default,,0,0,0,,{\\fnComic Neue}Hello',
].join('\n');

const SUBTITLE_B = '[V4+ Styles]\nStyle: Default,Unused Font,48,&H00FFFFFF\n';

const fetchedUrls: string[] = [];
let manifest: unknown[] = [];

function setup(): NMVideoPlayer {
  const player = new NMVideoPlayer('test').setup({});

  (player as unknown as { videoElement: HTMLVideoElement }).videoElement = document.createElement('video');
  player.addPlugin(octopusPlugin, {} as never);
  (player as unknown as { item: () => unknown }).item = () => ({ fonts: [{ file: MANIFEST }] });

  return player;
}

const fontFetches = (): string[] => fetchedUrls.filter((url) => url.startsWith(`${BASE}/fonts/`) && url !== MANIFEST);

beforeEach(() => {
  (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
  fetchedUrls.length = 0;

  const div = document.createElement('div');

  div.id = 'test';
  document.body.appendChild(div);

  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input: unknown) => {
    const url = input instanceof Request
      ? input.url
      : String(input);

    fetchedUrls.push(url);

    if (url === SUB_A)
      return new Response(SUBTITLE_A, { status: 200 });

    if (url === SUB_B)
      return new Response(SUBTITLE_B, { status: 200 });

    if (url === MANIFEST)
      return new Response(JSON.stringify(manifest), { status: 200, headers: { 'Content-Type': 'application/json' } });

    return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
  });

  vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:mock-${Math.random()}`);
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
});

afterEach(() => {
  (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('OctopusPlugin — only the fonts the subtitle names', () => {
  it('fetches only the manifest fonts whose family the subtitle uses (styles and \\fn)', async () => {
    manifest = [
      { file: 'Albino.TTF', family: ['Albino'] },
      { file: 'comic.ttf', family: ['Comic Neue', 'Comic Neue Regular'] },
      { file: 'unused.ttf', family: ['Unused Font'] },
      { file: 'arialuni.ttf', family: ['Arial Unicode MS'] },
    ];

    const player = setup();

    await player.ready();
    await player.getPlugin(OctopusPlugin)!.subtitle(SUB_A);

    expect(fontFetches()).toEqual([`${BASE}/fonts/Albino.TTF`, `${BASE}/fonts/comic.ttf`]);
  });

  it('fetches every font when the manifest carries no family names (older servers)', async () => {
    manifest = [{ file: 'Albino.TTF' }, { file: 'unused.ttf' }];
    const player = setup();

    await player.ready();
    await player.getPlugin(OctopusPlugin)!.subtitle(SUB_A);

    expect(fontFetches()).toEqual([`${BASE}/fonts/Albino.TTF`, `${BASE}/fonts/unused.ttf`]);
  });

  it('fetches the fonts another track of the same item names after a track switch', async () => {
    manifest = [
      { file: 'Albino.TTF', family: ['Albino'] },
      { file: 'unused.ttf', family: ['Unused Font'] },
    ];

    const player = setup();

    await player.ready();
    const plugin = player.getPlugin(OctopusPlugin)!;

    await plugin.subtitle(SUB_A);
    await plugin.subtitle(SUB_B);

    expect(fontFetches()).toEqual([`${BASE}/fonts/Albino.TTF`, `${BASE}/fonts/unused.ttf`]);
  });
});

// NoMercy items send the direct font list and a separate fonts.json track (VideoPlaylistResponseDto).
describe('OctopusPlugin — direct font list filtered by the fonts.json track', () => {
  const direct = (...files: string[]): Array<{ file: string }> => files.map((file) => ({ file: `${BASE}/fonts/${file}` }));

  const setupDirect = (): NMVideoPlayer => {
    const player = setup();
    const item = {
      fonts: direct('Albino.TTF', 'comic.ttf', 'unused.ttf'),
      tracks: [{ kind: 'fonts', file: MANIFEST }],
    };

    (player as unknown as { item: () => unknown }).item = () => item;

    return player;
  };

  it('fetches only the direct fonts whose family the subtitle names', async () => {
    manifest = [
      { file: 'albino.ttf', family: ['Albino'] },
      { file: 'comic.ttf', family: ['Comic Neue'] },
      { file: 'unused.ttf', family: ['Unused Font'] },
    ];

    const player = setupDirect();

    await player.ready();
    await player.getPlugin(OctopusPlugin)!.subtitle(SUB_A);

    expect(fontFetches()).toEqual([`${BASE}/fonts/Albino.TTF`, `${BASE}/fonts/comic.ttf`]);
  });

  it('keeps a direct font that fonts.json does not list', async () => {
    manifest = [{ file: 'albino.ttf', family: ['Albino'] }, { file: 'unused.ttf', family: ['Unused Font'] }];
    const player = setupDirect();

    await player.ready();
    await player.getPlugin(OctopusPlugin)!.subtitle(SUB_A);

    expect(fontFetches()).toEqual([`${BASE}/fonts/Albino.TTF`, `${BASE}/fonts/comic.ttf`]);
  });

  it('fetches every direct font when the fonts.json track carries no family names', async () => {
    manifest = [{ file: 'Albino.TTF' }, { file: 'comic.ttf' }, { file: 'unused.ttf' }];
    const player = setupDirect();

    await player.ready();
    await player.getPlugin(OctopusPlugin)!.subtitle(SUB_A);

    expect(fontFetches()).toEqual(direct('Albino.TTF', 'comic.ttf', 'unused.ttf').map((entry) => entry.file));
  });
});
