// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { afterEach, describe, expect, it } from 'vitest';
import {
  composeMixins,
  playerCoreMethods,
  REASON_CODES,
  reasonTextKey,
} from '../index';
import { MockPlayerBase } from './helpers/mock-player-base';

class MockPlayer extends MockPlayerBase {
  declare setup: (config: { language?: string }) => this;
  declare ready: () => Promise<void>;
  declare t: (key: string, vars?: Record<string, string>) => string;
}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

const CODES = Object.values(REASON_CODES).flat();

async function playerIn(language: string): Promise<MockPlayer> {
  document.body.innerHTML = '<div id="reason-texts"></div>';
  const player = new MockPlayer('reason-texts').setup({ language });

  await player.ready();

  return player;
}

describe('every reason code has a text a viewer can read', () => {
  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
  });

  it('in English, with no two codes sharing one text', async () => {
    const player = await playerIn('en');
    const texts = CODES.map((code) => player.t(reasonTextKey(code)));

    expect(texts.filter((text) => text.startsWith('core.reason.'))).toEqual([]);
    expect(new Set(texts).size).toBe(CODES.length);
  });

  it('with the values of the source and the device filled in', async () => {
    const player = await playerIn('en');
    const text = player.t(reasonTextKey('video_bit_depth_unsupported'), {
      source: '10',
      device: '8',
    });

    expect(text).toBe('The video is 10-bit. This device plays up to 8-bit.');
  });

  it('in the language of the viewer', async () => {
    const player = await playerIn('de');

    expect(player.t(reasonTextKey('line_too_slow')))
      .toBe('Ihre Verbindung ist für diese Version zu langsam.');
  });

  it('in English for a viewer whose language the player does not have', async () => {
    const player = await playerIn('tlh');

    expect(player.t(reasonTextKey('line_too_slow')))
      .toBe('Your connection is too slow for this version.');
  });
});
