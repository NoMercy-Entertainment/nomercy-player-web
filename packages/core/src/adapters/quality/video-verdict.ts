// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { HostQuestions, HostReply, PlaybackHost } from './playback-host';
import type { VideoFacts } from './source-offer';
import type {
  Proof,
  PropertyReason,
  Value,
  Verdict,
} from './verdicts';
import { isHlg, videoCodecString, videoContentType } from './codec-strings';

/** Asked with when nobody knows the value. */
const ASSUMED_FRAME_RATE = 30;
const ASSUMED_BITRATE = 4_000_000;

/** Small and plain: a decoder that refuses this does not have the codec. */
export const SMALL_PICTURE = {
  width: 640,
  height: 360,
  frameRate: 30,
  bitDepth: 8,
  chroma: '420',
  range: 'sdr',
} as const satisfies Omit<VideoFacts, 'codec'>;

export interface VideoAnswer {
  verdict: Verdict;
  /** `false` when no decoder chip takes the picture; absent when nobody can tell. */
  powerEfficient?: boolean;
  /** Only when the host took the codec text of Dolby Vision itself, not its base layer. */
  playsDolbyVision?: true;
}

export interface VideoAsker {
  host: PlaybackHost;
  questions: HostQuestions;
  /** The way the picture reaches the decoder. */
  type: MediaDecodingType;
  /** `true` on a phone, tablet or TV: there smooth without a decoder chip stutters. */
  needsChip: boolean;
}

/** One value of the picture that is tried by itself on the small picture. */
interface SingleValue {
  property: string;
  reason: PropertyReason;
  source: Value;
  /** The small picture with only this value of the source in it. */
  facts: Partial<VideoFacts>;
  /** What to try to find the limit, best first, as the value to name and its facts. */
  limits: ReadonlyArray<readonly [Value, Partial<VideoFacts>]>;
  /** Every accepted limit is named, not only the best. */
  namesAll?: true;
}

/** Without `hdrMetadataType`: Chrome says no to HDR10+ metadata, and plays such a film as HDR10. */
function hdrQuestion(video: VideoFacts): Partial<VideoConfiguration> {
  if (!video.range || video.range === 'sdr')
    return {};

  return {
    transferFunction: isHlg(video)
      ? 'hlg'
      : 'pq',
    colorGamut: 'rec2020',
  };
}

/** The HDR10 or HLG picture that a player without Dolby Vision shows of the same file. */
function dolbyBaseLayer(video: VideoFacts): VideoFacts | undefined {
  const { hdrVersion, ...base } = video;
  const isOnlyDolby = video.codecTag?.startsWith('dv') ?? false;

  if (isOnlyDolby || (hdrVersion !== '8.1' && hdrVersion !== '8.4'))
    return undefined;

  return {
    ...base,
    range: isHlg(video)
      ? 'hlg'
      : 'hdr10',
  };
}

function questionFor(
  video: VideoFacts,
  codec: string,
  type: MediaDecodingType,
): MediaDecodingConfiguration {
  return {
    type,
    video: {
      contentType: videoContentType(video.codec, codec),
      width: video.width,
      height: video.height,
      framerate: video.frameRate ?? ASSUMED_FRAME_RATE,
      bitrate: video.bitrate ?? ASSUMED_BITRATE,
      ...hdrQuestion(video),
    },
  };
}

function sized(longestSide: number): Partial<VideoFacts> {
  return {
    width: longestSide,
    height: Math.round(longestSide * 9 / 16),
  };
}

const DOLBY_VERSIONS = ['5', '7', '8.1', '8.4', '10'] as const;

function dolby(version: string): Partial<VideoFacts> {
  return {
    range: 'dolbyvision',
    hdrVersion: version,
    bitDepth: 10,
  };
}

function hdrValue({ range, hdrVersion }: VideoFacts): SingleValue[] {
  if (!range || range === 'sdr')
    return [];

  if (hdrVersion) {
    return [{
      property: 'hdr_version',
      reason: 'video_hdr_format_unsupported',
      source: hdrVersion,
      facts: dolby(hdrVersion),
      limits: DOLBY_VERSIONS.map((version) => [version, dolby(version)] as const),
      namesAll: true,
    }];
  }

  return [{
    property: 'range',
    reason: 'video_hdr_format_unsupported',
    source: range,
    facts: {
      range,
      bitDepth: 10,
    },
    limits: [['sdr', {}]],
  }];
}

function depthValue({ bitDepth }: VideoFacts): SingleValue[] {
  return bitDepth && bitDepth > SMALL_PICTURE.bitDepth
    ? [{
        property: 'bit_depth',
        reason: 'video_bit_depth_unsupported',
        source: bitDepth,
        facts: { bitDepth },
        limits: [12, 10, 8].map((depth) => [depth, { bitDepth: depth }] as const),
      }]
    : [];
}

function chromaValue({ chroma }: VideoFacts): SingleValue[] {
  return chroma && chroma !== SMALL_PICTURE.chroma
    ? [{
        property: 'chroma',
        reason: 'video_chroma_unsupported',
        source: chroma,
        facts: { chroma },
        limits: (['444', '422', '420'] as const).map((value) => [value, { chroma: value }]),
      }]
    : [];
}

function sizeValue({ width, height, unknown }: VideoFacts): SingleValue[] {
  if (unknown?.includes('size'))
    return [];

  return [{
    property: 'size',
    reason: 'video_size_unsupported',
    source: Math.max(width, height),
    facts: {
      width,
      height,
    },
    limits: [7680, 3840, 2560, 1920, 1280, 854, 640].map((side) => [side, sized(side)] as const),
  }];
}

function speedValues({ frameRate, bitrate }: VideoFacts): SingleValue[] {
  return [
    ...(frameRate
      ? [{
        property: 'frame_rate',
        reason: 'video_frame_rate_unsupported',
        source: frameRate,
        facts: { frameRate },
        limits: [120, 60, 50, 30, 24].map((rate) => [rate, { frameRate: rate }] as const),
      } as const satisfies SingleValue]
      : []),
    ...(bitrate
      ? [{
        property: 'bitrate',
        reason: 'video_bitrate_unsupported',
        source: Math.round(bitrate / 1000),
        facts: { bitrate },
        limits: [80, 40, 20, 10, 4].map((megabits) =>
          [megabits * 1000, { bitrate: megabits * 1_000_000 }] as const),
      } as const satisfies SingleValue]
      : []),
  ];
}

/** The verdict on the picture, with the exact value, or the combination, that is refused. */
export class VideoJudge {
  constructor(private readonly _asker: VideoAsker) {}

  async judge(video: VideoFacts): Promise<VideoAnswer> {
    const codec = video.codecTag ?? videoCodecString(video);

    if (!codec) {
      return this._withoutQuestion(video.unknown?.includes('codec')
        ? 'source_value_missing'
        : 'system_no_answer');
    }

    if (this._asker.host.isUnreliable(codec))
      return this._withoutQuestion('system_unreliable');

    const question = questionFor(video, codec, this._asker.type);
    const reply = await this._asker.questions.ask(this._asker.host, question);
    const baseLayer = dolbyBaseLayer(video);

    if (reply.playback === 'no' && baseLayer) {
      const answer = await this.judge(baseLayer);

      if (answer.verdict.answer !== 'no')
        return answer;
    }

    const proof = {
      kind: 'asked',
      question: JSON.stringify(question),
      reply: reply.playback,
    } as const satisfies Proof;

    if (reply.playback === 'no')
      return { verdict: await this._refusal(video, proof) };

    if (reply.playback === 'unknown')
      return this._withoutQuestion('system_no_answer');

    const accepted = {
      ...this._accepted(reply, proof),
      ...(video.range === 'dolbyvision'
        ? { playsDolbyVision: true }
        : {}),
    } as const satisfies VideoAnswer;

    // A missing chip is missing at every value, so the playlist does not have to name them all.
    return video.unknown?.length && accepted.verdict.reason !== 'no_decoder_chip'
      ? {
          ...accepted,
          ...this._withoutQuestion('source_value_missing'),
        }
      : accepted;
  }

  private _withoutQuestion(
    reason: 'system_no_answer' | 'system_unreliable' | 'source_value_missing',
  ): VideoAnswer {
    return {
      verdict: {
        answer: 'not_known',
        reason,
        proof: { kind: 'not_known' },
      },
    };
  }

  private _accepted({ playback, ...chip }: HostReply, proof: Proof): VideoAnswer {
    if (playback !== 'smooth') {
      return {
        verdict: {
          answer: 'plays',
          reason: 'system_says_rough',
          proof,
        },
        ...chip,
      };
    }

    const isPromiseBroken = this._asker.needsChip && chip.powerEfficient === false;

    return {
      verdict: isPromiseBroken
        ? {
            answer: 'plays',
            reason: 'no_decoder_chip',
            proof,
          }
        : {
            answer: 'plays_well',
            reason: 'system_says_smooth',
            proof,
          },
      ...chip,
    };
  }

  private async _plays(codec: string, facts: Partial<VideoFacts>): Promise<boolean> {
    const video: VideoFacts = {
      ...SMALL_PICTURE,
      ...facts,
      codec,
    };
    const text = videoCodecString(video);

    if (!text)
      return false;

    const question = questionFor(video, text, this._asker.type);
    const { playback } = await this._asker.questions.ask(this._asker.host, question);

    return playback !== 'no';
  }

  private async _refusal(video: VideoFacts, proof: Proof): Promise<Verdict> {
    if (!await this._plays(video.codec, {})) {
      return {
        answer: 'no',
        scope: 'codec',
        reason: 'video_codec_missing',
        proof,
      };
    }

    // The value a person understands goes first; the profile only when no value explains it.
    const values = [
      ...depthValue(video),
      ...chromaValue(video),
      ...hdrValue(video),
      ...sizeValue(video),
      ...speedValues(video),
    ];

    for (const value of values) {
      if (!await this._plays(video.codec, value.facts))
        return this._pastLimit(video.codec, value, proof);
    }

    return this._together(video, proof);
  }

  private async _pastLimit(codec: string, value: SingleValue, proof: Proof): Promise<Verdict> {
    const accepted: Value[] = [];

    for (const [limit, facts] of value.limits) {
      const isEnough = accepted.length > 0 && !value.namesAll;

      if (!isEnough && await this._plays(codec, facts)) {
        accepted.push(limit);
      }
    }

    return {
      answer: 'no',
      scope: 'property',
      reason: value.reason,
      property: value.property,
      source: value.source,
      device: value.namesAll
        ? accepted.join(', ') || 'none'
        : accepted[0] ?? null,
      proof,
    };
  }

  /** Every value plays by itself: the text of the codec, a missing fact, or all together. */
  private async _together(video: VideoFacts, proof: Proof): Promise<Verdict> {
    const generic = videoCodecString(video);
    const isAnotherText = video.codecTag && generic && video.codecTag !== generic;

    if (isAnotherText) {
      const { playback } = await this._asker.questions.ask(
        this._asker.host,
        questionFor(video, generic, this._asker.type),
      );

      if (playback === 'smooth' || playback === 'plays') {
        return {
          answer: 'no',
          scope: 'property',
          reason: 'video_profile_unsupported',
          property: 'profile',
          source: video.codecTag ?? null,
          device: generic,
          proof,
        };
      }
    }

    if (video.unknown?.length)
      return this._withoutQuestion('source_value_missing').verdict;

    return {
      answer: 'no',
      scope: 'combination',
      reason: 'video_combination_unsupported',
      values: videoValues(video),
      proof,
    };
  }
}

/** The values a refused combination names. */
export function videoValues(video: VideoFacts): Record<string, Value> {
  return {
    codec: video.codec,
    width: video.width,
    height: video.height,
    ...(video.frameRate
      ? { frame_rate: video.frameRate }
      : {}),
    ...(video.bitDepth
      ? { bit_depth: video.bitDepth }
      : {}),
    ...(video.range
      ? { range: video.range }
      : {}),
  };
}
