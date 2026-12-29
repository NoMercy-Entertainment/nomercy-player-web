// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SourceRefused } from './source-events';
import type { MeasuredPart, MeasuredResult } from './source-judge';
import type { SourceVersion } from './source-offer';
import type {
  Part,
  ReasonCode,
  Verdict,
  Verdicts,
} from './verdicts';
import { measuredSoundVerdict, measuredVerdict } from './source-judge';
import { isLoadReason } from './verdicts';

/** What went wrong while a source played, when no verdict explains it. */
export type SourceFailure = (
  Exclude<MeasuredResult, { reason: 'measured_smooth' | 'measured_dropped_frames' }> |
  { reason: 'container_codec_pair_unsupported'; atSeconds: number }
) & {
  /** The part the engine named. A decoder that stopped has no other proof of the part. */
  part?: Part;
  isFromStart?: boolean;
};

interface FailureParts {
  /** The parts that can cause this failure, in the order they are looked at. */
  suspects: ReadonlyArray<Part>;
  /** The part the measurement itself points at; left out when it points at none. */
  usual: Part | undefined;
}

const PICTURE_PARTS = ['container', 'video_decoder', 'screen'] as const satisfies Part[];

const PARTS_BEHIND = {
  measured_decode_error: {
    suspects: [...PICTURE_PARTS, 'sound_decoder'],
    usual: undefined,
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

/** Which result a failure of `part` belongs to in the memory. */
export function measuredPartOf(part: Part): MeasuredPart {
  return part === 'sound_decoder' || part === 'sound_output'
    ? 'sound'
    : 'picture';
}

function verdictOf(
  failure: SourceFailure,
  part: Part,
  { container, video, sound }: SourceFacts,
): Verdict {
  const { reason, atSeconds } = failure;
  const isStoppedSound = reason === 'measured_decode_error' && part === 'sound_decoder';

  if (reason === 'measured_no_sound' || isStoppedSound) {
    return measuredSoundVerdict({
      reason,
      atSeconds,
    }, sound[0]);
  }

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

/** The browser keeps the picture back. That holds for this cable and screen, and only now. */
export const HDCP_REFUSAL = {
  part: 'screen',
  verdict: {
    answer: 'no',
    scope: 'property',
    reason: 'screen_hdcp_missing',
    lasts: 'now',
    property: 'hdcp',
    source: null,
    device: null,
    proof: {
      kind: 'asked',
      question: 'keyStatuses',
      reply: 'output-restricted',
    },
  },
} as const satisfies Pick<SourceRefused, 'part' | 'verdict'>;

/** Looks at the verdicts first; only without a "no" there, the failure itself is the reason. */
export function failureRefusal(
  failure: SourceFailure,
  source: SourceFacts,
  verdicts: Verdicts,
): Pick<SourceRefused, 'part' | 'verdict'> {
  const { suspects } = PARTS_BEHIND[failure.reason];
  const part = failure.part ?? measuredSuspect(failure.reason, source, verdicts);

  const asked = failure.part
    ? [failure.part]
    : suspects;

  return explanationOf(verdicts, asked) ?? (part
    ? {
        part,
        verdict: verdictOf(failure, part, source),
      }
    : { verdict: unnamedVerdict(failure, source) });
}

/** The part a measurement points at when the engine named none. */
function measuredSuspect(
  reason: SourceFailure['reason'],
  { video }: SourceFacts,
  verdicts: Verdicts,
): Part | undefined {
  const { suspects, usual } = PARTS_BEHIND[reason];

  if (usual === undefined)
    return undefined;

  const inDoubt = suspects.find((part) => verdicts[part]?.answer === 'not_known');
  const isOnlySound = usual === 'video_decoder' && !video;

  return inDoubt ?? (isOnlySound
    ? 'sound_decoder'
    : usual);
}

/** A decoder stopped and nobody says which: the source as a whole, with no part blamed. */
function unnamedVerdict(
  { atSeconds }: SourceFailure,
  { container, video, sound }: SourceFacts,
): Verdict {
  return {
    answer: 'no',
    scope: 'combination',
    reason: 'measured_decode_error',
    values: {
      container,
      picture: video?.codec ?? null,
      sound: sound[0]?.codec ?? null,
    },
    proof: {
      kind: 'measured',
      atSeconds,
    },
  };
}
