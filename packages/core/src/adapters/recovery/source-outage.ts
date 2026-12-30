// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { ReasonCode } from '../../index';

export const SOURCE_OUTAGE_BACKOFF_MS: readonly number[] = [
  1_000,
  2_000,
  4_000,
  8_000,
  15_000,
  15_000,
  15_000,
  15_000,
  15_000,
  15_000,
];

export const HTTP_STATUS_RETRY_LIMIT = 5;

/** Total wall-clock the ladder covers before a failure is treated as real. */
export function sourceOutageBudgetMs(): number {
  return SOURCE_OUTAGE_BACKOFF_MS.reduce((total, rung) => total + rung, 0);
}

export function isOriginDownStatus(httpStatus: number): boolean {
  return (httpStatus >= 520 && httpStatus <= 530) ||
    httpStatus === 502 ||
    httpStatus === 503 ||
    httpStatus === 504;
}

/** No rung at all: the answer will not change by asking again. */
export const NO_RETRIES = 0;

export function isMediaAbsentStatus(httpStatus: number): boolean {
  return httpStatus === 404 || httpStatus === 410;
}

/** True for a 5xx from a server that is up (500, 501, 505...), as opposed to an origin-down status. */
export function isServerErrorStatus(httpStatus: number): boolean {
  return httpStatus >= 500 && httpStatus <= 599 && !isOriginDownStatus(httpStatus);
}

export function sourceOutageRetryLimit(
  httpStatus: number,
  sawConnectionFailure: boolean,
): number {
  // A connection failure first means the host went away; the 404 that follows
  // is a route table still warming up, not a missing file.
  if (sawConnectionFailure)
    return SOURCE_OUTAGE_BACKOFF_MS.length;

  if (isOriginDownStatus(httpStatus))
    return SOURCE_OUTAGE_BACKOFF_MS.length;

  if (isMediaAbsentStatus(httpStatus) || isServerErrorStatus(httpStatus))
    return NO_RETRIES;

  if (httpStatus > 0)
    return HTTP_STATUS_RETRY_LIMIT;

  return SOURCE_OUTAGE_BACKOFF_MS.length;
}

export const MEDIA_ABSENT = 'core:stream/media-absent';

/** The server answered 5xx while up; the player raises a fatal error. */
export const SERVER_ERROR = 'core:stream/server-error';

/** The media request was refused with 401; the player refreshes the token once. */
export const UNAUTHENTICATED = 'core:auth/unauthenticated';

/** The server knows the viewer and says no to this file. */
const FORBIDDEN = 'core:auth/forbidden';

/** A piece of the media did not arrive. */
const FRAGMENT_FAILED = 'core:stream/fragment-failed';

const DECODE_FATAL = 'core:media/decode-fatal-all';

const CODE_OF_REASON = new Map<ReasonCode, string>([
  ['source_missing', MEDIA_ABSENT],
  ['server_error', SERVER_ERROR],
  ['measured_decode_error', DECODE_FATAL],
  ['container_codec_pair_unsupported', DECODE_FATAL],
]);

const CODE_OF_HLS_WORD: ReadonlyArray<readonly [RegExp, string]> = [
  [/^(?:manifest|level|audioTrack|subtitle)/, 'core:stream/playlist'],
  [/^(?:frag|keyLoad)/, FRAGMENT_FAILED],
  [/^(?:buffer|mediaSource|attachMedia|remux)/, DECODE_FATAL],
];

/** Our code for a fatal hls.js failure: its own words are a detail, never a code. */
export function hlsErrorCode(details: string, reason?: ReasonCode, status?: number): string {
  if (details.includes(':'))
    return details;

  if (reason === 'access_denied') {
    return status === 401
      ? UNAUTHENTICATED
      : FORBIDDEN;
  }

  const known = reason && CODE_OF_REASON.get(reason);

  return known ?? CODE_OF_HLS_WORD.find(([word]) => word.test(details))?.[1] ?? 'core:media/load-failed';
}

/** The code for a failure no retry changes, else `undefined`. */
export function definiteFailureCode(httpStatus: number, loading: boolean): string | undefined {
  if (isMediaAbsentStatus(httpStatus))
    return MEDIA_ABSENT;

  if (isServerErrorStatus(httpStatus))
    return SERVER_ERROR;

  // A 401 counts only while loading: mid-playback the ladder picks up a refreshed token.
  if (httpStatus === 401 && loading)
    return UNAUTHENTICATED;

  return undefined;
}
