// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlayerErrorEvent } from '../errors';
import type { BasePlaylistItem, SubtitleCueChange, SubtitleTrack } from '../types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { composeMixins, playerCoreMethods } from '../index';
import { MockPlayerBase } from './helpers/mock-player-base';

class MockPlayer extends MockPlayerBase {
  declare setup: (config: Record<string, unknown>) => this;
  declare queue: (items: unknown[]) => void;
  declare item: (target: unknown) => void;
  declare subtitles: () => ReadonlyArray<SubtitleTrack>;
  declare subtitle: (idx: number | null) => Promise<void>;
  declare descriptionTracks: () => ReadonlyArray<SubtitleTrack>;
  declare setDescriptionTrack: (id: string | null) => Promise<void>;
  declare descriptionTrack: () => SubtitleTrack | null;
}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

type Listen = (event: string, fn: (data: SubtitleCueChange) => void) => void;

function vtt(text: string): string {
  return `WEBVTT\n\n00:00:00.000 --> 00:00:05.000\n${text}\n`;
}

function stubFetch(): void {
  vi.stubGlobal('fetch', vi.fn().mockImplementation((request: Request) => {
    const body = String(request.url).includes('desc')
      ? vtt('A man opens the door.')
      : vtt('Hello');

    return Promise.resolve({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'text/vtt' }),
      text: () => Promise.resolve(body),
    });
  }));
}

function setupPlayer(): MockPlayer {
  const div = document.createElement('div');

  div.id = 'desc-mock';
  document.body.appendChild(div);

  const player = new MockPlayer('desc-mock').setup({});
  const item: BasePlaylistItem & { tracks: unknown[] } = {
    id: 'item-1',
    title: 'Test',
    url: '/test.mp4',
    tracks: [
      {
        id: 'sub-en',
        kind: 'subtitles',
        file: '/en.vtt',
        language: 'eng',
        label: 'English',
      },
      {
        id: 'desc-en',
        kind: 'descriptions',
        file: '/desc-en.vtt',
        language: 'eng',
        label: 'English descriptions',
      },
    ],
  };

  player.queue([item]);
  player.item(item);

  return player;
}

describe('descriptions text track', () => {
  beforeEach(() => {
    MockPlayer._resetRegistry();
    stubFetch();
  });

  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('keeps description tracks out of subtitles() and lists them in descriptionTracks()', () => {
    const player = setupPlayer();

    expect(player.subtitles().map((track) => track.id)).toEqual(['sub-en']);
    expect(player.descriptionTracks().map((track) => track.id)).toEqual(['desc-en']);
    expect(player.descriptionTracks()[0]!.kind).toBe('descriptions');
  });

  it('delivers subtitle and description cues at the same time on separate events', async () => {
    const player = setupPlayer();
    const subtitleCues: SubtitleCueChange[] = [];
    const descriptionCues: SubtitleCueChange[] = [];

    (player as unknown as { on: Listen }).on('subtitleCue', (data) =>
      subtitleCues.push(data));

    (player as unknown as { on: Listen }).on('descriptionCue', (data) =>
      descriptionCues.push(data));

    await player.subtitle(0);
    await player.setDescriptionTrack('desc-en');
    await new Promise((resolve) => setTimeout(resolve, 20));
    player.emit('time' as never, { time: 1 } as never);

    expect(subtitleCues.at(-1)!.cues.map((cue) => cue.plainText)).toEqual(['Hello']);
    expect(descriptionCues.at(-1)!.cues.map((cue) => cue.plainText)).toEqual(['A man opens the door.']);
    expect(player.descriptionTrack()!.id).toBe('desc-en');
  });

  it('warns with the reason when the chosen subtitle file does not load, and keeps it chosen', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      headers: new Headers(),
      text: () => Promise.resolve(''),
    }));

    const player = setupPlayer();
    const warnings: PlayerErrorEvent[] = [];

    (player as unknown as { on: (event: string, fn: (data: PlayerErrorEvent) => void) => void })
      .on('warning', (data) =>
        warnings.push(data));

    await player.subtitle(0);
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(warnings.map((warning) => warning.error.code)).toEqual(['subtitle:sidecar-load-failed']);
    expect(warnings[0]!.error.reason).toBe('source_missing');
    expect(warnings[0]!.error.context?.['url']).toBe('/en.vtt');
    expect((player as unknown as { subtitle: () => { index: number } | null }).subtitle()?.index).toBe(0);
  });

  it.each([
    {
      title: 'warns when the chosen file is not WebVTT',
      body: '<html>Bad gateway</html>',
      codes: ['subtitle:sidecar-parse-failed'],
    },
    {
      title: 'stays quiet for a WebVTT file without cues',
      body: 'WEBVTT\n',
      codes: [],
    },
  ])('$title', async ({ body, codes }) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'text/vtt' }),
      text: () => Promise.resolve(body),
    }));

    const player = setupPlayer();
    const warnings: PlayerErrorEvent[] = [];

    (player as unknown as { on: (event: string, fn: (data: PlayerErrorEvent) => void) => void })
      .on('warning', (data) =>
        warnings.push(data));

    await player.subtitle(0);
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(warnings.map((warning) => warning.error.code)).toEqual(codes);
  });

  it('turning subtitles off leaves the description stream running, and null stops it', async () => {
    const player = setupPlayer();
    const descriptionCues: SubtitleCueChange[] = [];

    (player as unknown as { on: Listen }).on('descriptionCue', (data) =>
      descriptionCues.push(data));

    await player.setDescriptionTrack('desc-en');
    await new Promise((resolve) => setTimeout(resolve, 20));
    await player.subtitle(null);
    player.emit('time' as never, { time: 1 } as never);

    expect(descriptionCues.at(-1)!.cues).toHaveLength(1);

    await player.setDescriptionTrack(null);

    expect(descriptionCues.at(-1)!.cues).toHaveLength(0);
    expect(player.descriptionTrack()).toBeNull();
  });
});
