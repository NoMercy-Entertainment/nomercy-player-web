// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SourceVersion } from '@nomercy-entertainment/nomercy-player-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioElementBackend } from '../adapters/audio-backend/html5-audio';
import { NMMusicPlayer } from '../index';

const PLAYER_ID = 'offered-track';

function version(id: string, codec: string): SourceVersion {
  return {
    id,
    url: `https://media.example.com/${id}`,
    container: codec === 'Flac'
      ? 'flac'
      : 'mp3',
    bitrate: 320_000,
    sound: [{
      codec,
      channels: 2,
      sampleRate: 44_100,
      // Not known for the MP3, so the FLAC is in a better group where it plays.
      ...(codec === 'Flac'
        ? {}
        : { unknown: ['channels'] as const satisfies string[] }),
    }],
  };
}

afterEach(() => {
  document.body.innerHTML = '';
  Reflect.deleteProperty(navigator, 'mediaCapabilities');
  Reflect.deleteProperty(navigator, 'mediaDevices');
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** A player with one track of two files; FLAC plays well where it is not refused. */
async function playTrack(isFlacRefused: boolean): Promise<{
  element: HTMLMediaElement;
  player: NMMusicPlayer;
  change: (refusesFlac: boolean) => Promise<void>;
}> {
  const output = new EventTarget();
  let isRefused = isFlacRefused;

  vi.stubGlobal('MediaSource', { isTypeSupported: () => true });
  vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('probably');

  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: output,
  });

  Object.defineProperty(navigator, 'mediaCapabilities', {
    configurable: true,
    value: {
      decodingInfo: async ({ audio }: MediaDecodingConfiguration) => {
        const isFlac = audio?.contentType.includes('flac') ?? false;

        return {
          supported: !(isFlac && isRefused),
          smooth: isFlac,
          powerEfficient: true,
        };
      },
    },
  });

  document.body.innerHTML = `<div id="${PLAYER_ID}"></div>`;
  const backend = new AudioElementBackend(document.body);
  const element = backend.mediaElement();

  vi.spyOn(element, 'load').mockImplementation(() => {
    element.dispatchEvent(new Event('loadedmetadata'));
  });

  const player = new NMMusicPlayer(PLAYER_ID).setup({ backendFactory: () => backend });

  await player.ready();

  player.queue([{
    id: 'track',
    name: 'Track',
    offer: {
      id: 'offer-1',
      versions: [version('flac', 'Flac'), version('mp3', 'Mp3')],
      targets: [],
    },
  }]);

  await player.load(player.queue()[0]!);
  vi.useFakeTimers();

  const change = async (refusesFlac: boolean): Promise<void> => {
    isRefused = refusesFlac;
    output.dispatchEvent(new Event('devicechange'));
    await vi.advanceTimersByTimeAsync(1000);
  };

  return {
    element,
    player,
    change,
  };
}

describe('a change of the sound output while a track plays', () => {
  const FLAC = 'https://media.example.com/flac';
  const MP3 = 'https://media.example.com/mp3';

  // sound/release-route
  it('changing the output after release cannot switch the old player to another file', async () => {
    const { element, player, change } = await playTrack(false);

    expect(element.src).toBe(FLAC);
    await player.dispose();

    const releasedSource = element.src;

    await change(true);
    expect(element.src).toBe(releasedSource);
  });

  it('leaves a file that becomes no in the middle of the track', async () => {
    const { element, player, change } = await playTrack(false);

    await change(true);
    const { src } = element;

    await player.dispose();

    expect(src).toBe(MP3);
  });

  it('keeps the file in the middle of the track when only a better one comes back', async () => {
    const { element, player, change } = await playTrack(true);

    await change(false);
    const { src } = element;

    await player.dispose();

    expect(src).toBe(MP3);
  });

  it('does not cut a crossfade', async () => {
    const { element, player, change } = await playTrack(false);

    Reflect.set(player, '_isTransitioning', true);
    await change(true);
    const { src } = element;

    Reflect.set(player, '_isTransitioning', false);
    await player.dispose();

    expect(src).toBe(FLAC);
  });
});

describe('a track with an offer', () => {
  it('refuses the file this browser does not open, and plays the other version', async () => {
    vi.stubGlobal('MediaSource', { isTypeSupported: (type: string) => !type.includes('flac') });

    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockImplementation((type) =>
      type.includes('flac')
        ? ''
        : 'probably');

    Object.defineProperty(navigator, 'mediaCapabilities', {
      configurable: true,
      value: {
        decodingInfo: async ({ audio }: MediaDecodingConfiguration) => ({
          supported: !audio?.contentType.includes('flac'),
          smooth: true,
          powerEfficient: true,
        }),
      },
    });

    document.body.innerHTML = `<div id="${PLAYER_ID}"></div>`;
    const backend = new AudioElementBackend(document.body);
    const element = backend.mediaElement();
    const told: string[] = [];

    vi.spyOn(element, 'load').mockImplementation(() => {
      element.dispatchEvent(new Event('loadedmetadata'));
    });

    const player = new NMMusicPlayer(PLAYER_ID).setup({ backendFactory: () => backend });

    await player.ready();

    player.on('source:refused', ({ id, part, verdict }) =>
      told.push(`refused ${id} ${part} ${verdict.reason}`));

    player.on('source:chosen', ({ id }) =>
      told.push(`chosen ${id}`));

    player.queue([{
      id: 'track',
      name: 'Track',
      offer: {
        id: 'offer-1',
        versions: [version('flac', 'Flac'), version('mp3', 'Mp3')],
        targets: [],
      },
    }]);

    await player.load(player.queue()[0]!);
    const { src } = element;

    await player.dispose();

    expect([told, src]).toEqual([
      ['refused flac container container_unsupported', 'chosen mp3'],
      'https://media.example.com/mp3',
    ]);
  });
});
