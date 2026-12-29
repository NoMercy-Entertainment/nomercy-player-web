// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { ErrorPart, IFetch, ReasonCode } from '@nomercy-entertainment/nomercy-player-core';
import type { RecoveryLimits } from './recovery-limits';

/** Enough to hold the box headers in front of the media of a file made for streaming. */
const HEAD_BYTES = 262_144;
const BOX_HEADER_BYTES = 8;
const LARGE_HEADER_BYTES = 16;
const PROBE_TIMEOUT_MS = 5_000;

async function headOf(url: string, ask: IFetch): Promise<{ bytes: Uint8Array; total: number } | undefined> {
  const answer = await ask(url, {
    headers: { Range: `bytes=0-${HEAD_BYTES - 1}` },
    signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
  });
  const total = Number(/\/(\d+)$/.exec(answer.headers.get('content-range') ?? '')?.[1]);

  if (answer.status !== 206 || !Number.isSafeInteger(total))
    return undefined;

  return {
    bytes: new Uint8Array(await answer.arrayBuffer()),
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

/** `true` when an mp4 box says it runs past the end of the file the server has. */
export async function isCutOffMp4(url: string, ask: IFetch): Promise<boolean> {
  const head = await headOf(url, ask).catch(() => undefined);

  if (!head)
    return false;

  const view = new DataView(head.bytes.buffer);
  const type = String.fromCharCode(...head.bytes.slice(4, BOX_HEADER_BYTES));

  if (type !== 'ftyp')
    return false;

  for (let place = 0; place + BOX_HEADER_BYTES <= view.byteLength;) {
    const size = boxSize(view, place);

    if (size < BOX_HEADER_BYTES)
      return false;

    if (place + size > head.total)
      return true;

    place += size;
  }

  return false;
}

/** Chromium names the stream it could not decode; without a name it is the picture decoder. */
export function damagedPartOf(message: string): ErrorPart {
  return /audio/i.test(message)
    ? 'sound_decoder'
    : 'video_decoder';
}

export interface PlainFileElement {
  currentTime: number;
  readonly paused: boolean;
  readonly mediaKeys: unknown;
  load: () => void;
  play: () => Promise<void>;
}

export interface PlainFileHost {
  element: () => PlainFileElement;
  url: () => string;
  limits: () => RecoveryLimits;
  fetch: () => IFetch;
  end: (reason: ReasonCode, part: ErrorPart) => void;
  warn: (part: ErrorPart) => void;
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

  /** The file asked for a key and nothing gave one. */
  isProtected(): boolean {
    return this._isEncrypted && !this._host.element().mediaKeys;
  }

  async decodeFailed(message: string): Promise<void> {
    const element = this._host.element();
    const url = this._host.url();

    if (this.isProtected()) {
      this._host.end('source_protected', 'container');

      return;
    }

    const at = element.currentTime;
    const isPlaying = !element.paused;
    const isCutOff = await isCutOffMp4(url, this._host.fetch());

    // Another source may be on the element by now.
    if (this._host.url() !== url) return;

    if (isCutOff) {
      this._host.end('source_corrupt', 'container');

      return;
    }

    this._skip(element, at, isPlaying, damagedPartOf(message));
  }

  private _skip(element: PlainFileElement, at: number, isPlaying: boolean, part: ErrorPart): void {
    const { damagedSkipSeconds, damagedSkipsInARow } = this._host.limits();

    if (at - this._lastPlace > damagedSkipSeconds * damagedSkipsInARow) {
      this._skips = 0;
    }

    if (this._skips >= damagedSkipsInARow) {
      this._host.end('measured_decode_error', part);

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
