// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** Translations and chapters never fail playback, but a failure is written to the log. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { composeMixins, playerCoreMethods } from '../index';
import { makeFakeLogger } from './helpers/fake-logger';
import { MockPlayerBase } from './helpers/mock-player-base';

class MockPlayer extends MockPlayerBase {
  declare setup: (config: Record<string, unknown>) => this;
  declare language: (lang: string) => Promise<void>;
  declare resolveItemTrackUrls: (item: unknown) => Promise<unknown>;
  declare _chapterLoader: () => Promise<never>;
}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

function makePlayer(id: string): MockPlayer {
  const div = document.createElement('div');

  div.id = id;
  document.body.appendChild(div);

  return new MockPlayer(div.id);
}

const chapterItem = {
  id: 1,
  url: 'https://media.example.test/1.mp4',
  tracks: [{
    kind: 'chapters',
    file: 'https://media.example.test/1.vtt',
  }],
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('a loader failure', () => {
  it('of translations is written to the log with its type', async () => {
    const logger = makeFakeLogger();
    const player = makePlayer('told-translations');

    player.setup({
      logger,
      loadTranslations: async () => {
        throw new RangeError('no');
      },
    });

    await player.language('fr');

    expect(logger.calls).toContain('warn:translations could not be loaded (fr): RangeError');
  });

  it('of a chapter file is written to the log with its type', async () => {
    const logger = makeFakeLogger();
    const player = makePlayer('told-chapter-file');

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    player.setup({ logger });
    await player.resolveItemTrackUrls(chapterItem);

    expect(logger.calls.filter((line) => line.startsWith('warn:chapters could not be loaded: ')))
      .toHaveLength(1);
  });

  it('of a chapter source is written to the log with its type', async () => {
    const logger = makeFakeLogger();
    const player = makePlayer('told-chapter-source');

    player.setup({ logger });

    // The video player sets this from its `chapterSource` option.
    player._chapterLoader = async () => {
      throw new SyntaxError('bad');
    };

    await player.resolveItemTrackUrls({
      id: 2,
      url: 'https://media.example.test/2.mp4',
    });

    expect(logger.calls).toContain('warn:chapters could not be loaded: SyntaxError');
  });
});
