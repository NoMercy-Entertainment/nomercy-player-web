// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  AnsweredVariant,
  SourceChosen,
  SourceRefused,
  SourceSwitched,
  Verdict,
} from '@nomercy-entertainment/nomercy-player-core';
import type { HlsLevel } from './hls-variants';
import {
  refusalOf,
  switchReason,
  unexplainedVerdict,
} from '@nomercy-entertainment/nomercy-player-core';

/** The line and the picture box at the moment a level changes. */
export interface LevelMeasure {
  atSeconds: number;
  /** Bits per second; `undefined` when nothing was measured. */
  line: number | undefined;
  boxWidth: number;
  boxHeight: number;
}

function unexplained(
  variants: ReadonlyArray<AnsweredVariant>,
  from: number,
  to: number,
  measured: LevelMeasure,
): Verdict {
  const {
    atSeconds,
    line,
    boxWidth,
    boxHeight,
  } = measured;

  return unexplainedVerdict(atSeconds, {
    fromBitrate: variants[from]?.bitrate ?? null,
    toBitrate: variants[to]?.bitrate ?? null,
    line: line ?? null,
    boxWidth,
    boxHeight,
  });
}

/** What a level that came on screen means for the source that plays. */
export interface PlayingLevel {
  chosen?: SourceChosen;
  switched?: SourceSwitched;
}

export function refusedLevels(variants: ReadonlyArray<AnsweredVariant>): SourceRefused[] {
  return variants.flatMap(({ index, answer }) => {
    const refusal = refusalOf(answer.verdicts);

    return refusal
      ? [{
          id: String(index),
          ...refusal,
        }]
      : [];
  });
}

/** Follows the levels of one source, through every hls.js instance that plays it. */
export class HlsSourceEvents {
  private _playing: number | undefined;
  private _loading: number | undefined;
  private _failure: Verdict | undefined;
  /** Per level, noted when hls.js took it: the measured line moves before it is on screen. */
  private readonly _reasons = new Map<number, Verdict>();

  /** A new source is chosen again. */
  reset(): void {
    this._playing = undefined;
    this._loading = undefined;
    this._failure = undefined;
    this._reasons.clear();
  }

  /** `level` stopped with this verdict; the next level that plays is there because of it. */
  failed(level: number, verdict: Verdict): void {
    this._playing = level;
    this._failure = verdict;
  }

  /** hls.js starts to fetch `level`; it also does that when the level before it does not load. */
  loading(
    variants: ReadonlyArray<AnsweredVariant>,
    levels: ReadonlyArray<HlsLevel>,
    level: number,
    measured: LevelMeasure,
  ): void {
    const before = this._loading ?? this._playing ?? -1;
    const from = variants[before];
    const to = variants[level];

    this._loading = level;

    if (!from || !to || before === level) return;

    const hasFailed = Boolean(levels[before]?.loadError || levels[before]?.fragmentError);
    const reason = hasFailed
      ? undefined
      : switchReason(from, to);

    this._reasons.set(level, reason ?? unexplained(variants, before, level, measured));
  }

  /** `level` is on screen. A change that the viewer did not pick is always told with a reason. */
  playing(
    variants: ReadonlyArray<AnsweredVariant>,
    level: number,
    context: LevelMeasure & { isPicked: boolean },
  ): PlayingLevel {
    const from = this._playing;
    const known = this._failure ?? this._reasons.get(level);
    const { atSeconds, isPicked } = context;

    this._playing = level;
    this._failure = undefined;
    this._reasons.delete(level);

    if (from === undefined) {
      return {
        chosen: {
          id: String(level),
          kind: 'version',
          verdicts: variants[level]?.answer.verdicts ?? {},
          atSeconds,
        },
      };
    }

    if (from === level || isPicked)
      return {};

    return {
      switched: {
        from: String(from),
        to: String(level),
        because: known ?? unexplained(variants, from, level, context),
        atSeconds,
      },
    };
  }
}
