// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SoundGraph } from '../adapters/quality/playback-host';
import type { MeasuredResult } from '../adapters/quality/source-judge';
import type { SoundFacts, SourceVersion, VideoFacts } from '../adapters/quality/source-offer';
import type { Part, ReasonCode } from '../adapters/quality/verdicts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { browserPlaybackHost } from '../adapters/quality/playback-host';
import { SourceJudge } from '../adapters/quality/source-judge';
import { REASON_CODES } from '../adapters/quality/verdicts';
import { resultsFor } from './measured-results';

/** One source in one browser, and what is known about it. */
interface Try {
  output?: SoundGraph;
  picture?: Partial<VideoFacts>;
  sound?: SoundFacts;
  container?: SourceVersion['container'];
  bitrate?: number;
  bandwidth?: number;
  measured?: MeasuredResult['reason'];
  isHdrScreen?: true;
  usesNativeHls?: true;
  isFirefoxOnWindows?: true;
  isSilentBrowser?: true;
}

/** The part, a source that gets the code, and the nearest source that gets another one. */
type NearMiss = readonly [part: Part, given: Try, near: Try, nearReason: ReasonCode];

const SMALL: VideoFacts = {
  codec: 'H264',
  width: 1280,
  height: 720,
  frameRate: 30,
  bitDepth: 8,
  chroma: '420',
  range: 'sdr',
};

const HDR10 = {
  codec: 'H265',
  bitDepth: 10,
  range: 'hdr10',
} as const satisfies Partial<VideoFacts>;

const FULL_HD = {
  width: 1920,
  height: 1080,
} as const satisfies Partial<VideoFacts>;

const MEGABIT = 1_000_000;

const SURROUND = {
  codec: 'Aac',
  channels: 6,
} as const satisfies SoundFacts;

const STEREO_OUTPUT = {
  sampleRate: 48_000,
  destination: {
    channelCount: 2,
    maxChannelCount: 2,
  },
} as const satisfies SoundGraph;

/** A decoder that takes Full HD at 30 frames per second, and less data at that size. */
function takesPicture({ contentType, width, framerate, bitrate }: VideoConfiguration): boolean {
  const isKnown = /"(?:avc1\.64|hvc1\.[12]\.|av01|vp09)/.test(contentType);
  const mostData = width > 1280
    ? 10 * MEGABIT
    : 20 * MEGABIT;

  return isKnown && width <= 1920 && framerate <= 30 && bitrate <= mostData;
}

/** AAC in up to 6 channels, without xHE; parametric stereo needs its second channel. */
function takesSound({ contentType, channels = '2' }: AudioConfiguration): boolean {
  const isMonoParametric = contentType.includes('mp4a.40.29') && channels === '1';

  return /"mp4a\.40\.(?:2|5|29)"/.test(contentType) && Number(channels) <= 6 && !isMonoParametric;
}

function openBrowser({ isHdrScreen, isFirefoxOnWindows, isSilentBrowser }: Try): void {
  vi.stubGlobal('MediaSource', class {
    static isTypeSupported = (): boolean => true;
  });

  vi.stubGlobal('matchMedia', () => ({ matches: isHdrScreen === true }));

  vi.stubGlobal('navigator', {
    userAgent: isFirefoxOnWindows
      ? 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0'
      : 'Mozilla/5.0',
    mediaCapabilities: {
      decodingInfo: async ({ video, audio }: MediaDecodingConfiguration) => {
        if (isSilentBrowser)
          throw new TypeError('not understood');

        return {
          supported: (!video || takesPicture(video)) && (!audio || takesSound(audio)),
          smooth: !video?.contentType.includes('av01'),
          powerEfficient: !video?.contentType.includes('vp09'),
        };
      },
    },
  });

  vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockImplementation((type) =>
    type === 'video/mp4' || type === 'video/mp4; codecs="avc1.64001F, mp4a.40.2"'
      ? 'maybe'
      : '');
}

async function reasonFor(part: Part, attempt: Try): Promise<ReasonCode | undefined> {
  const {
    picture,
    sound = { codec: 'Aac' },
    container = 'hls_fmp4',
    bitrate,
    bandwidth,
    measured,
    usesNativeHls,
    output,
  } = attempt;

  openBrowser(attempt);
  const { verdicts } = await new SourceJudge({
    host: () => browserPlaybackHost(usesNativeHls, output),
    needsChip: true,
    measured: () => measured && resultsFor(measured, 312),
  }).judge({
    id: 'film',
    url: 'https://example.com/film.m3u8',
    container,
    ...(bitrate
      ? { bitrate }
      : {}),
    video: {
      ...SMALL,
      ...picture,
    },
    sound: [sound],
  }, bandwidth
    ? { bandwidth }
    : {});

  return verdicts[part]?.reason;
}

const GIVEN = {
  video_codec_missing: ['video_decoder', { picture: { codec: 'Vvc' } }, {}, 'system_says_smooth'],
  sound_codec_missing: [
    'sound_decoder',
    { sound: { codec: 'Dts' } },
    { sound: { codec: 'Aac' } },
    'system_says_smooth',
  ],
  container_unsupported: [
    'container',
    { container: 'mkv' },
    { container: 'mp4' },
    'system_says_yes',
  ],
  container_codec_pair_unsupported: [
    'container',
    {
      container: 'hls_ts',
      picture: { codec: 'Av1' },
    },
    { container: 'hls_ts' },
    'system_says_yes',
  ],
  video_profile_unsupported: [
    'video_decoder',
    { picture: { codecTag: 'avc1.58A01E' } },
    { picture: { codecTag: 'avc1.64001E' } },
    'system_says_smooth',
  ],
  video_chroma_unsupported: [
    'video_decoder',
    { picture: { chroma: '444' } },
    { picture: { chroma: '420' } },
    'system_says_smooth',
  ],
  video_bit_depth_unsupported: [
    'video_decoder',
    { picture: { bitDepth: 10 } },
    { picture: { bitDepth: 8 } },
    'system_says_smooth',
  ],
  video_hdr_format_unsupported: [
    'video_decoder',
    {
      picture: {
        ...HDR10,
        range: 'dolbyvision',
        hdrVersion: '5',
      },
    },
    {
      picture: {
        ...HDR10,
        range: 'dolbyvision',
        hdrVersion: '8.1',
      },
    },
    'system_says_smooth',
  ],
  video_size_unsupported: [
    'video_decoder',
    {
      picture: {
        width: 3840,
        height: 2160,
      },
    },
    { picture: FULL_HD },
    'system_says_smooth',
  ],
  video_frame_rate_unsupported: [
    'video_decoder',
    { picture: { frameRate: 60 } },
    { picture: { frameRate: 30 } },
    'system_says_smooth',
  ],
  video_bitrate_unsupported: [
    'video_decoder',
    { picture: { bitrate: 30 * MEGABIT } },
    { picture: { bitrate: 20 * MEGABIT } },
    'system_says_smooth',
  ],
  video_combination_unsupported: [
    'video_decoder',
    {
      picture: {
        ...FULL_HD,
        bitrate: 15 * MEGABIT,
      },
    },
    { picture: { bitrate: 15 * MEGABIT } },
    'system_says_smooth',
  ],
  screen_no_hdr: [
    'screen',
    {
      picture: HDR10,
      usesNativeHls: true,
    },
    {
      picture: HDR10,
      usesNativeHls: true,
      isHdrScreen: true,
    },
    'screen_shows_range',
  ],
  screen_shows_range: [
    'screen',
    {
      picture: HDR10,
      isHdrScreen: true,
    },
    { picture: HDR10 },
    'screen_range_mapped',
  ],
  screen_shows_base_range: [
    'screen',
    {
      picture: {
        ...HDR10,
        range: 'hdr10plus',
      },
      isHdrScreen: true,
    },
    {
      picture: HDR10,
      isHdrScreen: true,
    },
    'screen_shows_range',
  ],
  screen_range_mapped: ['screen', { picture: HDR10 }, {}, 'screen_shows_range'],
  sound_version_unsupported: [
    'sound_decoder',
    {
      sound: {
        codec: 'Aac',
        version: 'xhe',
      },
    },
    {
      sound: {
        codec: 'Aac',
        version: 'he',
      },
    },
    'system_says_smooth',
  ],
  sound_channels_unsupported: [
    'sound_decoder',
    {
      sound: {
        codec: 'Aac',
        channels: 8,
      },
    },
    {
      sound: {
        codec: 'Aac',
        channels: 6,
      },
    },
    'system_says_smooth',
  ],
  sound_combination_unsupported: [
    'sound_decoder',
    {
      sound: {
        codec: 'Aac',
        version: 'he_v2',
        channels: 1,
      },
    },
    {
      sound: {
        codec: 'Aac',
        version: 'he_v2',
        channels: 2,
      },
    },
    'system_says_smooth',
  ],
  output_passthrough_unsupported: [
    'sound_output',
    { sound: { codec: 'Dts' } },
    {},
    'output_plays',
  ],
  output_downmixed: [
    'sound_output',
    {
      sound: SURROUND,
      output: STEREO_OUTPUT,
    },
    {
      sound: SURROUND,
      output: {
        ...STEREO_OUTPUT,
        destination: {
          channelCount: 6,
          maxChannelCount: 6,
        },
      },
    },
    'output_plays',
  ],
  output_resampled: [
    'sound_output',
    {
      sound: {
        codec: 'Aac',
        sampleRate: 44_100,
      },
      output: STEREO_OUTPUT,
    },
    {
      sound: {
        codec: 'Aac',
        sampleRate: 48_000,
      },
      output: STEREO_OUTPUT,
    },
    'output_plays',
  ],
  output_plays: ['sound_output', {}, { measured: 'measured_no_sound' }, 'measured_no_sound'],
  measured_no_sound: ['sound_output', { measured: 'measured_no_sound' }, {}, 'output_plays'],
  measured_decode_error: [
    'video_decoder',
    { measured: 'measured_decode_error' },
    {},
    'system_says_smooth',
  ],
  measured_black_picture: [
    'video_decoder',
    { measured: 'measured_black_picture' },
    {},
    'system_says_smooth',
  ],
  measured_smooth: ['video_decoder', { measured: 'measured_smooth' }, {}, 'system_says_smooth'],
  measured_dropped_frames: [
    'video_decoder',
    { measured: 'measured_dropped_frames' },
    {},
    'system_says_smooth',
  ],
  line_too_slow: [
    'line',
    {
      bitrate: 8 * MEGABIT,
      bandwidth: 7 * MEGABIT,
    },
    {
      bitrate: 8 * MEGABIT,
      bandwidth: 8 * MEGABIT,
    },
    'line_fits',
  ],
  line_fits: [
    'line',
    {
      bitrate: 8 * MEGABIT,
      bandwidth: 8 * MEGABIT,
    },
    { bitrate: 8 * MEGABIT },
    'line_not_measured',
  ],
  line_not_measured: [
    'line',
    { bitrate: 8 * MEGABIT },
    {
      bitrate: 8 * MEGABIT,
      bandwidth: 8 * MEGABIT,
    },
    'line_fits',
  ],
  system_says_yes: ['container', {}, { container: 'avi' }, 'container_unsupported'],
  system_says_smooth: ['video_decoder', {}, { picture: { codec: 'Av1' } }, 'system_says_rough'],
  system_says_rough: ['video_decoder', { picture: { codec: 'Av1' } }, {}, 'system_says_smooth'],
  no_decoder_chip: ['video_decoder', { picture: { codec: 'Vp9' } }, {}, 'system_says_smooth'],
  system_no_answer: ['video_decoder', { isSilentBrowser: true }, {}, 'system_says_smooth'],
  system_unreliable: [
    'video_decoder',
    {
      picture: { codec: 'H265' },
      isFirefoxOnWindows: true,
    },
    { isFirefoxOnWindows: true },
    'system_says_smooth',
  ],
  source_value_missing: [
    'video_decoder',
    { picture: { unknown: ['frame_rate'] } },
    {},
    'system_says_smooth',
  ],
} as const satisfies Partial<Record<ReasonCode, NearMiss>>;

/** A browser has the question; this engine does not ask it yet. */
const NOT_ASKED_YET = [
  'sound_sample_rate_unsupported',
] as const satisfies ReasonCode[];

/** Told while playing and not by a question: processor-load.test.ts, offer-session.test.ts. */
const TOLD_WHILE_PLAYING = [
  'device_busy',
  'screen_hdcp_missing',
] as const satisfies ReasonCode[];

/** No browser tells this, or only a newer contract sends it. */
const NEVER_IN_A_BROWSER = [
  'device_hot',
  'power_saving',
  'low_memory',
  'decoders_in_use',
  'output_in_use',
  'turned_off_by_user',
  'output_bit_perfect',
  'output_passthrough',
  'output_channels_unsupported',
  'output_sample_rate_unsupported',
  'sound_bit_depth_unsupported',
  'video_level_unsupported',
  'video_interlaced_unsupported',
  'screen_hdr_format_unsupported',
  'video_property_unsupported',
  'screen_property_unsupported',
  'sound_property_unsupported',
  'output_property_unsupported',
] as const satisfies ReasonCode[];

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('a browser gives each reason only to the source it is true for', () => {
  it.each(Object.entries(GIVEN))('%s', async (reason, [part, given, near, nearReason]) => {
    expect([await reasonFor(part, given), await reasonFor(part, near)])
      .toEqual([reason, nearReason]);
  });

  it('and tells surround in a stereo mix from an output that takes no surround', async () => {
    const attempt = {
      sound: SURROUND,
      output: {
        ...STEREO_OUTPUT,
        destination: {
          channelCount: 2,
          maxChannelCount: 6,
        },
      },
    } as const satisfies Try;

    const { output } = browserPlaybackHost(false, attempt.output);

    expect([await reasonFor('sound_output', attempt), output()]).toEqual(['output_downmixed', {
      mixRate: 48_000,
      mixChannels: 2,
      maxChannels: 6,
    }]);
  });

  it('and every reason of a verdict is tried here or named as not given', () => {
    const named = [
      ...Object.keys(GIVEN),
      ...NOT_ASKED_YET,
      ...TOLD_WHILE_PLAYING,
      ...NEVER_IN_A_BROWSER,
    ];
    const ofVerdicts = Object.entries(REASON_CODES).flatMap(([kind, codes]) =>
      kind === 'fault'
        ? []
        : codes);

    expect(named.sort()).toEqual(ofVerdicts.sort());
  });
});

describe('a device that is too warm refuses large pictures only', () => {
  it('reports the mix rate difference for a rate in hertz', async () => {
    expect(await reasonFor('sound_output', {
      sound: { codec: 'Aac', sampleRateHz: 44_100 },
      output: STEREO_OUTPUT,
    })).toBe('output_resampled');
  });

  async function reasonAt(width: number, loadSizeLimit?: number, videoCodec?: string): Promise<unknown> {
    openBrowser({});
    const { verdicts } = await new SourceJudge({
      needsChip: false,
      ...(loadSizeLimit
        ? { loadSizeLimit }
        : {}),
      restrictions: () => [{
        reason: 'device_hot',
        ...(videoCodec
          ? { videoCodec }
          : {}),
        property: 'heat',
        source: null,
        device: null,
      }],
    }).judge({
      id: 'film',
      url: 'https://example.com/film.m3u8',
      container: 'hls_fmp4',
      video: {
        ...SMALL,
        width,
      },
      sound: [],
    });

    return verdicts.video_decoder;
  }

  it('applies a picture limit only to the named codec', async () => {
    expect(await reasonAt(1920, 1280, 'other')).toMatchObject({ reason: 'system_says_smooth' });
  });

  it('above 1920 when nobody sets a limit', async () => {
    expect(await reasonAt(1920)).toMatchObject({ reason: 'system_says_smooth' });
  });

  it('above the limit the app sets, and names that limit', async () => {
    expect(await reasonAt(1920, 1280)).toMatchObject({
      reason: 'device_hot',
      source: 1920,
      device: 1280,
    });
  });
});
