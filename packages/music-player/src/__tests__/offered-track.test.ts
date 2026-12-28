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
    }],
  };
}

afterEach(() => {
  document.body.innerHTML = '';
  Reflect.deleteProperty(navigator, 'mediaCapabilities');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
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
