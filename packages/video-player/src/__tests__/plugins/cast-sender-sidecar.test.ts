// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * The item's subtitle files travel with the load: VTT as Cast text tracks,
 * every other kind in `customData` for a receiver that draws it itself.
 */

import type { VideoPlaylistItem } from '../../types';
import { FakeCastSender, FakeMediaSession } from '@nomercy-entertainment/test-support/cast-sender';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NMVideoPlayer } from '../../index';
import { CastSenderPlugin } from '../../plugins/cast-sender';
import { makeLocalBackend } from '../helpers/local-backend';

const ITEM: VideoPlaylistItem = {
  id: 1,
  url: 'https://example.test/movie.m3u8',
  title: 'A movie',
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

interface SentLoad {
  media: {
    tracks?: Array<Record<string, unknown>>;
    customData?: Record<string, unknown>;
  };
  activeTrackIds?: number[];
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

async function casting(chosen: number | null, item: VideoPlaylistItem = ITEM): Promise<{
  player: NMVideoPlayer;
  errors: Array<{ code?: string; reason?: string }>;
  load: SentLoad;
}> {
  const holder = document.createElement('div');

  holder.id = `cast-sidecar-${++players}`;
  document.body.appendChild(holder);

  const player = new NMVideoPlayer(holder.id);

  player.setup({ backendFactory: () => makeLocalBackend() } as never);
  player.addPlugin(CastSenderPlugin);
  await player.ready();
  player.queue([item]);
  await player.load(item);
  await player.play();
  await player.subtitle(chosen);

  const errors: Array<{ code?: string; reason?: string }> = [];

  player.on('plugin:cast-sender:cast:error' as never, (data: never) => { errors.push(data); });
  await player.getPlugin(CastSenderPlugin)!.connect();
  await tick();

  return {
    player,
    errors,
    load: sdk.loads.at(-1) as unknown as SentLoad,
  };
}

/** A television that reports only the tracks it can draw itself. */
async function television(active: number[]): Promise<FakeMediaSession> {
  const tv = new FakeMediaSession([
    {
      trackId: 1,
      type: 'TEXT',
      language: 'en',
      name: 'English',
    },
  ], active);

  sdk.session!.mediaSession = tv;
  sdk.report('isMediaLoadedChanged', { isMediaLoaded: true });
  await tick();

  return tv;
}

describe('cast-behavior 19: subtitle files go with the load', () => {
  it('cast-behavior 19: a VTT file is a text track and the chosen one is active at once', async () => {
    const { load } = await casting(0);

    expect(load.media.tracks).toMatchObject([{
      trackId: 1,
      type: 'TEXT',
      subtype: 'SUBTITLES',
      trackContentId: 'https://example.test/subs/en.vtt',
      trackContentType: 'text/vtt',
      language: 'en',
      name: 'English',
    }]);

    expect(load.activeTrackIds).toEqual([1]);
  });

  it('cast-behavior 19: another kind travels in customData for a receiver that draws it', async () => {
    const { load } = await casting(1);

    expect(load.media.customData).toMatchObject({
      subtitles: [{
        id: 2,
        language: 'nl',
        name: 'Dutch',
        url: 'https://example.test/subs/nl.ass',
        format: 'ass',
      }],
      activeSubtitle: 2,
    });

    expect(load.activeTrackIds).toBeUndefined();
  });

  it('keeps where the server gives a file in time windows', async () => {
    const windows = 'https://example.test/subs/nl/windows';
    const file = 'https://example.test/subs/nl.ass';
    const typed = await casting(1, {
      ...ITEM,
      subtitles: [ITEM.subtitles![0]!, { ...ITEM.subtitles![1]!, windows }],
    });
    const wire = await casting(0, {
      id: 2,
      url: ITEM.url,
      title: 'Another movie',
      tracks: [{
        kind: 'subtitles',
        file,
        windows,
      }],
    } as unknown as VideoPlaylistItem);

    expect(typed.load.media.customData).toMatchObject({ subtitles: [{ url: file, windows }] });
    expect(wire.load.media.customData).toMatchObject({ subtitles: [{ url: file, windows }] });
  });

  it('cast-behavior 19: a television that cannot draw the kind says so', async () => {
    const { player, errors } = await casting(null);
    const tv = await television([]);

    await player.subtitle(1);
    await tick();

    expect(errors).toMatchObject([{
      code: 'cast:receiver/unsupported',
      reason: 'cast-tracks-failed-unsupported-kind',
    }]);

    expect(player.subtitle()).toBeNull();
    expect(tv.edits).toEqual([]);
  });
});
