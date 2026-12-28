// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { IStorage } from '../storage';
import type { OutputNames } from './output-names';
import type {
  MeasuredPart,
  MeasuredResult,
  MeasuredResults,
  SoundFailure,
} from './source-judge';
import type {
  RequestableSource,
  SoundFacts,
  SourceVersion,
  VideoFacts,
  VideoRange,
} from './source-offer';
import type { Value } from './verdicts';
import { KIT_VERSION } from '../../core/kit-version';
import { UNNAMED_CODEC } from './codec-strings';
import { isRequestable } from './source-offer';
import { REASON_CODES } from './verdicts';

const STORAGE_KEY = 'nm-measured-sources';
const EIGHT_BITS = 8;

const REMEMBERED_REASONS: ReadonlyArray<string> = [
  ...REASON_CODES.accepted,
  ...REASON_CODES.combination,
].filter((reason) => reason.startsWith('measured_'));

export interface MeasuredMemoryOptions {
  /** Keeps the results after the session; without it they end with the player. */
  storage?: IStorage;
  /** Names the device, the browser and their versions; the user agent without it. */
  device?: string;
  playerVersion?: string;
  /** Asked with every result: a picture belongs to the screen, a sound to the sound output. */
  outputs?: () => OutputNames;
}

interface StoredResults {
  /** The device and versions these results were measured with. */
  measuredOn: string;
  results: Record<string, MeasuredResult>;
}

function isMeasuredResult(value: unknown): value is MeasuredResult {
  return typeof value === 'object' &&
    value !== null &&
    'reason' in value &&
    'atSeconds' in value &&
    typeof value.atSeconds === 'number' &&
    REMEMBERED_REASONS.includes(String(value.reason));
}

function isStoredResults(value: unknown): value is StoredResults {
  return typeof value === 'object' &&
    value !== null &&
    'measuredOn' in value &&
    'results' in value &&
    typeof value.results === 'object' &&
    value.results !== null &&
    Object.values(value.results).every(isMeasuredResult);
}

// The keys leave out what an engine never tells: the codec tag of a file and the bitrate of the
// picture alone. A value that nobody knows is `null`, so it only matches where it is unknown too.

function keyOf(
  part: MeasuredPart,
  output: string | undefined,
  container: string,
  values: ReadonlyArray<Value | undefined>,
): string {
  return JSON.stringify([part, output ?? null, container, ...values.map((value) => value ?? null)]);
}

/** The range as a decoder sees it: HDR10+ is HDR10 with extra data, and HDR needs over 8 bits. */
function decodedRange({ range, bitDepth }: VideoFacts): VideoRange | undefined {
  if (range === 'hdr10plus')
    return 'hdr10';

  return !range && bitDepth === EIGHT_BITS
    ? 'sdr'
    : range;
}

/** `undefined` when nobody knows the picture: such a key would hold for every other file too. */
function pictureKey(
  { container, video }: SourceVersion,
  { screen }: OutputNames,
): string | undefined {
  const isKnown = (name: string): boolean => !video?.unknown?.includes(name);
  const leftOut = (name: string, meaning: Value): Value =>
    isKnown(name)
      ? meaning
      : null;

  if (!video || video.codec === UNNAMED_CODEC || !isKnown('codec'))
    return undefined;

  const size = isKnown('size')
    ? [video.width, video.height]
    : [null, null];

  return keyOf('picture', screen, container, [
    video.codec,
    ...size,
    // An engine says 23.976 where an offer says 24.
    video.frameRate && Math.round(video.frameRate),
    video.bitDepth,
    decodedRange(video),
    video.hdrVersion?.split('.')[0],
    video.chroma ?? leftOut('chroma', '420'),
    video.interlaced ?? leftOut('interlaced', false),
  ]);
}

/** `undefined` when nobody knows the codec of the sound. */
function soundKey(
  container: string,
  track: SoundFacts | undefined,
  { sound }: OutputNames,
): string | undefined {
  return track && track.codec !== UNNAMED_CODEC
    ? keyOf('sound', sound, container, [track.codec, track.version, track.channels])
    : undefined;
}

function isSoundFailure(result: MeasuredResult | undefined): result is SoundFailure {
  return result?.reason === 'measured_no_sound' || result?.reason === 'measured_decode_error';
}

/** What playback showed on this device, per exact values. An update of anything asks again. */
export class MeasuredMemory {
  private readonly _results = new Map<string, MeasuredResult>();
  private readonly _storage: IStorage | undefined;
  private readonly _measuredOn: string;
  private readonly _outputs: () => OutputNames;
  private _loading: Promise<void> | undefined;

  constructor({
    storage,
    device,
    playerVersion = KIT_VERSION,
    outputs = () => ({}),
  }: MeasuredMemoryOptions = {}) {
    this._storage = storage;
    this._outputs = outputs;

    this._measuredOn = JSON.stringify([
      playerVersion,
      device ?? globalThis.navigator?.userAgent ?? '',
    ]);
  }

  /** Settles when the results of earlier sessions can be found. */
  ready(): Promise<void> {
    this._loading ??= this._load();

    return this._loading;
  }

  /** With the `track` that plays. A source made on request is another encode, so it has nothing. */
  find(
    source: SourceVersion | RequestableSource,
    track: SoundFacts | undefined = source.sound[0],
  ): MeasuredResults {
    if (isRequestable(source))
      return {};

    const outputs = this._outputs();
    const picture = this._resultOf(pictureKey(source, outputs));
    const sound = this._resultOf(soundKey(source.container, track, outputs));

    return {
      ...(picture
        ? { picture }
        : {}),
      ...(isSoundFailure(sound)
        ? { sound }
        : {}),
    };
  }

  /** The first sound of `source` is the one that played. */
  async add(
    source: SourceVersion,
    result: MeasuredResult,
    part: MeasuredPart = 'picture',
  ): Promise<void> {
    const key = part === 'sound' || result.reason === 'measured_no_sound'
      ? soundKey(source.container, source.sound[0], this._outputs())
      : pictureKey(source, this._outputs());

    if (!key) return;

    this._results.set(key, result);
    await this.ready();

    try {
      await this._storage?.setJSON<StoredResults>(STORAGE_KEY, {
        measuredOn: this._measuredOn,
        results: Object.fromEntries(this._results),
      });
    } catch {
      // A full or blocked storage: the result still holds for this session.
    }
  }

  private _resultOf(key: string | undefined): MeasuredResult | undefined {
    return key === undefined
      ? undefined
      : this._results.get(key);
  }

  private async _load(): Promise<void> {
    try {
      const stored = await this._storage?.getJSON<StoredResults>(STORAGE_KEY);

      if (!isStoredResults(stored) || stored.measuredOn !== this._measuredOn) return;

      for (const [key, result] of Object.entries(stored.results)) {
        if (!this._results.has(key)) {
          this._results.set(key, result);
        }
      }
    } catch {
      // A storage that cannot be read: this session measures again.
    }
  }
}
