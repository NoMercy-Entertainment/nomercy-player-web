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
import { FakeCastSender } from '@nomercy-entertainment/test-support/cast-sender';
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
const RECORDED_SHA256 = '0ae726850f6a84d0e2096fc6521613b88529f2f81f2173cc37453922bce3a06f';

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

/** A video player plays the item at 90 seconds, then the user casts it. */
async function cast(item: VideoPlaylistItem): Promise<void> {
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

  it('cast-behavior 42: an episode loads with its series, season, episode and subtitle', async () => {
    await cast(EPISODE);

    const { episode } = JSON.parse(RECORDED) as { episode: { media: unknown } };

    expect((wire(sdk.loads[0]) as { media: unknown }).media).toEqual(episode.media);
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
});
