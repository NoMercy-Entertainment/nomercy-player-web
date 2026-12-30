// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { QualityLevel } from '@nomercy-entertainment/nomercy-player-core';
import type { HlsLevelChoice, HlsVariants } from './hls-variants';
import type { BackendEventPayload } from './IVideoBackend';
import { toQualityLevel } from './hls-variants';

/** The hls.js fields that the quality choice reads and sets. */
export interface QualityHls extends HlsLevelChoice {
  currentLevel: number;
  startLevel: number;
}

export type QualityEvent = 'levels' | 'quality:failed';

export interface QualityPickOptions {
  hls: () => QualityHls | undefined;
  variants: () => HlsVariants;
  /** The owner's `emit`; one port serves both events, so each emit site stays here. */
  emit: <K extends QualityEvent>(event: K, payload: BackendEventPayload[K]) => void;
}

/** The quality the viewer picked, and the levels the screen can show. */
export class QualityPick {
  private _pickedLevel: number | undefined;
  private _lastLevels: string | undefined;

  constructor(private readonly _options: QualityPickOptions) {}

  get pickedLevel(): number | undefined {
    return this._pickedLevel;
  }

  forgetPick(): void {
    this._pickedLevel = undefined;
  }

  forgetLevels(): void {
    this._lastLevels = undefined;
  }

  qualityLevels(opts?: { includeUnsupported?: true }): QualityLevel[] {
    const hls = this._options.hls();

    if (!hls?.levels?.length)
      return [];

    type QL = QualityLevel & { supported: boolean };

    const all: QL[] = hls.levels.map((level, index) => {
      const refusal = this._options.variants().refusal(level);

      return {
        ...toQualityLevel(level, index),
        supported: !this._options.variants().isRefused(level),
        ...(refusal
          ? { refusal }
          : {}),
      };
    });

    if (opts?.includeUnsupported)
      return all;

    return all.filter((level) => level.supported);
  }

  setQuality(idx: number | 'auto'): void {
    if (idx === this._pickedLevel) return;

    this._pickedLevel = idx === 'auto'
      ? undefined
      : idx;

    const hls = this._options.hls();

    if (!hls) return;

    this.dropRefusedPick(hls);

    // currentLevel would flush the whole buffer and stall; nextLevel switches at the next fragment.
    hls.nextLevel = this._pickedLevel ?? -1;
  }

  currentLevel(): number {
    const hls = this._options.hls();

    if (!hls)
      return -1;

    // hls.currentLevel returns the variant being played. It can be -1 in
    // the brief window between manifest parse and the first fragment
    // landing; loadLevel is populated earlier (it's the level being
    // fetched right now) so it covers the gap.
    const current = hls.currentLevel;

    if (current >= 0)
      return current;

    const loading = hls.loadLevel;

    return typeof loading === 'number'
      ? loading
      : -1;
  }

  /** A new hls.js instance does not know what the viewer picked. */
  holdPick(hls: QualityHls): void {
    this.dropRefusedPick(hls);

    if (this._pickedLevel === undefined) return;

    hls.startLevel = this._pickedLevel;
    hls.loadLevel = this._pickedLevel;
  }

  /** A refused level is no pick: automatic quality takes over, and the player hears it. */
  dropRefusedPick(hls: QualityHls): void {
    const level = this._pickedLevel;

    if (level === undefined || !this._options.variants().isRefused(hls.levels[level])) return;

    this._pickedLevel = undefined;
    hls.nextLevel = -1;
    this._options.emit('quality:failed', { level });
  }

  /** hls.js gives a held level up by itself when that level does not load. */
  forgetFailedPick(): void {
    const level = this._pickedLevel;

    if (level === undefined || !this._options.hls()?.autoLevelEnabled) return;

    this._pickedLevel = undefined;
    this._options.emit('quality:failed', { level });
  }

  emitLevels(): void {
    const levels = this.qualityLevels();
    const snapshot = JSON.stringify(levels);

    if (snapshot === this._lastLevels) return;

    this._lastLevels = snapshot;
    this._options.emit('levels', { levels });
  }
}
