// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { Part, ReasonCode } from './verdicts';

/** Every container a source may name, in the order a verdict lists them. */
export const CONTAINERS = [
  'hls_ts',
  'hls_fmp4',
  'dash',
  'mp4',
  'mov',
  'mkv',
  'webm',
  'ts',
  'm2ts',
  'avi',
  'flv',
  'asf',
  'ogg',
  'mpeg_ps',
  'mp3',
  'flac',
  'm4a',
  'wav',
  'mka',
  'other',
] as const;

export type Container = (typeof CONTAINERS)[number];

export const VIDEO_RANGES = ['sdr', 'hdr10', 'hdr10plus', 'hlg', 'dolbyvision'] as const;

export type VideoRange = (typeof VIDEO_RANGES)[number];

/** Facts about the picture. A fact nobody knows is named in `unknown`, never filled in. */
export interface VideoFacts {
  codec: string;
  /** RFC 6381 text, for example `hvc1.2.4.L120.90`. */
  codecTag?: string;
  width: number;
  height: number;
  frameRate?: number;
  /** Bits per second, picture only. */
  bitrate?: number;
  bitDepth?: number;
  /** 420 when it is left out and not named in `unknown`. */
  chroma?: '420' | '422' | '444';
  /** `false` when it is left out and not named in `unknown`. */
  interlaced?: boolean;
  isInterlaced?: boolean;
  profile?: string;
  level?: string;
  range?: VideoRange;
  /** Dolby Vision profile: 5, 7, 8.1, 8.4 or 10. */
  hdrVersion?: string;
  unknown?: ReadonlyArray<string>;
}

/** Facts about one sound track. */
export interface SoundFacts {
  codec: string;
  codecTag?: string;
  /** For example `lc`, `he`, `core` or `hd_ma`. */
  version?: string;
  channels?: number;
  sampleRate?: number;
  sampleRateHz?: number;
  bitDepth?: number;
  language?: string;
  unknown?: ReadonlyArray<string>;
}

/** A file or playlist variant that exists. `bitrate` is bits per second, picture and sound. */
export interface SourceVersion {
  id: string;
  /** The file it comes from, when that is another file of the same film than the item's own. */
  fileId?: string;
  url: string;
  variantUri?: string;
  container: Container;
  bitrate?: number;
  video?: VideoFacts;
  sound: ReadonlyArray<SoundFacts>;
}

/** Something the app can have made now, by asking for it. */
export type RequestableSource = Omit<SourceVersion, 'url' | 'variantUri'> & {
  /** The app makes it slower than it plays. */
  slow?: boolean;
  videoAction: 'copy' | 'encode';
  soundAction: 'copy' | 'encode';
};

export interface SourceOffer {
  id: string;
  versions: ReadonlyArray<SourceVersion>;
  targets: ReadonlyArray<RequestableSource>;
}

/** Why the best existing version does not play as it should. */
export interface SourceRequestReason {
  /** Left out when nothing proves which part it was. */
  part?: Part;
  reason: ReasonCode;
  property?: string;
}

export interface SourceRequest {
  offerId: string;
  target: RequestableSource;
  startSeconds: number;
  because?: SourceRequestReason;
}

export interface RequestedSource {
  url: string;
  seek: (seconds: number) => Promise<void>;
  release: () => Promise<void>;
}

/** Gives a refusal with a fresh offer when the target can no longer be made. */
export type SourceRequester = (
  request: SourceRequest,
  signal: AbortSignal,
) => Promise<RequestedSource | { refused: ReasonCode; offer?: SourceOffer }>;

export function isRequestable(
  source: SourceVersion | RequestableSource,
): source is RequestableSource {
  return 'videoAction' in source;
}
