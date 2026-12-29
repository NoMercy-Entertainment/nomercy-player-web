// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * One set of recorded cast messages for the web and the native player. Both keep
 * the same file, and both hold its hash, so a change on one side shows.
 */

import type { VideoPlaylistItem } from '../../types';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CAST_RECEIVER_NAMESPACE } from '@nomercy-entertainment/nomercy-player-core/plugins/cast-sender';
import { FakeCastSender, FakeMediaSession } from '@nomercy-entertainment/test-support/cast-sender';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NMVideoPlayer } from '../../index';
import { CastSenderPlugin } from '../../plugins/cast-sender';
import { makeLocalBackend } from '../helpers/local-backend';

interface RecordedMessage {
  from: 'sender' | 'receiver';
  channel: 'load' | 'message';
  data: Record<string, unknown> & { media?: { metadata: Record<string, unknown> } };
}

const RECORDED = readFileSync(resolve(__dirname, '../../../../core/scenarios/cast-messages.json'), 'utf8')
  .replaceAll('\r\n', '\n');
const RECORDED_SHA256 = 'a7008f09a8474849559eda72910a387fc619752ae4c34b80e71f731efda45f09';

interface RecordedChoices {
  status: {
    playbackRate: number;
    activeTrackIds: number[];
    media: { tracks: Array<{
      trackId: number;
      type: 'AUDIO' | 'TEXT';
      language: string;
      name: string;
    }>; };
  };
  editTracks: { activeTrackIds: number[] };
  setPlaybackRate: { playbackRate: number };
  television: { activeTrackIds: number[]; playbackRate: number };
  volume: { level: number; muted: boolean };
}

const LANGUAGES = [
  {
    id: 'en',
    language: 'en',
    label: 'English',
    url: '',
  },
  {
    id: 'nl',
    language: 'nl',
    label: 'Dutch',
    url: '',
  },
];

const MOVIE: VideoPlaylistItem = {
  id: 1,
  url: 'https://example.test/movie.m3u8',
  title: 'A movie',
  image: 'https://example.test/poster.jpg',
  themeColor: '#112233',
};

function recorded(index: number): RecordedMessage {
  return (JSON.parse(RECORDED) as { messages: RecordedMessage[] }).messages[index]!;
}

/** What the Cast SDK puts on the wire: the request without its classes. */
function wire(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

let sdk: FakeCastSender;
let players = 0;

beforeEach(() => {
  sdk = new FakeCastSender();
  sdk.install();
});

afterEach(() => {
  sdk.uninstall();
});

function tick(): Promise<void> {
  return new Promise<void>((done) => setTimeout(done, 0));
}

const EPISODE: VideoPlaylistItem = {
  id: 2,
  url: 'https://example.test/episode.m3u8',
  title: 'An episode',
  show: 'A series',
  season: 1,
  episode: 2,
  image: 'https://example.test/still.jpg',
};

const SUBTITLED_EPISODE: VideoPlaylistItem = {
  ...EPISODE,
  subtitles: [
    {
      id: 's-en',
      language: 'en',
      label: 'English',
      url: 'https://example.test/subs/en.vtt',
    },
    {
      id: 's-nl',
      language: 'nl',
      label: 'Dutch',
      url: 'https://example.test/subs/nl.ass',
    },
  ],
};

/** A video player plays the item at 90 seconds, then the user casts it. */
async function cast(item: VideoPlaylistItem, subtitle?: number): Promise<void> {
  // The connect takes the first answer, the load the second, the renewal the third.
  const signIns = ['first-sign-in', 'first-sign-in', 'second-sign-in'];
  const holder = document.createElement('div');

  holder.id = `recorded-cast-${++players}`;
  document.body.appendChild(holder);

  const local = makeLocalBackend();
  const player = new NMVideoPlayer(holder.id);

  player.setup({
    backendFactory: () => local,
    cast: {
      credentials: () => ({
        credentials: signIns.shift()!,
        credentialsType: 'bearer',
      }),
    },
  } as never);

  player.addPlugin(CastSenderPlugin);
  await player.ready();
  player.queue([item]);
  await player.load(item);
  await player.play();

  if (subtitle !== undefined) {
    await player.subtitle(subtitle);
  }

  local.time = 90;
  local.fire('timeupdate');
  await player.getPlugin(CastSenderPlugin)!.connect();
  await tick();
}

describe('cast-behavior 42: the recorded cast messages', () => {
  it('cast-behavior 42: the file is the one the native player holds', () => {
    expect(createHash('sha256').update(RECORDED)
      .digest('hex')).toBe(RECORDED_SHA256);
  });

  it('cast-behavior 57: an episode loads with its series, season, episode and subtitle', async () => {
    await cast(EPISODE);

    const { episode } = JSON.parse(RECORDED) as { episode: { media: unknown } };

    expect((wire(sdk.loads[0]) as { media: unknown }).media).toEqual(episode.media);
  });

  it('cast-behavior 19: the web sender loads the recorded subtitle files and the chosen one', async () => {
    await cast(SUBTITLED_EPISODE, 0);

    const { subtitled } = JSON.parse(RECORDED) as { subtitled: { media: unknown; activeTrackIds: number[] } };
    const load = wire(sdk.loads[0]) as { media: unknown; activeTrackIds: number[] };

    expect(load.media).toEqual(subtitled.media);
    expect(load.activeTrackIds).toEqual(subtitled.activeTrackIds);
  });

  it('cast-behavior 42: the web sender loads the recorded message', async () => {
    await cast(MOVIE);

    const { data } = recorded(0);
    const { subtitle, ...metadata } = data.media!.metadata;

    // The recorded movie names its own subtitle; a web item has one only as an episode of a show.
    expect(subtitle).toBe('2026');

    expect(wire(sdk.loads[0])).toEqual({
      ...data,
      media: {
        ...data.media,
        metadata,
      },
    });
  });

  it('cast-behavior 42: the web sender answers the recorded sign-in request', async () => {
    await cast(MOVIE);

    sdk.session!.receive(CAST_RECEIVER_NAMESPACE, recorded(1).data);
    await tick();

    expect(wire(sdk.sent.at(-1)?.message)).toEqual(recorded(2).data);
  });

  it('cast-behavior 19: the web sender writes and reads the recorded track, speed and volume messages', async () => {
    const { choices } = JSON.parse(RECORDED) as { choices: RecordedChoices };
    const holder = document.createElement('div');

    holder.id = `recorded-cast-${++players}`;
    document.body.appendChild(holder);

    const local = makeLocalBackend();

    local.audioTracks.mockReturnValue(LANGUAGES);
    local.subtitleTracks.mockReturnValue(LANGUAGES);

    const player = new NMVideoPlayer(holder.id);

    player.setup({ backendFactory: () => local } as never);
    player.addPlugin(CastSenderPlugin);
    await player.ready();
    player.queue([MOVIE]);
    await player.load(MOVIE);
    await player.play();
    await player.getPlugin(CastSenderPlugin)!.connect();
    await tick();

    const tv = new FakeMediaSession(choices.status.media.tracks, choices.status.activeTrackIds);

    tv.playbackRate = choices.status.playbackRate;
    sdk.session!.mediaSession = tv;
    sdk.report('isMediaLoadedChanged', { isMediaLoaded: true });
    await tick();
    await player.subtitle(1);
    await player.audioTrack(1);
    await player.playbackRate(choices.setPlaybackRate.playbackRate);
    await tick();

    expect({ activeTrackIds: tv.edits.at(-1) }).toEqual(choices.editTracks);
    expect(wire(sdk.sent.at(-1)?.message)).toEqual(choices.setPlaybackRate);

    const volume: unknown[] = [];

    player.on('volume', (data) => { volume.push(data); });
    player.on('mute', (data) => { volume.push(data); });
    tv.report(choices.television);
    sdk.report('volumeLevelChanged', { volumeLevel: choices.volume.level });
    sdk.report('isMutedChanged', { isMuted: choices.volume.muted });
    await tick();

    expect(player.subtitle()?.index).toBe(0);
    expect(player.audioTrack()?.index).toBe(0);
    expect(player.playbackRate()).toBe(choices.television.playbackRate);
    expect(volume).toEqual([{ level: choices.volume.level * 100 }, { muted: choices.volume.muted }]);
  });
});
