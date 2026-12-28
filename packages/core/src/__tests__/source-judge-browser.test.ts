// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlaybackHost, ScreenAnswer } from '../adapters/quality/playback-host';
import type { SourceVersion, VideoFacts, VideoRange } from '../adapters/quality/source-offer';
import type { ReasonCode } from '../adapters/quality/verdicts';
import { describe, expect, it } from 'vitest';
import { SourceJudge } from '../adapters/quality/source-judge';

const FILM: VideoFacts = {
  codec: 'Av1',
  width: 1920,
  height: 1080,
  frameRate: 24,
  bitDepth: 10,
  range: 'hdr10',
};

const HDR_COLORS = /\.09\.(?:16|18)\.09\./;
const NOT_IN_MEDIA_SOURCE = /matroska|ogg|flac;|"mp4a\.6B"|"mp3"|mp4; codecs="vp8"/;

/** Answers as Chrome 143 on Windows did when it was asked these questions. */
function supportedInChrome({ type, video, audio }: MediaDecodingConfiguration): boolean {
  const contentType = video?.contentType ?? audio?.contentType ?? '';
  const isDolbyVision = contentType.includes('"dv');
  const needsColors = /"(?:av01|vp09)/.test(contentType) && video?.transferFunction !== undefined;

  if (isDolbyVision || video?.hdrMetadataType)
    return false;

  if (needsColors && !HDR_COLORS.test(contentType))
    return false;

  return type === 'file' || !NOT_IN_MEDIA_SOURCE.test(contentType);
}

function chrome(screen: Partial<ScreenAnswer> = {}): PlaybackHost {
  return {
    isTypeSupported: () => undefined,
    isUnreliable: () => false,
    opens: () => true,
    screen: () => ({
      ranges: [],
      mapsRange: true,
      ...screen,
    }),
    output: () => ({}),
    decodingInfo: async (question) => ({
      supported: supportedInChrome(question),
      smooth: true,
    }),
  };
}

function version(facts: Partial<SourceVersion>): SourceVersion {
  return {
    id: 'v:1',
    url: '/film.m3u8',
    container: 'hls_fmp4',
    sound: [],
    ...facts,
  };
}

async function reasons(
  source: Partial<SourceVersion>,
  screen?: Partial<ScreenAnswer>,
): Promise<object> {
  const { verdicts } = await new SourceJudge({
    host: () => chrome(screen),
    needsChip: false,
  }).judge(version(source));

  return Object.fromEntries(Object.entries(verdicts).map(([part, { reason }]) => [part, reason]));
}

describe('a picture that Chrome plays is not refused by the way of asking', () => {
  it.each([
    ['AV1 in HDR10', FILM],
    ['AV1 in HLG', { ...FILM, range: 'hlg' }],
    ['VP9 in HDR10', { ...FILM, codec: 'Vp9' }],
    ['HDR10+, which plays as HDR10', {
      ...FILM,
      codec: 'H265',
      range: 'hdr10plus',
    }],
    ['VP8', {
      codec: 'Vp8',
      width: 640,
      height: 360,
      frameRate: 24,
      bitDepth: 8,
      range: 'sdr',
    }],
    [
      'the HDR10 layer of Dolby Vision 8.1',
      {
        ...FILM,
        codec: 'H265',
        range: 'dolbyvision',
        hdrVersion: '8.1',
      },
    ],
  ] as const satisfies Array<[string, VideoFacts]>)('%s', async (_name, video) => {
    expect(await reasons({ video })).toMatchObject({ video_decoder: 'system_says_smooth' });
  });

  it.each([
    ['5', undefined],
    ['8.1', 'dvh1.08.06'],
  ] as const)('refuses Dolby Vision %s in %s, which has no layer it can take', async (
    hdrVersion,
    codecTag,
  ) => {
    const video: VideoFacts = {
      ...FILM,
      codec: 'H265',
      range: 'dolbyvision',
      hdrVersion,
      ...(codecTag
        ? { codecTag }
        : {}),
    };

    expect(await reasons({ video }))
      .toMatchObject({ video_decoder: 'video_hdr_format_unsupported' });
  });
});

describe('sound is asked in a file that can hold it', () => {
  it.each([
    ['mp3', 'Mp3'],
    ['ogg', 'Vorbis'],
    ['flac', 'Flac'],
    ['wav', 'Pcm'],
    ['hls_ts', 'Mp3'],
  ] as const)('in %s: %s', async (container, codec) => {
    const answered = await reasons({
      container,
      sound: [{
        codec,
        channels: 2,
      }],
    });

    expect(answered).toMatchObject({ sound_decoder: 'system_says_smooth' });
  });
});

describe('a screen that shows one HDR range', () => {
  const dolby = {
    ...FILM,
    codec: 'H265',
    range: 'dolbyvision',
  } as const satisfies VideoFacts;

  it.each([
    ['HDR10+ as HDR10', 'hdr10', { ...FILM, range: 'hdr10plus' }, 'screen_shows_base_range'],
    ['8.1 as HDR10', 'hdr10', { ...dolby, hdrVersion: '8.1' }, 'screen_shows_base_range'],
    ['8.4 as HLG', 'hlg', { ...dolby, hdrVersion: '8.4' }, 'screen_shows_base_range'],
    ['8.4 not as HDR10', 'hdr10', { ...dolby, hdrVersion: '8.4' }, 'screen_range_mapped'],
    ['8.1 not as HLG', 'hlg', { ...dolby, hdrVersion: '8.1' }, 'screen_range_mapped'],
    ['5, without a base picture', 'hdr10', { ...dolby, hdrVersion: '5' }, 'screen_range_mapped'],
    ['HDR10 as it is', 'hdr10', FILM, 'screen_shows_range'],
  ] as const satisfies Array<[string, VideoRange, VideoFacts, ReasonCode]>)(
    'shows %s',
    async (_name, range, video, screen) => {
      expect(await reasons({ video }, { ranges: [range] })).toMatchObject({ screen });
    },
  );
});

describe('a screen without HDR', () => {
  const nativePlayer = {
    mapsRange: false,
    mapsBesidePlain: true,
    showsNothingOf: ['hdr10'],
  } as const satisfies Partial<ScreenAnswer>;

  it('refuses only what was proven to show nothing', async () => {
    expect(await reasons({ video: FILM }, nativePlayer)).toMatchObject({ screen: 'screen_no_hdr' });
  });

  it('tries a range nobody measured', async () => {
    const video: VideoFacts = {
      ...FILM,
      range: 'hdr10plus',
    };

    expect(await reasons({ video }, nativePlayer)).toMatchObject({ screen: 'system_no_answer' });
  });

  it('shows HDR as normal color when the browser maps it', async () => {
    expect(await reasons({ video: FILM })).toMatchObject({ screen: 'screen_range_mapped' });
  });
});
