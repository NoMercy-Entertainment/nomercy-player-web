// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { ErrorPart, Part } from './verdict-values';
import { ERROR_PARTS, REASON_CODES, SOURCE_PARTS } from './verdict-values';

/** The version of the handshake contract these names come from. */
export const HANDSHAKE_CONTRACT = 1;

export { ERROR_PARTS, REASON_CODES, SOURCE_PARTS };
export type { ErrorPart, Part };

type ReasonsOf<Kind extends keyof typeof REASON_CODES> = (typeof REASON_CODES)[Kind][number];

export type ReasonCode = ReasonsOf<keyof typeof REASON_CODES>;
export type AcceptedReason = ReasonsOf<'accepted'>;
export type UnknownReason = ReasonsOf<'unknown'>;
export type PropertyReason = ReasonsOf<'property'>;
export type CombinationReason = ReasonsOf<'combination'>;
export type RestrictionReason = ReasonsOf<'now'>;

const LOAD_REASONS: ReadonlyArray<ReasonCode> = [
  'device_hot',
  'device_busy',
  'power_saving',
  'low_memory',
];

/** `true` for a reason that puts a heavy version last and never takes it away. */
export function isLoadReason(reason: ReasonCode): boolean {
  return LOAD_REASONS.includes(reason);
}

/** What a source holds or a device allows; `null` when the device names no limit. */
export type Value = string | number | boolean | null;

/** Where an answer comes from. */
export type Proof =
  {
    kind: 'asked';
    question: string;
    reply: string;
  } |
  {
    kind: 'measured';
    atSeconds: number;
    measuredAt?: string;
  } |
  { kind: 'not_known' };

/**
 * The properties a verdict names today. The list is open: a reader keeps a name it does
 * not know, so `property` itself is text.
 */
export const VERDICT_PROPERTIES = [
  'container',
  'profile',
  'level',
  'bit_depth',
  'chroma',
  'size',
  'frame_rate',
  'bitrate',
  'interlaced',
  'range',
  'hdr_version',
  'version',
  'channels',
  'sample_rate',
  'sound_bit_depth',
  'passthrough',
  'free_decoders',
  'hdcp',
  'heat',
  'load',
  'power',
  'memory',
  'surround_setting',
  'hdr_setting',
  'output_owner',
] as const;

/** One value of the source against the limit of the device. */
export interface ComparedValue {
  property: string;
  source: Value;
  device: Value;
}

type Refusal =
  {
    answer: 'no';
    scope: 'codec';
    reason: ReasonsOf<'codec'>;
  } |
  {
    answer: 'no';
    scope: 'property';
    reason: PropertyReason;
  } & ComparedValue |
  {
    answer: 'no';
    scope: 'property';
    reason: RestrictionReason;
    lasts: 'now';
  } & ComparedValue |
  {
    answer: 'no';
    scope: 'combination';
    reason: CombinationReason;
    values: Record<string, Value>;
  };

/** The answer for one part of one source, with the reason and the proof. */
export type Verdict = { proof: Proof } & (
  { answer: 'plays_well' | 'plays'; reason: AcceptedReason } |
  { answer: 'not_known'; reason: UnknownReason } |
  /** No part explains it; `values` holds what was measured. */
  {
    answer: 'not_known';
    reason: 'unexplained_error';
    values: Record<string, Value>;
  } |
  Refusal
);

/** A part the source does not have is left out. */
export type Verdicts = Partial<Record<Part, Verdict>>;

/** The translation key of the text a viewer reads for `reason`. */
export function reasonTextKey(reason: ReasonCode): `core.reason.${ReasonCode}` {
  return `core.reason.${reason}`;
}
