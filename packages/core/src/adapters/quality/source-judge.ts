// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlaybackHost, ScreenAnswer } from './playback-host';
import type {
  Container,
  RequestableSource,
  SoundFacts,
  SourceVersion,
  VideoFacts,
  VideoRange,
} from './source-offer';
import type {
  CombinationReason,
  ComparedValue,
  Part,
  Proof,
  RestrictionReason,
  Verdict,
  Verdicts,
} from './verdicts';
import type { VideoAnswer } from './video-verdict';
import { preferredDecoding } from '../../core/mixins/device';
import {
  soundCodecString,
  soundContentType,
  soundVersions,
  videoCodecString,
} from './codec-strings';
import { browserPlaybackHost, HostQuestions } from './playback-host';
import { CONTAINERS } from './source-offer';
import { isLoadReason } from './verdicts';
import { VideoJudge, videoValues } from './video-verdict';

const NOT_KNOWN = { kind: 'not_known' } as const satisfies Proof;

/** What playback of this source showed on this device. It beats the host's answer. */
export type MeasuredResult = (
  { reason: 'measured_smooth' | 'measured_dropped_frames'; atSeconds: number } |
  { reason: Extract<CombinationReason, `measured_${string}`>; atSeconds: number }
) & {
  /** Wrong from the first second of the source; only that is kept for later sessions. */
  isFromStart?: boolean;
  /** For `measured_smooth`: what came out; the picture without it. */
  parts?: ReadonlyArray<MeasuredPart>;
};

export interface SoundFailure {
  /** A decode error here is of the decoder of the sound. */
  reason: 'measured_no_sound' | 'measured_decode_error';
  atSeconds: number;
}

/** What playback showed, apart for the picture and for the sound. */
export interface MeasuredResults {
  picture?: MeasuredResult;
  sound?: SoundFailure;
}

export type MeasuredPart = keyof MeasuredResults;

/**
 * Something that takes ability away right now. For heat, power saving and low memory,
 * `device` is the longest side in pixels that is still light enough, or `null` for the
 * size limit of the judge.
 */
export interface Restriction extends ComparedValue {
  part?: Part;
  videoCodec?: string;
  soundCodec?: string;
  untouched?: { minChannels?: number; versions?: readonly string[] };
  reason: Exclude<RestrictionReason, 'line_too_slow'>;
  /** The video codec it holds for; every codec without it. */
  codec?: string;
}

export interface SourceJudgeOptions {
  /** Defaults to the real browser, looked up again for every source. */
  host?: () => PlaybackHost;
  /** Defaults to `device().preferred`: a phone or TV needs a decoder chip. */
  needsChip?: boolean;
  timeoutMs?: number;
  measured?: (
    source: SourceVersion | RequestableSource,
    track?: SoundFacts,
  ) => MeasuredResults | undefined;
  restrictions?: () => ReadonlyArray<Restriction>;
  /** Longest side in pixels that is light enough for a warm device; `DEFAULT_LOAD_SIZE_LIMIT`. */
  loadSizeLimit?: number;
}

export const DEFAULT_LOAD_SIZE_LIMIT = 1920;

/** What the viewer and the connection ask for at this moment. */
export interface JudgeContext {
  /** Bits per second; left out while it is not measured. */
  bandwidth?: number;
  /** The language the viewer wants to hear. */
  soundLanguage?: string;
  bitPerfect?: boolean;
  /** The same playlist also holds a version in a range that every screen shows. */
  hasPlainSibling?: boolean;
}

export interface JudgedVerdicts {
  verdicts: Verdicts;
  /** `false` when no decoder chip takes the picture. */
  powerEfficient?: boolean;
  /** Only when the host took the codec text of Dolby Vision itself, not its base layer. */
  playsDolbyVision?: true;
  /** The sound the viewer hears. */
  track?: SoundFacts;
}

/** What the verdict of the screen needs beside the picture. */
export interface ScreenContext extends Pick<JudgeContext, 'hasPlainSibling'>,
  Pick<JudgedVerdicts, 'playsDolbyVision'> {}

interface JudgedSound {
  track: SoundFacts;
  decoder: Verdict;
  output: Verdict;
}

/** The host and the way a source reaches its decoders. */
interface HostRoute {
  host: PlaybackHost;
  type: MediaDecodingType;
}

const MEDIA_SOURCE_CONTAINERS: ReadonlyArray<Container> = ['hls_ts', 'hls_fmp4', 'dash'];

/** A browser refuses MKV, OGG or FLAC in MediaSource and plays the same file by its url. */
function decodingType(container: Container): MediaDecodingType {
  return MEDIA_SOURCE_CONTAINERS.includes(container)
    ? 'media-source'
    : 'file';
}

function restricted(restriction: Restriction): Verdict {
  const {
    reason,
    property,
    source,
    device,
  } = restriction;

  return {
    answer: 'no',
    scope: 'property',
    lasts: 'now',
    reason,
    property,
    source,
    device,
    proof: NOT_KNOWN,
  };
}

/** `restriction` with the values of this picture; `undefined` when it does not hold for it. */
function forPicture(
  restriction: Restriction,
  video: VideoFacts,
  loadSizeLimit: number,
): Restriction | undefined {
  const { codec = restriction.videoCodec, property, reason } = restriction;

  if (restriction.part && restriction.part !== 'video_decoder')
    return undefined;

  if (restriction.soundCodec)
    return undefined;

  const device = restriction.device ?? loadSizeLimit;

  if (property === 'surround_setting' || (codec && codec !== video.codec))
    return undefined;

  if (!isLoadReason(reason))
    return restriction;

  const longestSide = Math.max(video.width, video.height);

  return longestSide > Number(device)
    ? {
        ...restriction,
        source: longestSide,
        device,
      }
    : undefined;
}

/** A host that only says "HDR" proves the plain ranges, and Dolby Vision when it plays that. */
function isShown(
  range: VideoRange,
  ranges: ScreenAnswer['ranges'],
  playsDolbyVision = false,
): boolean {
  if (ranges !== 'hdr')
    return range === 'sdr' || ranges.includes(range);

  return range === 'dolbyvision'
    ? playsDolbyVision
    : range !== 'hdr10plus';
}

/** The plain HDR picture inside HDR with extra data, for a screen that skips that data. */
function baseRange({ range, hdrVersion }: VideoFacts): VideoRange | undefined {
  if (range === 'hdr10plus' || hdrVersion === '8.1')
    return 'hdr10';

  return hdrVersion === '8.4'
    ? 'hlg'
    : undefined;
}

const NO_ANSWER = {
  answer: 'not_known',
  reason: 'system_no_answer',
  proof: NOT_KNOWN,
} as const satisfies Verdict;

function fileCodecs(video?: VideoFacts, sound?: SoundFacts): string | undefined {
  const picture = video && (video.codecTag ?? videoCodecString(video));
  const audio = sound && (sound.codecTag ?? soundCodecString(sound));

  if ((video && !picture) || (sound && !audio))
    return undefined;

  return picture && audio
    ? `${picture}, ${audio}`
    : picture ?? audio;
}

function containerProbe(
  host: PlaybackHost,
  { container, video }: SourceVersion | RequestableSource,
  sound?: SoundFacts,
) {
  const codecs = decodingType(container) === 'file'
    ? fileCodecs(video, sound)
    : undefined;
  const opensPair = codecs || video
    ? host.opens(container, video?.codec, codecs)
    : undefined;
  const opens = Boolean(codecs && opensPair) || host.opens(container);
  const proof = {
    kind: 'asked',
    question: codecs
      ? `${container}: ${codecs}`
      : container,
    reply: String(opens && (opensPair ?? opens)),
  } as const satisfies Proof;

  return {
    opens,
    opensPair,
    proof,
  };
}

function containerVerdict(
  host: PlaybackHost,
  source: SourceVersion | RequestableSource,
  sound?: SoundFacts,
): Verdict {
  const { container, video } = source;

  if (container === 'other')
    return NO_ANSWER;

  const { opens, opensPair, proof } = containerProbe(host, source, sound);

  if (!opens) {
    return {
      answer: 'no',
      scope: 'property',
      reason: 'container_unsupported',
      property: 'container',
      source: container,
      device: CONTAINERS.filter((name) => host.opens(name)).join(', '),
      proof,
    };
  }

  if (video && opensPair === undefined)
    return NO_ANSWER;

  const codec = video?.codec ?? sound?.codec;

  if (opensPair === false && codec) {
    return {
      answer: 'no',
      scope: 'combination',
      reason: 'container_codec_pair_unsupported',
      values: {
        container,
        codec,
      },
      proof,
    };
  }

  return {
    answer: 'plays_well',
    reason: 'system_says_yes',
    proof,
  };
}

export function screenVerdict(
  screen: ScreenAnswer,
  video: VideoFacts,
  { hasPlainSibling, playsDolbyVision }: ScreenContext = {},
): Verdict {
  const {
    ranges,
    mapsRange,
    mapsBesidePlain,
    showsNothingOf = [],
  } = screen;
  const { range } = video;
  const base = baseRange(video);
  const shown = ranges === 'hdr'
    ? 'hdr'
    : ranges.join(', ') || 'sdr';
  const proof = {
    kind: 'asked',
    question: 'dynamic-range',
    reply: shown,
  } as const satisfies Proof;

  if (!range) {
    return {
      answer: 'not_known',
      reason: 'source_value_missing',
      proof: NOT_KNOWN,
    };
  }

  if (isShown(range, ranges, playsDolbyVision)) {
    return {
      answer: 'plays_well',
      reason: 'screen_shows_range',
      proof,
    };
  }

  if (base && isShown(base, ranges)) {
    return {
      answer: 'plays',
      reason: 'screen_shows_base_range',
      proof,
    };
  }

  const isMapped = mapsRange || (mapsBesidePlain && hasPlainSibling);

  if (ranges !== 'hdr' && isMapped) {
    return {
      answer: 'plays',
      reason: 'screen_range_mapped',
      proof,
    };
  }

  if (ranges === 'hdr' || !showsNothingOf.includes(range)) {
    return {
      answer: 'not_known',
      reason: 'system_no_answer',
      proof: NOT_KNOWN,
    };
  }

  return {
    answer: 'no',
    scope: 'property',
    reason: ranges.length === 0
      ? 'screen_no_hdr'
      : 'screen_hdr_format_unsupported',
    property: 'range',
    source: range,
    device: shown,
    proof,
  };
}

export function lineVerdict(bitrate: number, bandwidth: number | undefined): Verdict {
  if (bandwidth === undefined) {
    return {
      answer: 'not_known',
      reason: 'line_not_measured',
      proof: NOT_KNOWN,
    };
  }

  const proof = {
    kind: 'asked',
    question: 'bandwidth',
    reply: String(bandwidth),
  } as const satisfies Proof;

  return bitrate <= bandwidth
    ? {
        answer: 'plays_well',
        reason: 'line_fits',
        proof,
      }
    : {
        answer: 'no',
        scope: 'property',
        lasts: 'now',
        reason: 'line_too_slow',
        property: 'bitrate',
        source: Math.round(bitrate / 1000),
        device: Math.round(bandwidth / 1000),
        proof,
      };
}

function limitsSound(limit: Restriction, sound: SoundFacts): boolean {
  if (limit.part && limit.part !== 'sound_output')
    return false;

  if (limit.soundCodec && limit.soundCodec !== sound.codec)
    return false;

  if (limit.property !== 'surround_setting' || sound.channels === undefined)
    return false;

  const { minChannels, versions } = limit.untouched ?? {};

  if (sound.version && versions?.includes(sound.version))
    return true;

  return minChannels === undefined
    ? sound.channels > Number(limit.device)
    : sound.channels >= minChannels;
}

function outputVerdict(
  host: PlaybackHost,
  sound: SoundFacts,
  decoder: Verdict,
  surroundOff: Restriction | undefined,
  isBitPerfect: boolean,
): Verdict {
  const {
    passthrough = [],
    bitPerfectRates = [],
    mixRate,
    mixChannels,
    maxChannels,
  } = host.output();
  const { codec, channels = 0, sampleRate = sound.sampleRateHz } = sound;
  const heardChannels = Math.min(mixChannels || Infinity, maxChannels || Infinity);
  const proof = {
    kind: 'asked',
    question: 'sound output',
    reply: JSON.stringify(host.output()),
  } as const satisfies Proof;
  const plays = (reason: 'output_resampled' | 'output_downmixed'): Verdict => ({
    answer: 'plays',
    reason,
    proof,
  });
  const playsWell = (
    reason: 'output_plays' | 'output_passthrough' | 'output_bit_perfect',
  ): Verdict => ({
    answer: 'plays_well',
    reason,
    proof,
  });

  if (decoder.answer === 'no') {
    if (surroundOff)
      return restricted(surroundOff);

    return passthrough.includes(codec)
      ? playsWell('output_passthrough')
      : {
          answer: 'no',
          scope: 'property',
          reason: 'output_passthrough_unsupported',
          property: 'passthrough',
          source: codec,
          device: passthrough.join(', ') || 'none',
          proof,
        };
  }

  if (isBitPerfect && sampleRate && bitPerfectRates.includes(sampleRate))
    return playsWell('output_bit_perfect');

  if (channels > heardChannels)
    return plays('output_downmixed');

  return mixRate && sampleRate && sampleRate !== mixRate
    ? plays('output_resampled')
    : playsWell('output_plays');
}

export function measuredVerdict(measured: MeasuredResult, video: VideoFacts): Verdict {
  const proof = {
    kind: 'measured',
    atSeconds: measured.atSeconds,
  } as const satisfies Proof;

  switch (measured.reason) {
    case 'measured_smooth':
      return {
        answer: 'plays_well',
        reason: measured.reason,
        proof,
      };
    case 'measured_dropped_frames':
      return {
        answer: 'plays',
        reason: measured.reason,
        proof,
      };
    default:
      return {
        answer: 'no',
        scope: 'combination',
        reason: measured.reason,
        values: videoValues(video),
        proof,
      };
  }
}

export function measuredSoundVerdict(
  { reason, atSeconds }: SoundFailure,
  sound: SoundFacts | undefined,
): Verdict {
  return {
    answer: 'no',
    scope: 'combination',
    reason,
    values: {
      codec: sound?.codec ?? null,
      ...(sound?.version
        ? { version: sound.version }
        : {}),
      ...(sound?.channels
        ? { channels: sound.channels }
        : {}),
    },
    proof: {
      kind: 'measured',
      atSeconds,
    },
  };
}

function withMeasured(judged: JudgedSound, measured: SoundFailure | undefined): JudgedSound {
  if (!measured)
    return judged;

  const verdict = measuredSoundVerdict(measured, judged.track);

  return measured.reason === 'measured_no_sound'
    ? {
        ...judged,
        output: verdict,
      }
    : {
        ...judged,
        decoder: verdict,
      };
}

/** Gives one verdict per part of a source, from what the host answers and playback showed. */
export class SourceJudge {
  private readonly _questions: HostQuestions;

  constructor(private readonly _options: SourceJudgeOptions = {}) {
    this._questions = new HostQuestions(_options.timeoutMs);
  }

  /** The device changed: the next judgement asks it again. */
  forget(): void {
    this._questions.forget();
  }

  async judge(
    source: SourceVersion | RequestableSource,
    context: JudgeContext = {},
  ): Promise<JudgedVerdicts> {
    const host = this._options.host?.() ?? browserPlaybackHost();
    const route = {
      host,
      type: decodingType(source.container),
    } as const satisfies HostRoute;
    const [picture, heard] = await Promise.all([
      source.video &&
      this._picture(route, source.video, this._options.measured?.(source)?.picture),
      this._sound(route, source.sound, context),
    ]);
    const sound = heard &&
      withMeasured(heard, this._options.measured?.(source, heard.track)?.sound);

    return {
      ...(sound
        ? { track: sound.track }
        : {}),
      ...(picture?.powerEfficient === undefined
        ? {}
        : { powerEfficient: picture.powerEfficient }),
      ...(picture?.playsDolbyVision
        ? { playsDolbyVision: true }
        : {}),
      verdicts: {
        container: containerVerdict(host, source, sound?.track),
        ...(source.video && picture
          ? {
              video_decoder: picture.verdict,
              screen: screenVerdict(host.screen(), source.video, {
                ...context,
                ...picture,
              }),
            }
          : {}),
        ...(sound
          ? {
              sound_decoder: sound.decoder,
              sound_output: sound.output,
            }
          : {}),
        ...(source.bitrate
          ? { line: lineVerdict(source.bitrate, context.bandwidth) }
          : {}),
      },
    };
  }

  private async _picture(
    route: HostRoute,
    video: VideoFacts,
    measured: MeasuredResult | undefined,
  ): Promise<VideoAnswer> {
    if (measured)
      return { verdict: measuredVerdict(measured, video) };

    const answer = await new VideoJudge({
      ...route,
      questions: this._questions,
      needsChip: this._options.needsChip ?? preferredDecoding() === 'powerEfficient',
    }).judge(video);
    const { loadSizeLimit = DEFAULT_LOAD_SIZE_LIMIT } = this._options;
    const restriction = this._options.restrictions?.()
      .map((entry) => forPicture(entry, video, loadSizeLimit))
      .find((entry) => entry !== undefined);

    return restriction && answer.verdict.answer !== 'no'
      ? { verdict: restricted(restriction) }
      : answer;
  }

  /** The track the viewer hears: the wanted language, else the first one that can be heard. */
  private async _sound(
    route: HostRoute,
    tracks: ReadonlyArray<SoundFacts>,
    { soundLanguage, bitPerfect = false }: JudgeContext,
  ): Promise<JudgedSound | undefined> {
    const wanted = tracks.filter(({ language }) => soundLanguage && language === soundLanguage);
    const candidates = wanted.length > 0
      ? wanted
      : tracks;
    const restrictions = this._options.restrictions?.();
    const judged = await Promise.all(candidates.map(async (sound): Promise<JudgedSound> => {
      const decoder = await this._soundDecoder(route, sound);
      const surroundOff = restrictions?.find((limit) => limitsSound(limit, sound));

      return {
        track: sound,
        decoder,
        output: outputVerdict(route.host, sound, decoder, surroundOff, bitPerfect),
      };
    }));

    return judged.find(({ output }) => output.answer !== 'no') ?? judged[0];
  }

  private async _hears(
    { host, type }: HostRoute,
    sound: Pick<SoundFacts, 'codec' | 'codecTag' | 'version' | 'channels'>,
  ): Promise<Verdict> {
    const codec = sound.codecTag ?? soundCodecString(sound);

    if (!codec) {
      return {
        answer: 'not_known',
        reason: 'system_no_answer',
        proof: NOT_KNOWN,
      };
    }

    const question = {
      type,
      audio: {
        contentType: soundContentType(sound.codec, codec),
        ...(sound.channels
          ? { channels: String(sound.channels) }
          : {}),
      },
    } as const satisfies MediaDecodingConfiguration;
    const { playback } = await this._questions.ask(host, question);
    const proof = {
      kind: 'asked',
      question: JSON.stringify(question),
      reply: playback,
    } as const satisfies Proof;

    switch (playback) {
      case 'smooth':
        return {
          answer: 'plays_well',
          reason: 'system_says_smooth',
          proof,
        };
      case 'plays':
        return {
          answer: 'plays',
          reason: 'system_says_rough',
          proof,
        };
      case 'unknown':
        return {
          answer: 'not_known',
          reason: 'system_no_answer',
          proof: NOT_KNOWN,
        };
      default:
        return {
          answer: 'no',
          scope: 'codec',
          reason: 'sound_codec_missing',
          proof,
        };
    }
  }

  private async _soundDecoder(route: HostRoute, sound: SoundFacts): Promise<Verdict> {
    const { codec, version, channels } = sound;
    const full = await this._hears(route, sound);

    if (full.answer !== 'no') {
      return sound.unknown?.includes('channels')
        ? {
            answer: 'not_known',
            reason: 'source_value_missing',
            proof: NOT_KNOWN,
          }
        : full;
    }

    if ((await this._hears(route, { codec })).answer === 'no')
      return full;

    if (version && (await this._hears(route, {
      codec,
      version,
    })).answer === 'no') {
      const versions = await Promise.all(soundVersions(codec).map(async (name) => {
        const { answer } = await this._hears(route, {
          codec,
          version: name,
        });

        return answer === 'no'
          ? []
          : [name];
      }));

      return {
        answer: 'no',
        scope: 'property',
        reason: 'sound_version_unsupported',
        property: 'version',
        source: version,
        device: versions.flat().join(', '),
        proof: full.proof,
      };
    }

    return this._pastChannels(route, codec, channels ?? 0, full.proof);
  }

  private async _pastChannels(
    route: HostRoute,
    codec: string,
    channels: number,
    proof: Proof,
  ): Promise<Verdict> {
    for (const limit of [8, 6, 2, 1].filter((count) => count < channels)) {
      const { answer } = await this._hears(route, {
        codec,
        channels: limit,
      });

      if (answer !== 'no') {
        return {
          answer: 'no',
          scope: 'property',
          reason: 'sound_channels_unsupported',
          property: 'channels',
          source: channels,
          device: limit,
          proof,
        };
      }
    }

    return {
      answer: 'no',
      scope: 'combination',
      reason: 'sound_combination_unsupported',
      values: {
        codec,
        channels,
      },
      proof,
    };
  }
}
