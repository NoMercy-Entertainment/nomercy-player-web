// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { ErrorPart, IFetch, ReasonCode } from '@nomercy-entertainment/nomercy-player-core';
import type { RecoveryLimits } from './recovery-limits';

/** Read in one go; holds the box headers in front of the media of a file made for streaming. */
const CHUNK_BYTES = 262_144;
const BOX_HEADER_BYTES = 8;
const LARGE_HEADER_BYTES = 16;
const PROBE_TIMEOUT_MS = 5_000;
/** A file has a handful of top boxes; more than this is not worth reading on. */
const TOP_BOXES = 32;
/** The sample entries an encrypted picture or sound track carries. */
const ENCRYPTED_ENTRIES = ['encv', 'enca'];

interface Chunk {
  bytes: Uint8Array;
  from: number;
  total: number;
}

export interface Mp4Facts {
  /** A box says it runs past the end of the file the server has. */
  isCutOff: boolean;
  /** The index names an encrypted track. */
  isProtected: boolean;
}

async function chunkOf(url: string, ask: IFetch, from: number): Promise<Chunk | undefined> {
  const answer = await ask(url, {
    headers: { Range: `bytes=${from}-${from + CHUNK_BYTES - 1}` },
    signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
  });
  const total = Number(/\/(\d+)$/.exec(answer.headers.get('content-range') ?? '')?.[1]);

  if (answer.status !== 206 || !Number.isSafeInteger(total))
    return undefined;

  return {
    bytes: new Uint8Array(await answer.arrayBuffer()),
    from,
    total,
  };
}

function boxSize(view: DataView, place: number): number {
  const size = view.getUint32(place);
  const isLarge = size === 1 && place + LARGE_HEADER_BYTES <= view.byteLength;

  return isLarge
    ? Number(view.getBigUint64(place + BOX_HEADER_BYTES))
    : size;
}

function typeAt(bytes: Uint8Array, place: number): string {
  return String.fromCharCode(...bytes.subarray(place + 4, place + BOX_HEADER_BYTES));
}

function holds(bytes: Uint8Array, word: string): boolean {
  return Array.from(bytes.keys())
    .some((place) => [...word].every((char, step) => bytes[place + step] === char.charCodeAt(0)));
}

async function namesEncryptedTrack(chunk: Chunk, place: number, size: number, url: string, ask: IFetch): Promise<boolean> {
  const isWhole = place - chunk.from + size <= chunk.bytes.length;
  const index = isWhole
    ? chunk
    : await chunkOf(url, ask, place);

  if (!index)
    return false;

  const bytes = index.bytes.subarray(place - index.from, place - index.from + size);

  return ENCRYPTED_ENTRIES.some((entry) => holds(bytes, entry));
}

async function walkBoxes(first: Chunk, url: string, ask: IFetch): Promise<Mp4Facts> {
  const facts: Mp4Facts = {
    isCutOff: false,
    isProtected: false,
  };
  let chunk: Chunk | undefined = first;

  for (let place = 0, box = 0; box < TOP_BOXES && place + BOX_HEADER_BYTES <= first.total; box++) {
    if (place - chunk.from + LARGE_HEADER_BYTES > chunk.bytes.length) {
      chunk = await chunkOf(url, ask, place);
    }

    if (!chunk || place - chunk.from + BOX_HEADER_BYTES > chunk.bytes.length) break;

    const size = boxSize(new DataView(chunk.bytes.buffer), place - chunk.from);

    if (size < BOX_HEADER_BYTES) break;

    if (typeAt(chunk.bytes, place - chunk.from) === 'moov') {
      facts.isProtected = await namesEncryptedTrack(chunk, place, size, url, ask);
    }

    facts.isCutOff = place + size > first.total;
    place += size;
  }

  return facts;
}

/** Reads what the boxes of an mp4 say, when the server gives parts of the file. */
export async function mp4FactsOf(url: string, ask: IFetch): Promise<Mp4Facts> {
  const nothing: Mp4Facts = {
    isCutOff: false,
    isProtected: false,
  };

  try {
    const first = await chunkOf(url, ask, 0);

    return first && typeAt(first.bytes, 0) === 'ftyp'
      ? await walkBoxes(first, url, ask)
      : nothing;
  } catch {
    return nothing;
  }
}

export type DecoderPart = Extract<ErrorPart, 'sound_decoder' | 'video_decoder'>;

/** Chromium names the stream it could not decode; without a name the part is not known. */
export function damagedPartOf(message: string): DecoderPart | undefined {
  if (/audio/i.test(message))
    return 'sound_decoder';

  return /video/i.test(message)
    ? 'video_decoder'
    : undefined;
}

export interface PlainFileElement {
  currentTime: number;
  readonly duration: number;
  readonly mediaKeys: unknown;
  load: () => void;
  play: () => Promise<void>;
}

export interface PlainFileHost {
  element: () => PlainFileElement;
  url: () => string;
  limits: () => RecoveryLimits;
  fetch: () => IFetch;
  /** With an offer the next version is the way on, not a place further in this file. */
  isOffered: () => boolean;
  /** The browser pauses on a decode error, so the element does not tell this. */
  isPlayWanted: () => boolean;
  end: (reason: ReasonCode, part: ErrorPart | undefined, wasPlaying: boolean) => void;
  warn: (part: DecoderPart | undefined) => void;
}

/** A file the element plays by itself stopped decoding: go past the place, or end with the cause. */
export class PlainFileFault {
  private _isEncrypted = false;
  private _skips = 0;
  private _lastPlace = 0;

  constructor(private readonly _host: PlainFileHost) {}

  reset(): void {
    this._isEncrypted = false;
    this._skips = 0;
    this._lastPlace = 0;
  }

  encrypted(): void {
    this._isEncrypted = true;
  }

  async decodeFailed(message: string): Promise<void> {
    const element = this._host.element();
    const url = this._host.url();
    const at = element.currentTime;
    const isPlaying = this._host.isPlayWanted();
    const facts = await mp4FactsOf(url, this._host.fetch());

    // Another source may be on the element by now.
    if (this._host.url() !== url) return;

    // Chromium fires no `encrypted` event for a file it plays itself; the file says it too.
    if ((this._isEncrypted || facts.isProtected) && !element.mediaKeys) {
      this._host.end('source_protected', 'container', isPlaying);

      return;
    }

    if (facts.isCutOff) {
      this._host.end('source_corrupt', 'container', isPlaying);

      return;
    }

    if (this._host.isOffered()) {
      this._host.end('measured_decode_error', damagedPartOf(message), isPlaying);

      return;
    }

    this._skip(element, at, isPlaying, damagedPartOf(message));
  }

  private _skip(element: PlainFileElement, at: number, isPlaying: boolean, part: DecoderPart | undefined): void {
    const { damagedSkipSeconds, damagedSkipsInARow } = this._host.limits();

    if (at - this._lastPlace > damagedSkipSeconds * damagedSkipsInARow) {
      this._skips = 0;
    }

    // A jump past the end would pass for a file that played out.
    const isPastEnd = at + damagedSkipSeconds * (this._skips + 1) >= element.duration;

    if (isPastEnd || this._skips >= damagedSkipsInARow) {
      this._host.end('measured_decode_error', part, isPlaying);

      return;
    }

    this._skips++;

    const next = at + damagedSkipSeconds * this._skips;

    this._lastPlace = next;
    this._host.warn(part);
    element.load();
    element.currentTime = next;

    if (isPlaying) {
      void element.play().catch(() => { /* the element tells the refusal itself */ });
    }
  }
}
