// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SourceVersion } from '../adapters/quality/source-offer';
import type { Verdict } from '../adapters/quality/verdicts';
import { describe, expect, it } from 'vitest';
import { explanationOf, failureRefusal } from '../adapters/quality/source-failure';

const SOURCE = {
  id: '0',
  url: 'https://media.example.com/film.m3u8',
  container: 'hls_fmp4',
  video: {
    codec: 'H265',
    width: 1920,
    height: 1080,
  },
  sound: [{ codec: 'EAC3', channels: 6 }],
} as const satisfies SourceVersion;

const NO_CODEC = {
  answer: 'no',
  scope: 'codec',
  reason: 'video_codec_missing',
  proof: { kind: 'not_known' },
} as const satisfies Verdict;

const NO_HDR = {
  answer: 'no',
  scope: 'property',
  reason: 'screen_no_hdr',
  property: 'range',
  source: 'hdr10',
  device: 'sdr',
  proof: { kind: 'not_known' },
} as const satisfies Verdict;

const TOO_BUSY = {
  answer: 'no',
  scope: 'property',
  reason: 'device_busy',
  lasts: 'now',
  property: 'load',
  source: 1920,
  device: 1280,
  proof: { kind: 'not_known' },
} as const satisfies Verdict;

const NO_ANSWER = {
  answer: 'not_known',
  reason: 'system_no_answer',
  proof: { kind: 'not_known' },
} as const satisfies Verdict;

const BLACK = {
  reason: 'measured_black_picture',
  atSeconds: 6,
} as const;

const ONLY_SOUND = {
  container: 'm4a',
  sound: SOURCE.sound,
} as const;

const STOPPED = {
  reason: 'measured_decode_error',
  atSeconds: 6,
} as const;

const SILENT = {
  reason: 'measured_no_sound',
  atSeconds: 6,
} as const;

describe('explanationOf', () => {
  it('gives the first part that says no', () => {
    expect(explanationOf({
      screen: NO_HDR,
      video_decoder: NO_CODEC,
    })).toEqual({
      part: 'video_decoder',
      verdict: NO_CODEC,
    });
  });

  it('takes no busy device for the reason that nothing plays', () => {
    expect(explanationOf({ video_decoder: TOO_BUSY })).toBeUndefined();
  });
});

describe('failureRefusal', () => {
  it('names a verdict that was there before what was measured', () => {
    expect(failureRefusal(BLACK, SOURCE, { screen: NO_HDR })).toEqual({
      part: 'screen',
      verdict: NO_HDR,
    });
  });

  it('names the part in doubt when no part says no', () => {
    expect(failureRefusal(BLACK, SOURCE, { screen: NO_ANSWER })).toMatchObject({
      part: 'screen',
      verdict: { reason: 'measured_black_picture' },
    });
  });

  it('names the picture decoder when nothing is in doubt', () => {
    expect(failureRefusal(BLACK, SOURCE, {})).toMatchObject({
      part: 'video_decoder',
      verdict: {
        reason: 'measured_black_picture',
        proof: {
          kind: 'measured',
          atSeconds: 6,
        },
      },
    });
  });

  it('takes the part that the engine named, also over one in doubt', () => {
    expect(failureRefusal({ ...STOPPED, part: 'sound_decoder' }, SOURCE, { video_decoder: NO_ANSWER }))
      .toMatchObject({
        part: 'sound_decoder',
        verdict: { reason: 'measured_decode_error' },
      });
  });

  it('explains no silence with the picture', () => {
    expect(failureRefusal(SILENT, SOURCE, { video_decoder: NO_CODEC })).toMatchObject({
      part: 'sound_output',
      verdict: {
        reason: 'measured_no_sound',
        values: {
          codec: 'EAC3',
          channels: 6,
        },
      },
    });
  });

  it.each([
    ['a part is in doubt', SOURCE, { sound_decoder: NO_ANSWER }, 'H265'],
    ['nothing is in doubt', SOURCE, {}, 'H265'],
    ['the source has only sound', ONLY_SOUND, {}, null],
  ])('names no part for a decoder that stopped when %s', (_name, source, verdicts, picture) => {
    const refusal = failureRefusal(STOPPED, source, verdicts);

    expect(refusal).not.toHaveProperty('part');

    expect(refusal.verdict).toMatchObject({
      reason: 'measured_decode_error',
      values: {
        picture,
        sound: 'EAC3',
      },
    });
  });

  it('names the container and the codec when the buffer takes no such pair', () => {
    const failure = {
      reason: 'container_codec_pair_unsupported',
      atSeconds: 0,
    } as const;

    expect(failureRefusal(failure, SOURCE, {})).toMatchObject({
      part: 'container',
      verdict: {
        reason: 'container_codec_pair_unsupported',
        values: {
          container: 'hls_fmp4',
          codec: 'H265',
        },
      },
    });
  });
});
