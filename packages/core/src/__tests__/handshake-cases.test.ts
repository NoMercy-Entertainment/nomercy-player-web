// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlaybackHost } from '../adapters/quality/playback-host';
import type {
  MeasuredResults,
  Restriction,
  SourceJudgeOptions,
} from '../adapters/quality/source-judge';
import type {
  Container,
  RequestableSource,
  SourceOffer,
  SourceVersion,
  VideoRange,
} from '../adapters/quality/source-offer';
import type { Verdict } from '../adapters/quality/verdicts';
import cases from '@nomercy-entertainment/test-support/handshake/cases.json';
import schema from '@nomercy-entertainment/test-support/handshake/handshake.schema.json';
import { describe, expect, it } from 'vitest';
import { soundCodecOf, soundCodecString, videoFactsOf } from '../adapters/quality/codec-strings';
import { MeasuredMemory } from '../adapters/quality/measured-memory';
import { SourceJudge } from '../adapters/quality/source-judge';
import { CONTAINERS, isRequestable } from '../adapters/quality/source-offer';
import { answerOffer } from '../adapters/quality/source-ranking';
import { variantSource } from '../adapters/quality/variant-capabilities';
import { HANDSHAKE_CONTRACT, REASON_CODES } from '../adapters/quality/verdicts';
import { resultsFor } from './measured-results';

interface CaseVideo {
  codec: string;
  codec_tag?: string;
  width: number;
  height: number;
  frame_rate?: number;
  bit_depth?: number;
  range?: string;
  hdr_version?: string;
  unknown?: string[];
}

interface CaseSound {
  codec: string;
  version?: string;
  channels?: number;
  sample_rate_hz?: number;
  language?: string;
}

interface CaseSource {
  id: string;
  url?: string;
  container: string;
  bitrate_kbps?: number;
  video_action?: string;
  sound_action?: string;
  slow?: boolean;
  video?: CaseVideo;
  sound: CaseSound[];
}

interface CaseDecoder {
  codec: string;
  max_bit_depth?: number;
  max_side?: number;
  max_pixels_per_second?: number;
  hdr_versions?: string[];
  smooth?: boolean;
  chip?: boolean;
}

interface CaseDevice {
  containers: string[];
  video: CaseDecoder[];
  needs_chip?: boolean;
  screen: { ranges: string[]; maps_range: boolean };
  sound: Array<{ codec: string; versions?: string[] }>;
  output: {
    type: string;
    passthrough?: string[];
    mix_rate_hz?: number;
    bit_perfect_rates_hz?: number[];
  };
}

interface CaseMeasured {
  id: string;
  reason: string;
  at_seconds: number;
}

interface CaseRestriction {
  reason: string;
  codec?: string;
  property: string;
  source: number;
  device: number;
}

interface HandshakeCase {
  name: string;
  device: string;
  offer: string | null;
  line_kbps?: number;
  bit_perfect?: boolean;
  sound_language?: string;
  now?: CaseRestriction[];
  measured?: CaseMeasured[];
  expect: {
    ranked: string[];
    action: string;
    choice?: { because: object };
    verdicts: object;
  };
}

interface CaseFile {
  file: string;
  reason?: string;
  from_start?: boolean;
  played?: boolean;
}

interface CaseMemory {
  name: string;
  now?: string[];
  files: CaseFile[];
  remembered: boolean;
}

/** The only reasons a result can carry here: the types refuse the other faults of the cases. */
const MEASURED = [
  'measured_decode_error',
  'measured_black_picture',
  'measured_no_sound',
  'measured_dropped_frames',
] as const;

const RANGES = ['sdr', 'hdr10', 'hdr10plus', 'hlg', 'dolbyvision'] as const satisfies VideoRange[];
const memoryShapes: CaseMemory[] = cases.memory_cases;
const shared: HandshakeCase[] = cases.cases;
const devices = new Map<string, CaseDevice>(Object.entries(cases.devices));
const offers = new Map<string, { versions: CaseSource[]; targets: CaseSource[] }>(
  Object.entries(cases.offers),
);
const plain = new Map<string, object>(Object.entries(cases.plain));

function rangeNamed(name: string | undefined): VideoRange | undefined {
  return RANGES.find((range) => range === name);
}

function containerNamed(name: string): Container {
  return CONTAINERS.find((container) => container === name) ?? 'other';
}

function engineSource(source: CaseSource): SourceVersion | RequestableSource {
  const { video } = source;
  const range = rangeNamed(video?.range);
  const shape = {
    id: source.id,
    container: containerNamed(source.container),
    ...(source.bitrate_kbps
      ? { bitrate: source.bitrate_kbps * 1000 }
      : {}),
    ...(video
      ? {
          video: {
            codec: video.codec,
            width: video.width,
            height: video.height,
            ...(video.codec_tag
              ? { codecTag: video.codec_tag }
              : {}),
            ...(video.frame_rate
              ? { frameRate: video.frame_rate }
              : {}),
            ...(video.bit_depth
              ? { bitDepth: video.bit_depth }
              : {}),
            ...(range
              ? { range }
              : {}),
            ...(video.hdr_version
              ? { hdrVersion: video.hdr_version }
              : {}),
            ...(video.unknown
              ? { unknown: video.unknown }
              : {}),
          },
        }
      : {}),
    sound: source.sound.map(({ sample_rate_hz: sampleRate, ...sound }) => ({
      ...sound,
      ...(sampleRate
        ? { sampleRate }
        : {}),
    })),
  };

  return source.url
    ? {
        ...shape,
        url: source.url,
      }
    : {
        ...shape,
        ...(source.slow
          ? { slow: true }
          : {}),
        videoAction: source.video_action === 'copy'
          ? 'copy'
          : 'encode',
        soundAction: source.sound_action === 'copy'
          ? 'copy'
          : 'encode',
      };
}

function engineOffer(name: string): SourceOffer {
  const offer = offers.get(name);

  if (!offer)
    throw new Error(`cases.json has no offer "${name}"`);

  const versions = offer.versions.map(engineSource);
  const targets = offer.targets.map(engineSource);

  return {
    id: name,
    versions: versions.flatMap((source) =>
      isRequestable(source)
        ? []
        : [source]),
    targets: targets.filter(isRequestable),
  };
}

function codecIn(contentType: string): string {
  return /codecs="([^"]+)"/.exec(contentType)?.[1] ?? '';
}

function dolbyVersion(codec: string, transferFunction: string | undefined): string | undefined {
  const profile = Number(/^dvh1\.(\d+)/.exec(codec)?.[1]);

  if (profile === 8) {
    return transferFunction === 'hlg'
      ? '8.4'
      : '8.1';
  }

  return profile
    ? String(profile)
    : undefined;
}

/** Answers a picture question the way the decoder list of the device does. */
function pictureReply(device: CaseDevice, video: VideoConfiguration): CaseDecoder | undefined {
  const codec = codecIn(video.contentType);
  const { codec: name, bitDepth = 8 } = videoFactsOf(codec);
  const version = dolbyVersion(codec, video.transferFunction);
  const decoder = device.video.find((entry) => entry.codec === name);

  if (!decoder)
    return undefined;

  const isWithin = bitDepth <= (decoder.max_bit_depth ?? Infinity) &&
    Math.max(video.width, video.height) <= (decoder.max_side ?? Infinity) &&
    video.width * video.height * video.framerate <= (decoder.max_pixels_per_second ?? Infinity);
  const isVersionKnown = !version || (decoder.hdr_versions ?? [version]).includes(version);

  return isWithin && isVersionKnown
    ? decoder
    : undefined;
}

function hears(device: CaseDevice, contentType: string): boolean {
  const codec = codecIn(contentType);
  const decoder = device.sound.find((entry) => entry.codec === soundCodecOf(codec));

  return Boolean(decoder && (!decoder.versions || decoder.versions.some((version) =>
    soundCodecString({
      codec: decoder.codec,
      version,
    }) === codec)));
}

function hostOf(device: CaseDevice): PlaybackHost {
  const { passthrough, mix_rate_hz: mixRate, bit_perfect_rates_hz: bitPerfect } = device.output;

  return {
    isTypeSupported: () => undefined,
    isUnreliable: (codec) => device.video.some((entry) =>
      entry.smooth === undefined && entry.codec === videoFactsOf(codec).codec),
    opens: (container) => device.containers.includes(container),
    screen: () => ({
      ranges: RANGES.filter((range) => device.screen.ranges.includes(range)),
      mapsRange: device.screen.maps_range,
      showsNothingOf: RANGES,
    }),
    output: () => ({
      ...(passthrough
        ? { passthrough }
        : {}),
      ...(bitPerfect
        ? { bitPerfectRates: bitPerfect }
        : {}),
      ...(mixRate
        ? { mixRate }
        : {}),
    }),
    decodingInfo: async ({ video, audio }) => {
      const decoder = video && pictureReply(device, video);

      return {
        supported: Boolean(decoder) || Boolean(audio && hears(device, audio.contentType)),
        smooth: decoder?.smooth ?? true,
        powerEfficient: decoder?.chip ?? true,
      };
    },
  };
}

function measuredOf({ measured = [] }: HandshakeCase, id: string): MeasuredResults | undefined {
  const entry = measured.find((result) => result.id === id);
  const reason = (['measured_decode_error', 'measured_black_picture', 'measured_no_sound'] as const)
    .find((code) => code === entry?.reason);

  return entry && reason && resultsFor(reason, entry.at_seconds);
}

function restrictionsOf({ now = [] }: HandshakeCase): Restriction[] {
  return now.flatMap(({ reason: name, ...values }) => {
    const reason = REASON_CODES.now.find((code) => code === name);

    return reason && reason !== 'line_too_slow'
      ? [{
          ...values,
          reason,
        }]
      : [];
  });
}

function withoutProof({ proof, ...verdict }: Verdict): object {
  return verdict;
}

async function answer(
  shape: HandshakeCase,
  offer: SourceOffer,
  measured: SourceJudgeOptions['measured'] = ({ id }) => measuredOf(shape, id),
): Promise<object> {
  const device = devices.get(shape.device);

  if (!device)
    throw new Error(`cases.json has no device "${shape.device}"`);

  const judge = new SourceJudge({
    host: () => hostOf(device),
    needsChip: device.needs_chip ?? false,
    measured,
    restrictions: () => restrictionsOf(shape),
  });
  const box = {
    widthPx: Math.max(0, ...offer.versions.map(({ video }) => video?.width ?? 0)),
    heightPx: Math.max(0, ...offer.versions.map(({ video }) => video?.height ?? 0)),
  };
  const { ranked, judged, because } = await answerOffer(judge, offer, box, {
    ...(shape.line_kbps
      ? { bandwidth: shape.line_kbps * 1000 }
      : {}),
    ...(shape.sound_language
      ? { soundLanguage: shape.sound_language }
      : {}),
    bitPerfect: shape.bit_perfect ?? false,
  });

  return {
    ranked: ranked.map(({ source }) => source.id),
    because: ranked[0] && isRequestable(ranked[0].source)
      ? because
      : undefined,
    verdicts: Object.fromEntries(judged.map(({ source, verdicts }) => [
      source.id,
      Object.fromEntries(Object.entries(verdicts).map(([part, verdict]) =>
        [part, withoutProof(verdict)])),
    ])),
  };
}

function expected(shape: HandshakeCase, offer: SourceOffer): object {
  const named = new Map<string, object>(Object.entries(shape.expect.verdicts));

  return {
    ranked: shape.expect.ranked,
    because: shape.expect.choice?.because,
    verdicts: Object.fromEntries([...offer.versions, ...offer.targets].map((source) => {
      const own = new Map<string, object>(Object.entries(named.get(source.id) ?? {}));
      const parts = [
        'container',
        ...(source.video
          ? ['video_decoder', 'screen']
          : []),
        ...(source.sound.length > 0
          ? ['sound_decoder', 'sound_output']
          : []),
        'line',
      ];

      return [source.id, Object.fromEntries(parts.map((part) => [
        part,
        own.get(part) ?? plain.get(part === 'line' && shape.line_kbps
          ? 'line_measured'
          : part),
      ]))];
    })),
  };
}

const withOffer = shared.filter(({ offer }) => offer !== null);

describe('the shared handshake cases', () => {
  it('belong to the contract this engine speaks', () => {
    expect([schema.$defs.offer.properties.contract.const, cases.cases.length])
      .toEqual([HANDSHAKE_CONTRACT, 43]);
  });

  it('name the same reasons as the engine', () => {
    const { $defs: defs } = schema;
    const codes = [
      defs.codec_code,
      defs.property_code,
      defs.combination_code,
      defs.now_code,
      defs.accept_code,
      defs.unknown_code,
      defs.fault_code,
    ].flatMap((list) => list.enum);

    expect(Object.values(REASON_CODES).flat()).toEqual(codes);
  });

  it.each(withOffer)('$name', async (shape) => {
    const offer = engineOffer(shape.offer ?? '');

    expect(await answer(shape, offer)).toEqual(expected(shape, offer));
  });

  it('leave the choice to the server when no offer came', async () => {
    const [shape] = shared.filter(({ offer }) => offer === null);

    expect([shape?.expect.action, shape?.expect.ranked]).toEqual(['server_decides', []]);
  });
});

function shapeFile(name: string): SourceVersion {
  return {
    id: name,
    url: `https://example.com/${name}.m3u8`,
    container: 'hls_fmp4',
    video: {
      codec: 'H265',
      width: 3840,
      height: 2160,
    },
    sound: [{
      codec: 'Aac',
      channels: 2,
    }],
  };
}

async function playedOut(memory: MeasuredMemory, { file, played, reason, from_start }: CaseFile): Promise<void> {
  const measured = MEASURED.find((known) => known === reason);

  if (played) {
    await memory.add(shapeFile(file), {
      reason: 'measured_smooth',
      atSeconds: 4,
      parts: ['picture', 'sound'],
    });

    return;
  }

  if (measured) {
    await memory.add(shapeFile(file), {
      reason: measured,
      atSeconds: 1,
      isFromStart: from_start === true,
    });
  }
}

describe('the shared memory cases', () => {
  it('are all here', () => {
    expect(memoryShapes).toHaveLength(13);
  });

  it.each(memoryShapes)('$name', async ({ now = [], files, remembered }) => {
    const memory = new MeasuredMemory({
      restrictions: () => now.map(() => ({
        reason: 'device_hot',
        property: 'temperature',
        source: 0,
        device: 1,
      })),
    });

    for (const file of files) {
      await playedOut(memory, file);
    }

    expect(Object.keys(memory.find(shapeFile('a-new-one'))).length > 0).toBe(remembered);
  });
});

describe('what playback showed of an offer', () => {
  it('is known of a version after the same picture failed as a playlist level', async () => {
    const memory = new MeasuredMemory();
    const level = variantSource({
      label: '2160p',
      index: 0,
      videoCodec: 'hvc1.2.4.H150.90',
      soundCodecs: ['mp4a.40.2'],
      width: 3840,
      height: 2160,
      frameRate: 23.976,
      bitrate: 25_000_000,
      transferFunction: 'pq',
    });

    for (const name of ['first', 'second']) {
      await memory.add({
        ...level,
        url: `https://example.com/${name}.m3u8`,
      }, {
        reason: 'measured_black_picture',
        atSeconds: 6,
        isFromStart: true,
      });
    }

    expect(engineOffer('hdr_only').versions.map((version) => memory.find(version)))
      .toEqual([resultsFor('measured_black_picture', 6)]);
  });

  it('puts the version that lost its sound decoder last', async () => {
    const shape: HandshakeCase = {
      name: 'a film in two versions on a TV',
      device: 'tv_bedroom',
      offer: 'h264_4k60',
      expect: {
        ranked: [],
        action: 'direct',
        verdicts: {},
      },
    };
    const offer = engineOffer('h264_4k60');
    const stopped = await answer(shape, offer, ({ id }) =>
      id === 'v:2160p30'
        ? {
            sound: {
              reason: 'measured_decode_error',
              atSeconds: 12,
            },
          }
        : undefined);

    expect([await answer(shape, offer), stopped]).toMatchObject([
      { ranked: ['v:2160p30', 'v:1440p60'] },
      { ranked: ['v:1440p60', 'v:2160p30'] },
    ]);
  });
});
