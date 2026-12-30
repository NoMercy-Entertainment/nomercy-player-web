// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { IPlayer } from '../index';
import { afterEach, describe, expect, it } from 'vitest';
import {
  composeMixins,
  makePlayerErrorEvent,
  playerCoreMethods,
  PlayerError,
  REASON_CODES,
  reasonTextKey,
} from '../index';
import { MockPlayerBase } from './helpers/mock-player-base';

class MockPlayer extends MockPlayerBase {
  declare errorText: IPlayer['errorText'];
  declare translation: (language: string, key: string, value: string) => void;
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

  it.each([
    ['en', 'This file is not on the server now.'],
    ['nl', 'Dit bestand staat nu niet op de server.'],
  ])('explains a missing title in %s', async (language, sentence) => {
    const player = await playerIn(language);
    const error = new PlayerError({
      code: 'core:media/load-failed',
      scope: { kind: 'core' },
      context: { httpStatus: 404 },
    });

    expect(player.errorText({ item: { id: 'title' }, error })).toBe(sentence);
  });

  it('names the unsupported video format on a warning', async () => {
    const player = await playerIn('en');
    const error = new PlayerError({
      code: 'core:media/codec-unsupported',
      scope: { kind: 'core' },
      reason: 'video_codec_missing',
      context: { codec: 'HEVC' },
    });
    const warning = makePlayerErrorEvent(error, 'warning', error.scope);

    expect(player.errorText(warning)).toBe('This device cannot play HEVC video.');
  });

  it('explains the obstacle behind an exhausted offer', async () => {
    const player = await playerIn('en');
    const error = new PlayerError({
      code: 'core:media/nothing-left',
      scope: { kind: 'core' },
      reason: 'nothing_left',
      context: { because: 'source_corrupt' },
    });

    expect(player.errorText(error)).toBe('This file is damaged.');
  });

  it('keeps the plugin details for support only', async () => {
    const player = await playerIn('en');
    const error = new PlayerError({
      code: 'core:plugin/missing-dep',
      scope: { kind: 'core' },
      message: 'Network timeout',
    });

    expect(player.errorText(error)).toBe('The player has a problem.');
    expect(error.code).toBe('core:plugin/missing-dep');
    expect(error.message).toBe('Network timeout');
  });

  it.each([
    ['video_codec_missing', 'This device cannot play this video.'],
    ['sound_codec_missing', 'This device cannot play this sound.'],
    ['screen_hdr_format_unsupported', 'This screen cannot show this video.'],
    ['output_property_unsupported', 'Your sound output cannot play this sound.'],
    ['container_unsupported', 'This device cannot play this format.'],
  ] as const)('uses the part sentence without values for %s', async (reason, sentence) => {
    const player = await playerIn('en');
    const error = new PlayerError({
      code: 'core:media/codec-unsupported',
      scope: { kind: 'core' },
      reason,
      context: { codec: ' ', source: null },
    });

    expect(player.errorText(error)).toBe(sentence);
  });

  it('uses the property named in a refusal', async () => {
    const player = await playerIn('en');
    const error = new PlayerError({
      code: 'core:media/load-failed',
      scope: { kind: 'core' },
      reason: 'video_property_unsupported',
      context: { property: 'HDR' },
    });

    expect(player.errorText(error)).toBe('This device cannot play this video (HDR).');
  });

  it('uses the matching comparison from the offer', async () => {
    const player = await playerIn('en');
    const reason = 'sound_channels_unsupported';
    const sound = {
      reason,
      source: 6,
      device: 2,
      property: 'channels',
    };
    const error = new PlayerError({
      code: 'core:media/nothing-left',
      scope: { kind: 'core' },
      reason: 'nothing_left',
      context: { because: reason, verdicts: { main: { sound_decoder: sound } } },
    });

    expect(player.errorText(error)).toBe('The sound has 6 channels. This device plays up to 2.');
  });

  it.each([
    ['core:network/offline', 'No internet connection.'],
    ['core:media/decode-skip', 'This file is damaged.'],
    ['core:media/preload-failed', 'The player has a problem.'],
    ['core:media/missing-url', 'The player has a problem.'],
    ['core:auth/request-build-failed', 'The player has a problem.'],
    ['core:network/parse-failed', 'The player has a problem.'],
    ['core:drm/license-empty', 'This file is copy protected.'],
    ['core:network/service-unavailable', 'The server has a problem.'],
    ['cast:session/lost', 'Casting has stopped.'],
    ['cast:receiver/launch-failed', 'Casting is unavailable.'],
    ['cast:receiver/no-ack', 'The cast device cannot complete this request.'],
    ['cast:command/refused', 'The cast device cannot complete this request.'],
    ['plugin:lyrics/fetch-failed', 'Lyrics are unavailable.'],
    ['plugin:lyrics/no-parser', 'Lyrics are unavailable.'],
    ['libass:track/invalid', 'Subtitles are unavailable.'],
    ['libass:font/unreadable', 'Subtitles are unavailable.'],
    ['core:policy/audioOutputPickerUnsupported', 'The sound output cannot be changed on this device.'],
    ['core:policy/setSinkIdUnsupported', 'The sound output cannot be changed on this device.'],
  ])('describes the viewer impact of %s', async (code, sentence) => {
    const player = await playerIn('en');
    const error = new PlayerError({
      code,
      scope: { kind: 'core' },
      ...(code === 'core:network/service-unavailable'
        ? { context: { httpStatus: 503 } }
        : {}),
      ...(code === 'core:media/preload-failed'
        ? { reason: 'source_missing' }
        : {}),
      ...(code === 'core:media/decode-skip'
        ? { reason: 'measured_decode_error' }
        : {}),
    });

    expect(player.errorText(error)).toBe(sentence);
  });

  it('uses the app translation for a code without a reason', async () => {
    const player = await playerIn('en');
    const error = new PlayerError({
      code: 'cast:session/lost',
      scope: { kind: 'core' },
    });

    player.translation('en', 'core.cast.stopped', 'The TV disconnected.');

    expect(player.errorText(error)).toBe('The TV disconnected.');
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
