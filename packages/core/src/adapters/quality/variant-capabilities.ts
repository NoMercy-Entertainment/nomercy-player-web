// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { QualityLevel } from '../../types/tracks';
import type { MediaSupportProbe, ScreenAnswer } from './playback-host';
import type { JudgedVerdicts, SourceJudgeOptions } from './source-judge';
import type { SourceVersion, VideoFacts } from './source-offer';
import { mayHaveMoreColor, soundCodecOf, videoFactsOf } from './codec-strings';
import { browserMediaSupportProbe } from './playback-host';
import { SourceJudge } from './source-judge';

/** A question needs a size; a playlist that leaves it out is asked about with this one. */
const ASSUMED_WIDTH = 1920;
const ASSUMED_HEIGHT = 1080;

/** One entry of a playlist, with everything the device needs to answer for it. */
export interface VideoVariant extends QualityLevel {
  videoCodec?: string;
  /** Every sound codec the variant can play with. */
  soundCodecs: readonly string[];
  soundChannels?: number;
  frameRate?: number;
  transferFunction: TransferFunction;
}

export interface VariantCapabilitiesOptions extends Omit<SourceJudgeOptions, 'host'> {
  /** Defaults to the real browser, looked up again for every variant. */
  probe?: MediaSupportProbe;
}

/** The screen behind hls.js, which turns HDR into normal color on a screen without it. */
export function mediaSourceScreen(isHdr: boolean): ScreenAnswer {
  return {
    ranges: isHdr
      ? 'hdr'
      : [],
    mapsRange: true,
  };
}

const RANGES = {
  srgb: 'sdr',
  pq: 'hdr10',
  hlg: 'hlg',
} as const satisfies Record<TransferFunction, VideoFacts['range']>;

function rangeOf(variant: VideoVariant): Pick<VideoFacts, 'range' | 'hdrVersion'> {
  const { videoCodec = '', transferFunction } = variant;
  const dolbyProfile = Number(/^(?:dvh[1e]|dav1)\.(\d+)/i.exec(videoCodec)?.[1]);

  if (!dolbyProfile)
    return { range: RANGES[transferFunction] };

  const baseVersion = transferFunction === 'hlg'
    ? '8.4'
    : '8.1';

  return {
    range: 'dolbyvision',
    hdrVersion: dolbyProfile === 8
      ? baseVersion
      : String(dolbyProfile),
  };
}

function pictureOf(variant: VideoVariant): VideoFacts {
  const {
    videoCodec,
    width,
    height,
    frameRate,
    bitrate,
  } = variant;
  const unknown = [
    ...(videoCodec
      ? []
      : ['codec']),
    ...(width && height
      ? []
      : ['size']),
    ...(frameRate
      ? []
      : ['frame_rate']),
    ...(mayHaveMoreColor(videoCodec ?? '')
      ? ['chroma']
      : []),
  ];

  return {
    ...videoFactsOf(videoCodec ?? ''),
    ...rangeOf(variant),
    ...(videoCodec
      ? { codecTag: videoCodec }
      : {}),
    width: width || ASSUMED_WIDTH,
    height: height || ASSUMED_HEIGHT,
    ...(frameRate
      ? { frameRate }
      : {}),
    ...(bitrate
      ? { bitrate }
      : {}),
    ...(unknown.length > 0
      ? { unknown }
      : {}),
  };
}

/** The variant as a source of the handshake. Its id is the index of its quality level. */
export function variantSource(variant: VideoVariant): SourceVersion {
  const {
    index,
    bitrate,
    soundCodecs,
    soundChannels,
  } = variant;

  return {
    id: String(index),
    url: '',
    container: 'hls_fmp4',
    ...(bitrate
      ? { bitrate }
      : {}),
    video: pictureOf(variant),
    sound: soundCodecs.map((codecTag) => ({
      codec: soundCodecOf(codecTag),
      codecTag,
      ...(soundChannels
        ? { channels: soundChannels }
        : {}),
    })),
  };
}

/** Gives the verdicts on each exact variant of a playlist that hls.js opened. */
export class VariantCapabilities {
  private readonly _judge: SourceJudge;

  constructor({ probe, ...options }: VariantCapabilitiesOptions = {}) {
    this._judge = new SourceJudge({
      ...options,
      host: () => ({
        ...(probe ?? browserMediaSupportProbe()),
        opens: () => true,
        // The ranking looks at the screen again, because that can change after this answer.
        screen: () => mediaSourceScreen(false),
        output: () => ({}),
      }),
    });
  }

  ask(variant: VideoVariant): Promise<JudgedVerdicts> {
    return this._judge.judge(variantSource(variant));
  }
}
