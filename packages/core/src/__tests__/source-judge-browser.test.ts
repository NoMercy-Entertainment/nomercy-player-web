// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlaybackHost, ScreenAnswer } from '../adapters/quality/playback-host';
import type { SourceVersion, VideoFacts, VideoRange } from '../adapters/quality/source-offer';
import type { VideoVariant } from '../adapters/quality/variant-capabilities';
import type { VariantPane } from '../adapters/quality/variant-ranking';
import type { ReasonCode } from '../adapters/quality/verdicts';
import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { browserPlaybackHost } from '../adapters/quality/playback-host';
import { SourceJudge } from '../adapters/quality/source-judge';
import { VariantCapabilities } from '../adapters/quality/variant-capabilities';
import { rankVariants } from '../adapters/quality/variant-ranking';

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
    id: 'film',
    url: '/film.m3u8',
    container: 'hls_fmp4',
    sound: [],
    ...facts,
  };
}

async function reasons(
  source: Partial<SourceVersion>,
  screen?: Partial<ScreenAnswer>,
  host: Partial<PlaybackHost> = {},
): Promise<object> {
  const { verdicts } = await new SourceJudge({
    host: () => ({
      ...chrome(screen),
      ...host,
    }),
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

describe('a browser that says HDR without the version', () => {
  const dolby = {
    ...FILM,
    codec: 'H265',
    range: 'dolbyvision',
  } as const satisfies VideoFacts;
  const takesDolbyVision = {
    decodingInfo: async () => ({
      supported: true,
      smooth: true,
    }),
  } as const satisfies Partial<PlaybackHost>;

  it.each([
    ['HDR10 as it is', FILM, 'screen_shows_range'],
    ['HLG as it is', { ...FILM, range: 'hlg' }, 'screen_shows_range'],
    ['HDR10+ as HDR10', { ...FILM, range: 'hdr10plus' }, 'screen_shows_base_range'],
    ['refused 8.1 as HDR10', { ...dolby, hdrVersion: '8.1' }, 'screen_shows_base_range'],
    ['refused 8.4 as HLG', { ...dolby, hdrVersion: '8.4' }, 'screen_shows_base_range'],
    ['refused 5 as unknown', { ...dolby, hdrVersion: '5' }, 'system_no_answer'],
  ] as const satisfies Array<[string, VideoFacts, ReasonCode]>)(
    'shows %s',
    async (_name, video, screen) => {
      expect(await reasons({ video }, { ranges: 'hdr' })).toMatchObject({ screen });
    },
  );

  it.each(['5', '8.1', '8.4'])('shows Dolby Vision %s when it takes that text', async (version) => {
    const video: VideoFacts = {
      ...dolby,
      hdrVersion: version,
    };

    expect(await reasons({ video }, { ranges: 'hdr' }, takesDolbyVision))
      .toMatchObject({ screen: 'screen_shows_range' });
  });

  it('ranks the Dolby Vision variant of a playlist first only when it takes that text', async () => {
    const variant = {
      index: 0,
      label: '1080p',
      width: 1920,
      height: 1080,
      frameRate: 24,
      bitrate: 8_000_000,
      soundCodecs: [],
      dynamicRange: 'hdr',
      transferFunction: 'pq',
      videoCodec: 'hvc1.2.4.L123.B0',
    } as const satisfies VideoVariant;
    const ladder = [
      variant,
      {
        ...variant,
        index: 1,
        videoCodec: 'dvh1.08.05',
      },
    ] as const satisfies VideoVariant[];

    const best = async (host: Partial<PlaybackHost>): Promise<string | undefined> => {
      const capabilities = new VariantCapabilities({
        probe: {
          ...chrome(),
          ...host,
        },
        needsChip: false,
      });
      const answered = await Promise.all(ladder.map(async (entry) => ({
        ...entry,
        answer: await capabilities.ask(entry),
      })));
      const pane = {
        hdr: true,
        widthPx: 1920,
        heightPx: 1080,
      } as const satisfies VariantPane;

      return rankVariants(answered, pane)[0]?.videoCodec;
    };

    expect([await best(takesDolbyVision), await best({})])
      .toEqual(['dvh1.08.05', 'hvc1.2.4.L123.B0']);
  });
});

describe('a name that this player does not know is tried, not refused', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ['a container', { container: 'other' }],
    [
      'a codec in a transport stream',
      {
        container: 'hls_ts',
        video: {
          ...FILM,
          codec: 'Vp10',
        },
      },
    ],
  ] as const satisfies Array<[string, Partial<SourceVersion>]>)('%s', async (_name, source) => {
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockImplementation((type) =>
      type
        ? 'maybe'
        : '');

    const { opens } = browserPlaybackHost();

    expect(await reasons(source, {}, { opens })).toMatchObject({ container: 'system_no_answer' });
  });
});

describe('H.265 in a transport stream', () => {
  const stream = {
    container: 'hls_ts',
    video: {
      ...FILM,
      codec: 'H265',
    },
  } as const satisfies Partial<SourceVersion>;

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    [true, 'H265', 'system_no_answer'],
    [true, 'H264', 'system_says_yes'],
    [false, 'H265', 'system_says_yes'],
    [false, 'Av1', 'container_codec_pair_unsupported'],
  ] as const)('own player %s, %s: %s', async (usesNativeHls, codec, container) => {
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('maybe');

    const { opens } = browserPlaybackHost(usesNativeHls);
    const video: VideoFacts = {
      ...stream.video,
      codec,
    };

    expect(await reasons({
      ...stream,
      video,
    }, {}, { opens })).toMatchObject({ container });
  });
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
