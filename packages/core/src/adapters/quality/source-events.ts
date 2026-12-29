// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { AnsweredVariant } from './variant-ranking';
import type {
  Part,
  Value,
  Verdict,
  Verdicts,
} from './verdicts';
import { isLoadReason } from './verdicts';

/** The source that plays now, with a verdict for every part it has. */
export interface SourceChosen {
  id: string;
  /** The `fileId` that the offer gives this source. */
  fileId?: string;
  kind: 'version' | 'target';
  verdicts: Verdicts;
  atSeconds: number;
}

/** A source that gives no picture here, with the first part that refuses it. */
export interface SourceRefused {
  id: string;
  /** Left out when nothing proves which part it was. */
  part?: Part;
  verdict: Verdict;
  /** Left out when it was refused before playback. */
  atSeconds?: number;
}

/** Another source plays now, with the verdict that made the player change. */
export interface SourceSwitched {
  from: string;
  to: string;
  /** The `fileId` that the offer gives the source of `to`. */
  fileId?: string;
  because: Verdict;
  atSeconds: number;
  /** What the device had answered about the source of `to`. */
  verdicts?: Verdicts;
}

const PARTS_WITHOUT_PICTURE = ['container', 'video_decoder', 'screen'] as const satisfies Part[];

export function refusalOf(verdicts: Verdicts): Pick<SourceRefused, 'part' | 'verdict'> | undefined {
  for (const part of PARTS_WITHOUT_PICTURE) {
    const verdict = verdicts[part];

    if (verdict?.answer === 'no') {
      return {
        part,
        verdict,
      };
    }
  }

  return undefined;
}

/** The reason of a change that no part explains: what was measured, and no guess. */
export function unexplainedVerdict(atSeconds: number, values: Record<string, Value>): Verdict {
  return {
    answer: 'not_known',
    reason: 'unexplained_error',
    values,
    proof: {
      kind: 'measured',
      atSeconds,
    },
  };
}

/**
 * Why automatic quality left `from` for `to`: a short load, the line or the screen. `undefined`
 * when none explains it, for example after a smaller picture box.
 */
export function switchReason(from: AnsweredVariant, to: AnsweredVariant): Verdict | undefined {
  const { video_decoder: oldPicture, line: oldLine, screen: oldScreen } = from.answer.verdicts;
  const { line: newLine, screen: newScreen } = to.answer.verdicts;

  if (oldPicture && isLoadReason(oldPicture.reason))
    return oldPicture;

  if (oldPicture?.reason === 'measured_dropped_frames' && to.bitrate < from.bitrate)
    return oldPicture;

  if (oldLine?.answer === 'no' && to.bitrate < from.bitrate)
    return oldLine;

  if (oldScreen?.answer === 'plays' && newScreen?.answer === 'plays_well')
    return oldScreen;

  return newLine?.reason === 'line_fits' && to.bitrate > from.bitrate
    ? newLine
    : undefined;
}
