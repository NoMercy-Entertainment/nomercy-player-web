// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { DisplayRangeProbe } from './display-range';
import type { Container, VideoRange } from './source-offer';
import { VIDEO_CODECS } from './codec-strings';
import { detectDisplayHdr } from './display-range';

const DEFAULT_ANSWER_TIMEOUT_MS = 1000;
const HEVC_CODEC = /^(?:hvc1|hev1)/i;
const NATIVE_HLS = 'application/vnd.apple.mpegurl';

type DecodingInfo = Pick<MediaCapabilitiesInfo, 'supported' | 'smooth'> &
  Partial<Pick<MediaCapabilitiesInfo, 'powerEfficient'>>;

/** What the browser can be asked about a codec. Injected so the answers are testable. */
export interface MediaSupportProbe {
  /** Absent when the browser has no MediaCapabilities. */
  decodingInfo?: (
    question: MediaDecodingConfiguration,
  ) => Promise<DecodingInfo>;
  /** `undefined` when the browser has no MediaSource to ask. */
  isTypeSupported: (contentType: string) => boolean | undefined;
  /** `true` for a codec this browser is known to answer wrongly. */
  isUnreliable: (codec: string) => boolean;
}

export interface ScreenAnswer {
  /** The ranges the screen shows; `'hdr'` when the host only says that it shows HDR. */
  ranges: ReadonlyArray<VideoRange> | 'hdr';
  /** `true` when the engine turns HDR into SDR for a screen without it. */
  mapsRange: boolean;
  /** `true` when HDR plays there after all beside a version in another range. */
  mapsBesidePlain?: boolean;
  /** Ranges that were proven to show nothing at all on this screen. */
  showsNothingOf?: ReadonlyArray<VideoRange>;
}

/** What the sound output takes. A field the host does not tell is left out. */
export interface OutputAnswer {
  /** Codecs that leave the device untouched. */
  passthrough?: ReadonlyArray<string>;
  bitPerfectRates?: ReadonlyArray<number>;
  /** The rate in Hz the system mixes at. */
  mixRate?: number;
  /** The channels the sound is mixed to now; the output may be able to take more. */
  mixChannels?: number;
  /** The channels the output can take. */
  maxChannels?: number;
}

/** Everything the engine asks the device it runs on. */
export interface PlaybackHost extends MediaSupportProbe {
  /** Leave out the video codec to ask for the container. `undefined`: nobody measured the pair. */
  opens: (container: Container, codec?: string, fileCodecs?: string) => boolean | undefined;
  screen: () => ScreenAnswer;
  output: () => OutputAnswer;
}

/** One reply of the host to one question. */
export interface HostReply {
  playback: 'smooth' | 'plays' | 'no' | 'unknown';
  powerEfficient?: boolean;
}

const UNKNOWN_REPLY = { playback: 'unknown' } as const satisfies HostReply;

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

const FILE_TYPES = new Map<Container, string>([
  ['dash', 'application/dash+xml'],
  ['mp4', 'video/mp4'],
  ['mov', 'video/quicktime'],
  ['mkv', 'video/x-matroska'],
  ['webm', 'video/webm'],
  ['ts', 'video/mp2t'],
  ['ogg', 'audio/ogg'],
  ['mp3', 'audio/mpeg'],
  ['flac', 'audio/flac'],
  ['m4a', 'audio/mp4'],
  ['wav', 'audio/wav'],
  ['mka', 'audio/x-matroska'],
]);

const KNOWN_CODECS: ReadonlyArray<string> = VIDEO_CODECS;

/** hls.js takes no other picture out of a transport stream. */
const TRANSPORT_STREAM_CODECS: ReadonlyArray<string> = ['H264', 'H265'];

/** Apple tells makers to put every other codec in fMP4; that does not prove that Safari refuses it. */
const NATIVE_TRANSPORT_STREAM_CODEC = 'H264';

function transportStreamCarries(codec: string, usesNativeHls: boolean): boolean | undefined {
  if (!usesNativeHls && KNOWN_CODECS.includes(codec))
    return TRANSPORT_STREAM_CODECS.includes(codec);

  return codec === NATIVE_TRANSPORT_STREAM_CODEC || undefined;
}

function opensInBrowser(
  container: Container,
  codec: string | undefined,
  usesNativeHls: boolean,
  fileCodecs?: string,
): boolean | undefined {
  if (typeof document === 'undefined')
    return false;

  const element = document.createElement('video');

  if (container === 'hls_ts' || container === 'hls_fmp4') {
    const hasMediaSource = typeof MediaSource !== 'undefined' || 'ManagedMediaSource' in globalThis;
    const opensPlaylist = hasMediaSource || element.canPlayType(NATIVE_HLS) !== '';

    return opensPlaylist && codec && container === 'hls_ts'
      ? transportStreamCarries(codec, usesNativeHls)
      : opensPlaylist;
  }

  const mime = FILE_TYPES.get(container);

  if (!mime)
    return false;

  const type = fileCodecs
    ? `${mime}; codecs="${fileCodecs}"`
    : mime;

  return element.canPlayType(type) !== '';
}

/** The part of an `AudioContext` that tells where its sound goes. */
export interface SoundGraph extends Pick<AudioContext, 'sampleRate'> {
  destination: Pick<AudioDestinationNode, 'channelCount' | 'maxChannelCount'>;
}

/** No browser tells about passthrough: what MediaSource refuses has no other way out. */
function graphOutput({ destination, sampleRate }: SoundGraph): OutputAnswer {
  return {
    mixRate: sampleRate,
    mixChannels: destination.channelCount,
    maxChannels: destination.maxChannelCount,
  };
}

/**
 * The browser as a host. `usesNativeHls` is for the element's own HLS, which refuses HDR10
 * on a screen without HDR; with hls.js the browser turns it into SDR, on a phone too.
 * Only the `audioContext` of a player tells about the output; making one here would open it.
 */
export function browserPlaybackHost(
  usesNativeHls = false,
  audioContext?: SoundGraph,
  rangeProbe?: DisplayRangeProbe,
): PlaybackHost {
  return {
    ...browserMediaSupportProbe(),
    opens: (container, codec, fileCodecs) =>
      opensInBrowser(container, codec, usesNativeHls, fileCodecs),
    screen: () => ({
      ranges: detectDisplayHdr(rangeProbe)
        ? 'hdr'
        : [],
      mapsRange: !usesNativeHls,
      mapsBesidePlain: usesNativeHls,
      showsNothingOf: usesNativeHls
        ? ['hdr10']
        : [],
    }),
    output: () =>
      audioContext
        ? graphOutput(audioContext)
        : {},
  };
}

/** Settles as unknown when `reply` takes longer than `timeoutMs`. */
async function within(reply: Promise<HostReply>, timeoutMs: number): Promise<HostReply> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<typeof UNKNOWN_REPLY>((resolve) => {
    timer = setTimeout(resolve, timeoutMs, UNKNOWN_REPLY);
  });

  try {
    return await Promise.race([reply, late]);
  } finally {
    clearTimeout(timer);
  }
}

/** This call knows the codec and not the size, so a yes is no promise for the source. */
function replyFromType(probe: MediaSupportProbe, question: MediaDecodingConfiguration): HostReply {
  const contentType = question.video?.contentType ?? question.audio?.contentType ?? '';

  // It only speaks for MediaSource, and a plain file does not go through that.
  if (question.type !== 'media-source')
    return UNKNOWN_REPLY;

  return probe.isTypeSupported(contentType) === false
    ? { playback: 'no' }
    : UNKNOWN_REPLY;
}

async function askProbe(
  probe: MediaSupportProbe,
  question: MediaDecodingConfiguration,
): Promise<HostReply> {
  if (!probe.decodingInfo)
    return replyFromType(probe, question);

  try {
    const { supported, smooth, powerEfficient } = await probe.decodingInfo(question);

    if (!supported)
      return { playback: 'no' };

    return {
      playback: smooth
        ? 'smooth'
        : 'plays',
      ...(powerEfficient === undefined
        ? {}
        : { powerEfficient }),
    };
  } catch {
    // A browser rejects a question it does not understand; that says nothing about the source.
    return replyFromType(probe, question);
  }
}

/** Asks each full question one time and keeps the reply. */
export class HostQuestions {
  private readonly _replies = new Map<string, Promise<HostReply>>();

  constructor(private readonly _timeoutMs: number = DEFAULT_ANSWER_TIMEOUT_MS) {}

  /** The device changed, so every question is asked again. */
  forget(): void {
    this._replies.clear();
  }

  ask(probe: MediaSupportProbe, question: MediaDecodingConfiguration): Promise<HostReply> {
    const key = JSON.stringify(question);
    const reply = this._replies.get(key) ?? askProbe(probe, question);

    this._replies.set(key, reply);

    return within(reply, this._timeoutMs);
  }
}
