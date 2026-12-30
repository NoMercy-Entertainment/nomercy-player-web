// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SubtitleTrackRef, VideoPlayerConfig, VideoPlaylistItem } from '../types';
import { MemoryStorageBackend } from '@nomercy-entertainment/nomercy-player-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Html5VideoBackend } from '../adapters/video-backend/html5';
import { NMVideoPlayer } from '../index';

const PLAYER_ID = 'replace-sidecar-tracks';
const REMEMBERED_SUBTITLE = 'nmplayer-language-subtitle';

const CHAPTERS_FILE = `WEBVTT

00:00:00.000 --> 00:10:00.000
Start
`;

function subtitle(file: string, language: string, type: string): SubtitleTrackRef {
  return {
    id: `${file}-${language}-${type}`,
    language,
    type,
    label: `${language} ${type}`,
    url: `https://media.example.com/${file}/${language}.${type}.vtt`,
  };
}

const FILM: VideoPlaylistItem = {
  id: 'film',
  title: 'Film',
  url: 'https://media.example.com/first/film.mp4',
  subtitles: [subtitle('first', 'eng', 'full'), subtitle('first', 'eng', 'sdh')],
  chapters: [{
    index: 0,
    start: 0,
    end: 60,
    title: 'First file',
  }],
  previewSpriteUrl: 'https://media.example.com/first/previews.vtt',
};

const OTHER: VideoPlaylistItem = {
  id: 'other',
  title: 'Other',
  url: 'https://media.example.com/other.mp4',
};

let player: NMVideoPlayer;
let storage: MemoryStorageBackend;
/** The chapters file is there when this settles. */
let answering: Promise<void>;

async function start(config: VideoPlayerConfig = {}): Promise<void> {
  player = new NMVideoPlayer(PLAYER_ID).setup({
    storage,
    autoPlay: false,
    playlist: [FILM, OTHER],
    ...config,
  });

  await player.ready();
}

function chosenUrl(): string | undefined {
  return player.subtitle()?.track.url;
}

beforeEach(() => {
  storage = new MemoryStorageBackend();
  answering = Promise.resolve();
  document.body.innerHTML = `<div id="${PLAYER_ID}"></div>`;

  vi.stubGlobal('fetch', async () => {
    await answering;

    return new Response(CHAPTERS_FILE);
  });
});

afterEach(async () => {
  await player.dispose();
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('replaceSidecarTracks()', () => {
  it('gives the item the subtitles, chapters and previews of the other file, without a load', async () => {
    const load = vi.spyOn(Html5VideoBackend.prototype, 'load');

    await start();
    // The item itself is loaded after ready(), and only that one counts.
    await vi.waitUntil(() => load.mock.calls.length > 0);
    const previews: Array<string | undefined> = [];

    player.on('previews', ({ url }) =>
      previews.push(url));

    await player.replaceSidecarTracks({
      tracks: [
        {
          kind: 'subtitles',
          file: 'https://media.example.com/second/dut.full.vtt',
          language: 'dut',
          label: 'full',
        },
        {
          kind: 'chapters',
          file: 'https://media.example.com/second/chapters.vtt',
        },
        {
          kind: 'thumbnails',
          file: 'https://media.example.com/second/previews.vtt',
        },
      ],
    });

    expect({
      title: player.item()?.title,
      subtitles: player.subtitles().map(({ url }) => url),
      chapters: player.chapters().map(({ title }) => title),
      previews: [player.item()?.previewSpriteUrl, ...previews],
      loads: load.mock.calls.map(([url]) => url),
    }).toEqual({
      title: 'Film',
      subtitles: ['https://media.example.com/second/dut.full.vtt'],
      chapters: ['Start'],
      previews: Array.from({ length: 2 }).fill('https://media.example.com/second/previews.vtt'),
      loads: [FILM.url],
    });
  });

  // queue/reset-track
  it('clears external subtitles, chapters and previews when the other file has none', async () => {
    await start();
    await player.subtitle(1);
    expect(player.subtitle()?.index).toBe(1);
    const told: unknown[] = [];

    player.on('chapters', ({ chapters }) =>
      told.push(chapters));

    player.on('previews', ({ url }) =>
      told.push(url));

    await player.replaceSidecarTracks({});

    expect(told).toEqual([[], undefined]);
    expect(player.subtitles()).toEqual([]);
    expect(player.subtitle()).toBeNull();
  });

  it('keeps the language and kind that the viewer chose', async () => {
    await start();
    await player.subtitle(1);

    await player.replaceSidecarTracks({
      subtitles: [
        subtitle('second', 'dut', 'full'),
        subtitle('second', 'eng', 'full'),
        subtitle('second', 'eng', 'sdh'),
      ],
    });

    await vi.waitUntil(() => player.subtitle() !== null);

    expect(chosenUrl()).toBe('https://media.example.com/second/eng.sdh.vtt');
  });

  it('chooses as for a new item when the chosen language is not there', async () => {
    await start({ defaultSubtitleLanguage: 'dut' });
    await player.subtitle(1);

    // The remembered pick goes before the default language, and this list has neither.
    await player.replaceSidecarTracks({ subtitles: [subtitle('second', 'ger', 'full')] });
    const withoutAnswer = chosenUrl();

    await player.replaceSidecarTracks({
      subtitles: [subtitle('third', 'ger', 'full'), subtitle('third', 'eng', 'full')],
    });

    await vi.waitUntil(() => player.subtitle() !== null);

    expect([withoutAnswer, chosenUrl()])
      .toEqual([undefined, 'https://media.example.com/third/eng.full.vtt']);
  });

  it('starts the default language when the first file did not have it', async () => {
    await start({ defaultSubtitleLanguage: 'dut' });

    await player.replaceSidecarTracks({ subtitles: [subtitle('second', 'dut', 'full')] });
    await vi.waitUntil(() => player.subtitle() !== null);

    expect(chosenUrl()).toBe('https://media.example.com/second/dut.full.vtt');
  });

  it('leaves subtitles off when the viewer turned them off', async () => {
    await start({ defaultSubtitleLanguage: 'eng' });
    await player.subtitle(null);

    const told = new Promise<number | null>((resolve) => {
      player.on('subtitle', ({ track }) =>
        resolve(track));
    });

    await player.replaceSidecarTracks({ subtitles: [subtitle('second', 'eng', 'full')] });

    expect([await told, player.subtitle()]).toEqual([null, null]);
  });

  it('does not save what it chose itself as the pick of the viewer', async () => {
    await start();
    await player.subtitle(1);
    const picked = storage.get(REMEMBERED_SUBTITLE);

    await player.replaceSidecarTracks({ subtitles: [subtitle('second', 'eng', 'full')] });
    await vi.waitUntil(() => player.subtitle() !== null);

    expect(picked).toContain('sdh');
    expect(storage.get(REMEMBERED_SUBTITLE)).toBe(picked);
  });

  it('follows the last call when the files of an earlier one come later', async () => {
    let answer = (): void => {};

    await start();

    answering = new Promise<void>((resolve) => {
      answer = resolve;
    });

    const late = player.replaceSidecarTracks({
      subtitles: [subtitle('second', 'eng', 'full')],
      tracks: [{
        kind: 'chapters',
        file: 'https://media.example.com/second/chapters.vtt',
      }],
    });

    await player.replaceSidecarTracks({ subtitles: [subtitle('third', 'eng', 'full')] });
    answer();
    await late;

    expect(player.subtitles().map(({ url }) => url))
      .toEqual(['https://media.example.com/third/eng.full.vtt']);
  });

  it('refuses when no item plays', async () => {
    await start({ playlist: [] });

    await expect(player.replaceSidecarTracks({}))
      .rejects.toMatchObject({ code: 'core:media-tracks/no-active-item' });
  });
});
