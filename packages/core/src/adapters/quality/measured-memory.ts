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
  Restriction,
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
import { ASK_AGAIN_AFTER_SECONDS } from './memory-values';
import { isRequestable } from './source-offer';

// A new name for a new rule: what an earlier rule had put there is not read any more.
const STORAGE_KEY = 'nm-measured-sources-4';
const OLD_STORAGE_KEY = 'nm-measured-sources';
const EIGHT_BITS = 8;
/** One bad file is no proof of the device; two different files of the same shape are. */
const FILES_TO_BELIEVE = 2;

/** A refused format, or data taken without a picture, sound or enough frames. */
const DEVICE_REASONS: ReadonlyArray<string> = [
  'measured_decode_error',
  'measured_black_picture',
  'measured_no_sound',
  'measured_dropped_frames',
];

export interface MeasuredMemoryOptions {
  /** Keeps the results after the session; without it they end with the player. */
  storage?: IStorage;
  /** Names the device, the browser and their versions; the user agent without it. */
  device?: string;
  playerVersion?: string;
  /** Asked with every result: a picture belongs to the screen, a sound to the sound output. */
  outputs?: () => OutputNames;
  /** Different files of one shape that must fail before later sessions hear of it. */
  filesToBelieve?: number;
  /** Seconds after which a remembered "no" is asked again. */
  askAgainAfter?: number;
  /** What the device is short of now; stutter in such a moment is not kept. */
  restrictions?: () => ReadonlyArray<Restriction>;
}

interface Finding {
  reason: MeasuredResult['reason'];
  atSeconds: number;
}

interface StoredResult extends Finding {
  /** The different files that showed it, each with when. */
  files: Record<string, number>;
}

interface StoredResults {
  /** The device and versions these results were measured with. */
  measuredOn: string;
  results: Record<string, StoredResult>;
}

function isStoredResult(value: unknown): value is StoredResult {
  return typeof value === 'object' &&
    value !== null &&
    'reason' in value &&
    'atSeconds' in value &&
    'files' in value &&
    typeof value.atSeconds === 'number' &&
    typeof value.files === 'object' &&
    value.files !== null &&
    DEVICE_REASONS.includes(String(value.reason));
}

function isStoredResults(value: unknown): value is StoredResults {
  return typeof value === 'object' &&
    value !== null &&
    'measuredOn' in value &&
    'results' in value &&
    typeof value.results === 'object' &&
    value.results !== null &&
    Object.values(value.results).every(isStoredResult);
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
    video.interlaced ?? video.isInterlaced ?? leftOut('interlaced', false),
    ...(video.profile || video.level
      ? [video.profile, video.level]
      : []),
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

/** The same file under a fresh token is still the same file. */
function fileName({ fileId, url }: SourceVersion): string {
  return fileId ?? url.split('?')[0] ?? url;
}

function isSoundFailure(result: Finding | undefined): result is SoundFailure {
  return result?.reason === 'measured_no_sound' || result?.reason === 'measured_decode_error';
}

/** A file is not tried twice in one session; later sessions need `filesToBelieve` files. */
export class MeasuredMemory {
  private readonly _results = new Map<string, StoredResult>();
  /** What failed in this session, by key and file. */
  private readonly _held = new Map<string, Finding>();
  private readonly _storage: IStorage | undefined;
  private readonly _measuredOn: string;
  private readonly _outputs: () => OutputNames;
  private readonly _filesToBelieve: number;
  private readonly _askAgainAfter: number;
  private readonly _restrictions: () => ReadonlyArray<Restriction>;
  private _loading: Promise<void> | undefined;

  constructor({
    storage,
    device,
    playerVersion = KIT_VERSION,
    outputs = () => ({}),
    filesToBelieve = FILES_TO_BELIEVE,
    askAgainAfter = ASK_AGAIN_AFTER_SECONDS,
    restrictions = () => [],
  }: MeasuredMemoryOptions = {}) {
    this._storage = storage;
    this._outputs = outputs;
    this._filesToBelieve = filesToBelieve;
    this._askAgainAfter = askAgainAfter;
    this._restrictions = restrictions;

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
    const file = fileName(source);
    const picture = this._resultOf(pictureKey(source, outputs), file);
    const sound = this._resultOf(soundKey(source.container, track, outputs), file);

    return {
      ...(picture
        ? { picture }
        : {}),
      ...(isSoundFailure(sound)
        ? { sound }
        : {}),
    };
  }

  /** The first sound of `source` is the one that played. `measured_smooth` ends what was held. */
  async add(
    source: SourceVersion,
    result: MeasuredResult,
    part: MeasuredPart = 'picture',
  ): Promise<void> {
    if (result.reason === 'measured_smooth') {
      await this._played(source, result.parts ?? ['picture']);

      return;
    }

    const key = this._keyOf(source, result.reason === 'measured_no_sound'
      ? 'sound'
      : part);

    if (!key) return;

    const { reason, atSeconds } = result;
    const file = fileName(source);

    this._held.set(`${key}\n${file}`, {
      reason,
      atSeconds,
    });

    if (!this._speaksOfTheDevice(result)) return;

    await this.ready();

    this._results.set(key, {
      reason,
      atSeconds,
      files: {
        ...this._recent(this._results.get(key)),
        [file]: Date.now(),
      },
    });

    await this._save();
  }

  /** A damaged file fails in the middle; what is wrong from the first second is the device. */
  private _speaksOfTheDevice({ reason, isFromStart }: MeasuredResult): boolean {
    const isOfThisMoment = reason === 'measured_dropped_frames' && this._restrictions().length > 0;

    return isFromStart === true && !isOfThisMoment && DEVICE_REASONS.includes(reason);
  }

  private async _played(source: SourceVersion, parts: ReadonlyArray<MeasuredPart>): Promise<void> {
    await this.ready();

    const keys = parts.flatMap((part) => this._keyOf(source, part) ?? []);
    const file = fileName(source);

    keys.forEach((key) => this._held.delete(`${key}\n${file}`));

    // Every key is deleted, so no call that stops at the first hit.
    if (keys.map((key) => this._results.delete(key)).includes(true)) {
      await this._save();
    }
  }

  private _keyOf(source: SourceVersion, part: MeasuredPart): string | undefined {
    return part === 'sound'
      ? soundKey(source.container, source.sound[0], this._outputs())
      : pictureKey(source, this._outputs());
  }

  private _recent(stored: StoredResult | undefined): Record<string, number> {
    const oldest = Date.now() - this._askAgainAfter * 1_000;

    return Object.fromEntries(Object.entries(stored?.files ?? {})
      .filter(([, seenAt]) => seenAt > oldest));
  }

  private _resultOf(key: string | undefined, file: string): Finding | undefined {
    if (key === undefined)
      return undefined;

    const held = this._held.get(`${key}\n${file}`);
    const stored = this._results.get(key);

    if (held)
      return held;

    if (!stored || Object.keys(this._recent(stored)).length < this._filesToBelieve)
      return undefined;

    return {
      reason: stored.reason,
      atSeconds: stored.atSeconds,
    };
  }

  private async _save(): Promise<void> {
    try {
      await this._storage?.setJSON<StoredResults>(STORAGE_KEY, {
        measuredOn: this._measuredOn,
        results: Object.fromEntries(this._results),
      });
    } catch {
      // A full or blocked storage: the result still holds for this session.
    }
  }

  private async _load(): Promise<void> {
    try {
      await this._storage?.remove(OLD_STORAGE_KEY);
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
