// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { IStorage } from '../storage';
import type { MeasuredResult } from './source-judge';
import type { RequestableSource, SourceVersion } from './source-offer';
import type { Value } from './verdicts';
import { KIT_VERSION } from '../../core/kit-version';
import { isRequestable } from './source-offer';
import { REASON_CODES } from './verdicts';
import { videoValues } from './video-verdict';

const STORAGE_KEY = 'nm-measured-sources';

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

function keyOf(container: string, values: ReadonlyArray<Record<string, Value>>): string {
  return JSON.stringify([container, ...values]);
}

/** `undefined` when nobody knows the picture: such a key would hold for every other file too. */
function pictureKey({ container, video }: SourceVersion | RequestableSource): string | undefined {
  if (!video || video.unknown?.includes('codec'))
    return undefined;

  return keyOf(container, [{
    ...videoValues(video),
    codec_tag: video.codecTag ?? null,
    hdr_version: video.hdrVersion ?? null,
    bitrate: video.bitrate ?? null,
  }]);
}

function soundKey({ container, sound }: SourceVersion | RequestableSource): string | undefined {
  return sound.length > 0
    ? keyOf(container, sound.map(({ codec, version, channels }) => ({
        codec,
        version: version ?? null,
        channels: channels ?? null,
      })))
    : undefined;
}

/** What playback showed on this device, per exact values. An update of anything asks again. */
export class MeasuredMemory {
  private readonly _results = new Map<string, MeasuredResult>();
  private readonly _storage: IStorage | undefined;
  private readonly _measuredOn: string;
  private _loading: Promise<void> | undefined;

  constructor({ storage, device, playerVersion = KIT_VERSION }: MeasuredMemoryOptions = {}) {
    this._storage = storage;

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

  /** A source that is made on request is another encode, so nothing measured holds for it. */
  find(source: SourceVersion | RequestableSource): MeasuredResult | undefined {
    if (isRequestable(source))
      return undefined;

    return [pictureKey(source), soundKey(source)]
      .filter((key) => key !== undefined)
      .map((key) => this._results.get(key))
      .find((result) => result !== undefined);
  }

  async add(source: SourceVersion, result: MeasuredResult): Promise<void> {
    const key = result.reason === 'measured_no_sound'
      ? soundKey(source)
      : pictureKey(source);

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
