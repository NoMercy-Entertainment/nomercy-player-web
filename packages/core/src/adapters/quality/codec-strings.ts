// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SoundFacts, VideoFacts } from './source-offer';

/** Level texts per codec for a picture of up to `pixelsPerSecond`, smallest first. */
const LEVELS = [
  {
    pixelsPerSecond: 1280 * 720 * 30,
    H264: '1F',
    H265: 'L93',
    Av1: '05',
    Vp9: '31',
    dolby: '01',
  },
  {
    pixelsPerSecond: 1920 * 1088 * 30,
    H264: '28',
    H265: 'L120',
    Av1: '08',
    Vp9: '40',
    dolby: '03',
  },
  {
    pixelsPerSecond: 1920 * 1088 * 60,
    H264: '2A',
    H265: 'L123',
    Av1: '09',
    Vp9: '41',
    dolby: '05',
  },
  {
    pixelsPerSecond: 3840 * 2160 * 30,
    H264: '33',
    H265: 'L150',
    Av1: '12',
    Vp9: '50',
    dolby: '07',
  },
  {
    pixelsPerSecond: Infinity,
    H264: '34',
    H265: 'L153',
    Av1: '13',
    Vp9: '51',
    dolby: '09',
  },
] as const;

const H264_PROFILES = {
  422: '7A',
  444: 'F4',
} as const;
const AV1_PROFILES = {
  420: '0',
  422: '2',
  444: '1',
} as const;

const SOUND_STRINGS = new Map<string, string>([
  ['Aac', 'mp4a.40.2'],
  ['Aac lc', 'mp4a.40.2'],
  ['Aac he', 'mp4a.40.5'],
  ['Aac he_v2', 'mp4a.40.29'],
  ['Aac xhe', 'mp4a.40.42'],
  ['Mp3', 'mp4a.6B'],
  ['Flac', 'flac'],
  ['Opus', 'opus'],
  ['Vorbis', 'vorbis'],
  ['Alac', 'alac'],
  ['Ac3', 'ac-3'],
  ['Eac3', 'ec-3'],
  ['Ac4', 'ac-4'],
  ['TrueHd', 'mlpa'],
  ['Dts', 'dtsc'],
  ['Dts core', 'dtsc'],
  ['Dts hra', 'dtsh'],
  ['Dts hd_ma', 'dtsl'],
  ['Dts x', 'dtsx'],
  ['MpegH', 'mhm1.0x0D'],
  ['Iamf', 'iamf.000.000.Opus'],
  ['Pcm', '1'],
]);

/** The name of a codec that nobody told. */
export const UNNAMED_CODEC = 'Other';

/** Every video codec that has a text to ask with. */
export const VIDEO_CODECS = ['H264', 'H265', 'Av1', 'Vp9', 'Vp8', 'Vvc'] as const;

export type VideoCodec = (typeof VIDEO_CODECS)[number];

/** Every sound codec that has a text to ask with. */
export const SOUND_CODECS: ReadonlyArray<string> = [
  ...new Set([...SOUND_STRINGS.keys()].map((name) => name.split(' ')[0] ?? name)),
];

function h265String(video: VideoFacts, level: (typeof LEVELS)[number]): string {
  if (video.range === 'dolbyvision' && video.hdrVersion)
    return `dvh1.${dolbyProfile(video.hdrVersion)}.${level.dolby}`;

  if (video.chroma && video.chroma !== '420')
    return `hvc1.4.10.${level.H265}.90`;

  return (video.bitDepth ?? 8) > 8
    ? `hvc1.2.4.${level.H265}.90`
    : `hvc1.1.6.${level.H265}.90`;
}

function h264String(video: VideoFacts, level: string): string {
  if (video.chroma === '422' || video.chroma === '444')
    return `avc1.${H264_PROFILES[video.chroma]}00${level}`;

  return (video.bitDepth ?? 8) > 8
    ? `avc1.6E00${level}`
    : `avc1.6400${level}`;
}

/** Chrome refuses an HDR question when the text of AV1 or VP9 does not name the same colors. */
function colorFields(video: VideoFacts, before: string, after: string): string {
  if (!video.range || video.range === 'sdr')
    return '';

  return isHlg(video)
    ? `.${before}.09.18.09.${after}`
    : `.${before}.09.16.09.${after}`;
}

export function isHlg(video: VideoFacts): boolean {
  return video.range === 'hlg' || video.hdrVersion === '8.4';
}

/** `8.1` and `8.4` share profile 08; the transfer function tells them apart. */
function dolbyProfile(version: string): string {
  return (version.split('.')[0] ?? version).padStart(2, '0');
}

/**
 * The RFC 6381 text that asks for exactly these facts; `undefined` for a codec that has
 * no text a browser knows.
 */
export function videoCodecString(video: VideoFacts): string | undefined {
  const pixelsPerSecond = video.width * video.height * (video.frameRate ?? 30);
  const level = LEVELS.find((entry) => pixelsPerSecond <= entry.pixelsPerSecond) ?? LEVELS[0];
  const depth = String(video.bitDepth ?? 8).padStart(2, '0');

  switch (video.codec) {
    case 'H264':
      return h264String(video, level.H264);
    case 'H265':
      return h265String(video, level);
    case 'Av1':
      return `av01.${AV1_PROFILES[video.chroma ?? '420']}.${level.Av1}M.${depth}${
        colorFields(video, '0.110', '0')}`;
    case 'Vp9':
      return depth === '08'
        ? `vp09.00.${level.Vp9}.08`
        : `vp09.02.${level.Vp9}.${depth}${colorFields(video, '01', '00')}`;
    case 'Vp8':
      return 'vp8';
    case 'Vvc':
      return 'vvc1.1.L83.CQA';
    default:
      return undefined;
  }
}

/** The type to ask with. VP8 only lives in WebM; every other codec is known inside MP4. */
export function videoContentType(codec: string, text: string): string {
  return codec === 'Vp8'
    ? `video/webm; codecs="${text}"`
    : `video/mp4; codecs="${text}"`;
}

export function soundContentType(codec: string, text: string): string {
  switch (codec) {
    case 'Mp3':
      // MediaSource takes MP3 only under its own name, without a codec text.
      return 'audio/mpeg';
    case 'Vorbis':
      return `audio/webm; codecs="${text}"`;
    case 'Pcm':
      return `audio/wav; codecs="${text}"`;
    default:
      return `audio/mp4; codecs="${text}"`;
  }
}

export function soundCodecString(sound: SoundFacts): string | undefined {
  return sound.version
    ? SOUND_STRINGS.get(`${sound.codec} ${sound.version}`) ?? SOUND_STRINGS.get(sound.codec)
    : SOUND_STRINGS.get(sound.codec);
}

/** Every version of a sound codec that has its own text, in the order above. */
export function soundVersions(codec: string): string[] {
  return [...SOUND_STRINGS.keys()]
    .filter((name) => name.startsWith(`${codec} `))
    .map((name) => name.slice(codec.length + 1));
}

function depthOf(text: string | undefined): Pick<VideoFacts, 'bitDepth'> {
  const bitDepth = Number(text);

  return bitDepth
    ? { bitDepth }
    : {};
}

/** The codec name and bit depth that a playlist's codec text states. */
export function videoFactsOf(tag: string): Pick<VideoFacts, 'codec' | 'bitDepth'> {
  const [name = '', second = '', , fourth] = tag.toLowerCase().split('.');

  switch (name.slice(0, 3)) {
    case 'avc':
      return {
        codec: 'H264',
        bitDepth: /^(?:6e|7a|f4)/.test(second)
          ? 10
          : 8,
      };
    case 'hvc':
    case 'hev':
      return {
        codec: 'H265',
        ...depthOf({
          1: '8',
          2: '10',
        }[second]),
      };
    case 'dvh':
      return {
        codec: 'H265',
        bitDepth: 10,
      };
    case 'av0':
      return {
        codec: 'Av1',
        ...depthOf(fourth),
      };
    case 'dav':
      return {
        codec: 'Av1',
        bitDepth: 10,
      };
    case 'vp0':
    case 'vp9':
      return {
        codec: 'Vp9',
        ...depthOf(fourth),
      };
    case 'vp8':
      return {
        codec: 'Vp8',
        bitDepth: 8,
      };
    default:
      return { codec: UNNAMED_CODEC };
  }
}

const PROFILES_WITH_MORE_COLOR =
  /^(?:avc[1-4]\.(?:7a|f4)|(?:hvc1|hev1)\.[a-c]?(?:[4-9]|\d\d)\.|av01\.[12]|vp09\.0[13])/i;

/** Whether a playlist's codec text names a profile that is not only for 4:2:0 color. */
export function mayHaveMoreColor(tag: string): boolean {
  return PROFILES_WITH_MORE_COLOR.test(tag);
}

/** The codec name behind a playlist's sound text. */
export function soundCodecOf(tag: string): string {
  const known = [...SOUND_STRINGS].find(([, text]) => text.toLowerCase() === tag.toLowerCase());

  if (known)
    return known[0].split(' ')[0] ?? UNNAMED_CODEC;

  return /^mp4a\.40/i.test(tag)
    ? 'Aac'
    : UNNAMED_CODEC;
}
