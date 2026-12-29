// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** The version of the handshake contract these names come from. */
export const HANDSHAKE_CONTRACT = 1;

/** The parts of a source that each get their own verdict, in the order they are named. */
export const SOURCE_PARTS = [
  'container',
  'video_decoder',
  'screen',
  'sound_decoder',
  'sound_output',
  'line',
] as const;

export type Part = (typeof SOURCE_PARTS)[number];

/** Where an error sits: a part of a source, the server that gives it, or the engine that plays it. */
export const ERROR_PARTS = [...SOURCE_PARTS, 'server', 'engine'] as const;

export type ErrorPart = (typeof ERROR_PARTS)[number];

/** The closed list of reasons, by the kind of verdict that may carry them. */
export const REASON_CODES = {
  codec: ['video_codec_missing', 'sound_codec_missing'],
  property: [
    'container_unsupported',
    'video_profile_unsupported',
    'video_chroma_unsupported',
    'video_bit_depth_unsupported',
    'video_hdr_format_unsupported',
    'video_size_unsupported',
    'video_frame_rate_unsupported',
    'video_level_unsupported',
    'video_bitrate_unsupported',
    'video_interlaced_unsupported',
    'screen_no_hdr',
    'screen_hdr_format_unsupported',
    'sound_version_unsupported',
    'sound_channels_unsupported',
    'sound_sample_rate_unsupported',
    'sound_bit_depth_unsupported',
    'output_passthrough_unsupported',
    'output_channels_unsupported',
    'output_sample_rate_unsupported',
    'video_property_unsupported',
    'screen_property_unsupported',
    'sound_property_unsupported',
    'output_property_unsupported',
  ],
  combination: [
    'container_codec_pair_unsupported',
    'video_combination_unsupported',
    'sound_combination_unsupported',
    'measured_decode_error',
    'measured_black_picture',
    'measured_no_sound',
  ],
  now: [
    'device_hot',
    'device_busy',
    'power_saving',
    'low_memory',
    'decoders_in_use',
    'screen_hdcp_missing',
    'turned_off_by_user',
    'output_in_use',
    'line_too_slow',
  ],
  accepted: [
    'system_says_smooth',
    'system_says_yes',
    'system_says_rough',
    'no_decoder_chip',
    'measured_smooth',
    'measured_dropped_frames',
    'screen_shows_range',
    'screen_shows_base_range',
    'screen_range_mapped',
    'output_plays',
    'output_passthrough',
    'output_bit_perfect',
    'output_resampled',
    'output_downmixed',
    'line_fits',
  ],
  unknown: ['system_no_answer', 'system_unreliable', 'source_value_missing', 'line_not_measured'],
  fault: [
    'network_unreachable',
    'source_missing',
    'source_corrupt',
    'source_protected',
    'access_denied',
    'server_error',
    'server_busy',
    'server_cannot_make',
    'offer_stale',
    'stopped_by_user',
    'engine_failed',
    'unexplained_error',
    'nothing_left',
  ],
} as const satisfies Record<string, string[]>;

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
