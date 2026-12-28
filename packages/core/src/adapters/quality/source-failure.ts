// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SourceRefused } from './source-events';
import type { MeasuredResult } from './source-judge';
import type { SourceVersion } from './source-offer';
import type {
  Part,
  ReasonCode,
  Verdict,
  Verdicts,
} from './verdicts';
import { measuredVerdict, soundlessVerdict } from './source-judge';
import { isLoadReason } from './verdicts';

/** What went wrong while a source played, when no verdict explains it. */
export type SourceFailure =
  Exclude<MeasuredResult, { reason: 'measured_smooth' | 'measured_dropped_frames' }> |
  { reason: 'container_codec_pair_unsupported'; atSeconds: number };

interface FailureParts {
  /** The parts that can cause this failure, in the order they are looked at. */
  suspects: ReadonlyArray<Part>;
  /** The part that is named when none of them is in doubt. */
  usual: Part;
}

const PICTURE_PARTS = ['container', 'video_decoder', 'screen'] as const satisfies Part[];

const PARTS_BEHIND = {
  measured_decode_error: {
    suspects: [...PICTURE_PARTS, 'sound_decoder'],
    usual: 'video_decoder',
  },
  measured_black_picture: {
    suspects: PICTURE_PARTS,
    usual: 'video_decoder',
  },
  measured_no_sound: {
    suspects: ['sound_decoder', 'sound_output'],
    usual: 'sound_output',
  },
  container_codec_pair_unsupported: {
    suspects: [...PICTURE_PARTS, 'sound_decoder'],
    usual: 'container',
  },
} as const satisfies Record<SourceFailure['reason'], FailureParts>;

/** What a verdict about a failure names; a target has it too. */
type SourceFacts = Pick<SourceVersion, 'container' | 'video' | 'sound'>;

/** Whether `reason` is a failure of the source itself, and no fault of the line or the file. */
export function isFailureReason(reason: ReasonCode): reason is SourceFailure['reason'] {
  return Object.hasOwn(PARTS_BEHIND, reason);
}

function verdictOf(failure: SourceFailure, { container, video, sound }: SourceFacts): Verdict {
  if (failure.reason === 'measured_no_sound')
    return soundlessVerdict(sound[0], failure.atSeconds);

  if (failure.reason !== 'container_codec_pair_unsupported' && video)
    return measuredVerdict(failure, video);

  return {
    answer: 'no',
    scope: 'combination',
    reason: failure.reason,
    values: {
      container,
      codec: video?.codec ?? null,
    },
    proof: {
      kind: 'measured',
      atSeconds: failure.atSeconds,
    },
  };
}

/** The first part that says no by itself. A slow line or a busy device explains no failure. */
export function explanationOf(
  verdicts: Verdicts,
  parts: ReadonlyArray<Part> = PARTS_BEHIND.measured_decode_error.suspects,
): Pick<SourceRefused, 'part' | 'verdict'> | undefined {
  for (const part of parts) {
    const verdict = verdicts[part];

    if (verdict?.answer === 'no' && !isLoadReason(verdict.reason)) {
      return {
        part,
        verdict,
      };
    }
  }

  return undefined;
}

/** Looks at the verdicts first; only without a "no" there, the failure itself is the reason. */
export function failureRefusal(
  failure: SourceFailure,
  source: SourceFacts,
  verdicts: Verdicts,
): Pick<SourceRefused, 'part' | 'verdict'> {
  const { suspects, usual } = PARTS_BEHIND[failure.reason];
  const inDoubt = suspects.find((part) => verdicts[part]?.answer === 'not_known');

  return explanationOf(verdicts, suspects) ?? {
    part: inDoubt ?? usual,
    verdict: verdictOf(failure, source),
  };
}
