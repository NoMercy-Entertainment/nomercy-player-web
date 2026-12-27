// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { QualityLevel } from '../../types/tracks';

/** Asked with when the playlist leaves the value out. */
const ASSUMED_WIDTH = 1920;
const ASSUMED_HEIGHT = 1080;
const ASSUMED_FRAME_RATE = 30;
const ASSUMED_BITRATE = 4_000_000;

const DEFAULT_ANSWER_TIMEOUT_MS = 1000;
const HEVC_CODEC = /^(?:hvc1|hev1)/i;

/**
 * What this device does with a variant: plays it smoothly, plays it without that
 * promise, does not play it, or nobody can tell.
 */
export type PlaybackAnswer = 'smooth' | 'plays' | 'no' | 'unknown';

export interface VariantAnswer {
  picture: PlaybackAnswer;
  /** `'no'` means the picture plays in silence. */
  sound: PlaybackAnswer;
}

/** One entry of a playlist, with everything the device needs to answer for it. */
export interface VideoVariant extends QualityLevel {
  videoCodec?: string;
  /** Every sound codec the variant can play with. */
  soundCodecs: readonly string[];
  soundChannels?: number;
  frameRate?: number;
  transferFunction: TransferFunction;
}

/** What the browser can be asked. Injected so the answers are testable. */
export interface MediaSupportProbe {
  /** Absent when the browser has no MediaCapabilities. */
  decodingInfo?: (
    question: MediaDecodingConfiguration,
  ) => Promise<Pick<MediaCapabilitiesInfo, 'supported' | 'smooth'>>;
  /** `undefined` when the browser has no MediaSource to ask. */
  isTypeSupported: (contentType: string) => boolean | undefined;
  /** `true` for a codec this browser is known to answer wrongly. */
  isUnreliable: (codec: string) => boolean;
}

export interface VariantCapabilitiesOptions {
  /** Defaults to the real browser, looked up again for every question. */
  probe?: MediaSupportProbe;
  /** What playback on this device showed. It beats the browser's answer. */
  measured?: (variant: VideoVariant) => Partial<VariantAnswer> | undefined;
  /** How long one question may take before its answer is `'unknown'`. Default 1000. */
  timeoutMs?: number;
}

/** A probe backed by the real browser. */
export function browserMediaSupportProbe(): MediaSupportProbe {
  const hasNavigator = typeof navigator !== 'undefined';
  const canAsk = hasNavigator && typeof navigator.mediaCapabilities?.decodingInfo === 'function';

  return {
    ...(canAsk
      ? { decodingInfo: (question) => navigator.mediaCapabilities.decodingInfo(question) }
      : {}),
    isTypeSupported: (contentType) =>
      typeof MediaSource === 'undefined'
        ? undefined
        : MediaSource.isTypeSupported?.(contentType),
    // Firefox on Windows says yes to HEVC without a decoder: video-dev/hls.js#7046.
    isUnreliable: (codec) => hasNavigator &&
      HEVC_CODEC.test(codec) &&
      /\(Windows.+Firefox\//i.test(navigator.userAgent),
  };
}

function pictureQuestion(variant: VideoVariant, codec: string): MediaDecodingConfiguration {
  return {
    type: 'media-source',
    video: {
      contentType: `video/mp4; codecs="${codec}"`,
      width: variant.width || ASSUMED_WIDTH,
      height: variant.height || ASSUMED_HEIGHT,
      framerate: variant.frameRate || ASSUMED_FRAME_RATE,
      bitrate: variant.bitrate || ASSUMED_BITRATE,
      ...(variant.transferFunction === 'srgb'
        ? {}
        : {
            transferFunction: variant.transferFunction,
            colorGamut: 'rec2020',
          }),
    },
  };
}

function soundQuestion(codec: string, channels: number | undefined): MediaDecodingConfiguration {
  return {
    type: 'media-source',
    audio: {
      contentType: `audio/mp4; codecs="${codec}"`,
      ...(channels
        ? { channels: String(channels) }
        : {}),
    },
  };
}

const BEST_ANSWER_FIRST = ['smooth', 'plays', 'unknown', 'no'] as const satisfies PlaybackAnswer[];

function bestOf(answers: ReadonlyArray<PlaybackAnswer>): PlaybackAnswer {
  return BEST_ANSWER_FIRST.find((answer) => answers.includes(answer)) ?? 'unknown';
}

/** Settles as `'unknown'` when `answer` takes longer than `timeoutMs`. */
async function within(answer: Promise<PlaybackAnswer>, timeoutMs: number): Promise<PlaybackAnswer> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<PlaybackAnswer>((resolve) => {
    timer = setTimeout(resolve, timeoutMs, 'unknown');
  });

  try {
    return await Promise.race([answer, late]);
  } finally {
    clearTimeout(timer);
  }
}

/** This call knows the codec and not the size, so a yes is no promise for the variant. */
function answerFromType(
  probe: MediaSupportProbe,
  question: MediaDecodingConfiguration,
): PlaybackAnswer {
  const contentType = question.video?.contentType ?? question.audio?.contentType ?? '';

  return probe.isTypeSupported(contentType) === false
    ? 'no'
    : 'unknown';
}

async function askBrowser(
  probe: MediaSupportProbe,
  question: MediaDecodingConfiguration,
): Promise<PlaybackAnswer> {
  if (!probe.decodingInfo)
    return answerFromType(probe, question);

  try {
    const info = await probe.decodingInfo(question);

    if (!info.supported)
      return 'no';

    return info.smooth
      ? 'smooth'
      : 'plays';
  } catch {
    // A browser rejects a question it does not understand; that says nothing about the variant.
    return answerFromType(probe, question);
  }
}

/** Answers per exact variant if this device plays it. Each full question reaches the browser once. */
export class VariantCapabilities {
  private readonly _answers = new Map<string, Promise<PlaybackAnswer>>();

  constructor(private readonly _options: VariantCapabilitiesOptions = {}) {}

  async ask(variant: VideoVariant): Promise<VariantAnswer> {
    const { videoCodec, soundCodecs, soundChannels } = variant;
    const picture = videoCodec
      ? this._answer(videoCodec, pictureQuestion(variant, videoCodec))
      : Promise.resolve<PlaybackAnswer>('unknown');
    const sounds = soundCodecs.map((codec) =>
      this._answer(codec, soundQuestion(codec, soundChannels)));
    const [pictureAnswer, ...soundAnswers] = await Promise.all([picture, ...sounds]);

    return {
      picture: pictureAnswer,
      sound: bestOf(soundAnswers),
      ...this._options.measured?.(variant),
    };
  }

  private async _answer(
    codec: string,
    question: MediaDecodingConfiguration,
  ): Promise<PlaybackAnswer> {
    const probe = this._options.probe ?? browserMediaSupportProbe();

    if (probe.isUnreliable(codec))
      return 'unknown';

    const key = JSON.stringify(question);
    const answer = this._answers.get(key) ?? askBrowser(probe, question);

    this._answers.set(key, answer);

    return within(answer, this._options.timeoutMs ?? DEFAULT_ANSWER_TIMEOUT_MS);
  }
}
