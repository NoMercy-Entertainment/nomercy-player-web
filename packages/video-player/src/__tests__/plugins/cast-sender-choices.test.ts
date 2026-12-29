// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * While a cast runs, `subtitle()`, `audioTrack()` and `playbackRate()` work on
 * the television, and a choice made there shows at the sender.
 */

import type { VideoPlaylistItem } from '../../types';
import { FakeCastSender, FakeMediaSession } from '@nomercy-entertainment/test-support/cast-sender';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NMVideoPlayer } from '../../index';
import { CastSenderPlugin } from '../../plugins/cast-sender';
import { makeLocalBackend } from '../helpers/local-backend';

const ITEM: VideoPlaylistItem = {
  id: 1,
  url: 'https://example.test/movie.m3u8',
  title: 'A movie',
};

const AUDIO = [
  {
    id: 'a-en',
    language: 'en',
    label: 'English',
  },
  {
    id: 'a-nl',
    language: 'nl',
    label: 'Dutch',
  },
];

const SUBTITLES = [
  {
    id: 's-en',
    language: 'en',
    label: 'English',
    url: '',
  },
  {
    id: 's-nl',
    language: 'nl',
    label: 'Dutch',
    url: '',
  },
];

const TV_TRACKS = [
  {
    trackId: 11,
    type: 'AUDIO' as const,
    language: 'en',
    name: 'English',
  },
  {
    trackId: 12,
    type: 'AUDIO' as const,
    language: 'nl',
    name: 'Dutch',
  },
  {
    trackId: 21,
    type: 'TEXT' as const,
    language: 'en',
    name: 'English',
  },
  {
    trackId: 22,
    type: 'TEXT' as const,
    language: 'nl',
    name: 'Dutch',
  },
];

let sdk: FakeCastSender;
let players = 0;

beforeEach(() => {
  sdk = new FakeCastSender();
  sdk.install();
});

afterEach(() => {
  vi.useRealTimers();
  sdk.uninstall();
});

function tick(): Promise<void> {
  return new Promise<void>((done) => setTimeout(done, 0));
}

interface Cast {
  player: NMVideoPlayer;
  tv: FakeMediaSession;
  errors: Array<{ code?: string; reason?: string }>;
}

/** A player with two audio and two subtitle tracks casts to a television that has the same. */
async function casting(): Promise<Cast> {
  const holder = document.createElement('div');

  holder.id = `cast-choices-${++players}`;
  document.body.appendChild(holder);

  const local = makeLocalBackend();

  local.audioTracks.mockReturnValue(AUDIO);
  local.subtitleTracks.mockReturnValue(SUBTITLES);

  const player = new NMVideoPlayer(holder.id);

  player.setup({ backendFactory: () => local } as never);
  player.addPlugin(CastSenderPlugin);
  await player.ready();
  player.queue([ITEM]);
  await player.load(ITEM);
  await player.play();

  const plugin = player.getPlugin(CastSenderPlugin)!;
  const errors: Cast['errors'] = [];

  player.on('plugin:cast-sender:cast:error' as never, (data: never) => { errors.push(data); });
  await plugin.connect();
  await tick();

  const tv = new FakeMediaSession(TV_TRACKS, [11]);

  sdk.session!.mediaSession = tv;
  sdk.report('isMediaLoadedChanged', { isMediaLoaded: true });
  await tick();

  return {
    player,
    tv,
    errors,
  };
}

describe('cast-behavior 19: the existing calls work on the television', () => {
  it('cast-behavior 19: subtitle() picks the same track on the television, and null turns it off', async () => {
    const { player, tv } = await casting();

    await player.subtitle(1);
    await tick();

    expect(tv.activeTrackIds).toEqual([22, 11]);

    await player.subtitle(null);
    await tick();

    expect(tv.activeTrackIds).toEqual([11]);
  });

  it('cast-behavior 19: audioTrack() picks the same language on the television', async () => {
    const { player, tv } = await casting();

    await player.audioTrack(1);
    await tick();

    expect(tv.activeTrackIds).toEqual([12]);
  });

  it('cast-behavior 19: playbackRate() asks the television for that speed', async () => {
    const { player, tv } = await casting();

    await player.playbackRate(1.5);
    await tick();

    expect(sdk.sent.at(-1)).toMatchObject({
      namespace: 'urn:x-cast:com.google.cast.media',
      message: {
        type: 'SET_PLAYBACK_RATE',
        playbackRate: 1.5,
        mediaSessionId: tv.mediaSessionId,
      },
    });
  });

  it('cast-behavior 19: a refused track keeps the old one and says why', async () => {
    const { player, tv, errors } = await casting();

    tv.refuses = true;
    await player.subtitle(1);
    await tick();

    expect(player.subtitle()).toBeNull();

    expect(errors).toMatchObject([{
      code: 'cast:command/refused',
      reason: 'cast-tracks-failed-invalid_parameter',
    }]);
  });

  it('cast-behavior 19: a television with no subtitle tracks at all says so, and a paused speed of 0 is not a speed', async () => {
    const { player, errors } = await casting();
    const bare = new FakeMediaSession([], []);

    bare.playbackRate = 0;
    sdk.session!.mediaSession = bare;
    sdk.report('isMediaLoadedChanged', { isMediaLoaded: true });
    await tick();
    await player.subtitle(1);
    await tick();

    expect(player.subtitle()).toBeNull();
    expect(player.playbackRate()).toBe(1);

    expect(errors).toMatchObject([{ reason: 'cast-tracks-failed-no-track' }]);
  });

  it('cast-behavior 19: a speed the television never takes keeps the old one and says why', async () => {
    const { player, errors } = await casting();

    vi.useFakeTimers();
    await player.playbackRate(1.5);
    await vi.advanceTimersByTimeAsync(5000);

    expect(player.playbackRate()).toBe(1);

    expect(errors).toMatchObject([{
      code: 'cast:command/refused',
      reason: 'cast-rate-failed-no-answer',
    }]);
  });

  it('cast-behavior 19: a track and a speed picked on the television show at the sender, and are not sent back', async () => {
    const { player, tv } = await casting();
    const seen: unknown[] = [];
    const sent = sdk.sent.length;

    player.on('subtitle', (data) => { seen.push(data); });
    player.on('playbackRate', (data) => { seen.push(data); });

    tv.report({
      activeTrackIds: [12, 22],
      playbackRate: 1.25,
    });

    await tick();

    expect(seen).toEqual([{ track: 1 }, { rate: 1.25 }]);
    expect(player.audioTrack()?.index).toBe(1);
    expect(tv.edits).toEqual([]);
    expect(sdk.sent).toHaveLength(sent);
  });

  it('cast-behavior 19: what was chosen before the cast is set on the television', async () => {
    const holder = await casting();

    await holder.player.subtitle(0);
    await holder.player.playbackRate(1.5);
    await tick();

    const next = new FakeMediaSession(TV_TRACKS, [11]);

    sdk.session!.mediaSession = next;
    sdk.report('isMediaLoadedChanged', { isMediaLoaded: true });
    await tick();

    expect(next.activeTrackIds).toEqual([21, 11]);
    expect(sdk.sent.at(-1)?.message).toMatchObject({ playbackRate: 1.5 });
  });
});

describe('cast-behavior 18: the television sets the volume', () => {
  it('cast-behavior 18: a volume or mute change there shows as the normal events and is not sent back', async () => {
    const { player } = await casting();
    const seen: unknown[] = [];
    const volumes = sdk.volumes.length;

    player.on('volume', (data) => { seen.push(data); });
    player.on('mute', (data) => { seen.push(data); });
    sdk.report('volumeLevelChanged', { volumeLevel: 0.4 });
    sdk.report('isMutedChanged', { isMuted: true });
    await tick();

    expect(seen).toEqual([{ level: 40 }, { muted: true }]);
    expect(sdk.volumes).toHaveLength(volumes);
    expect(sdk.commands).not.toContain('muteOrUnmute');
  });
});
