// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { ErrorPart, ReasonCode } from '../adapters/quality/verdicts';

const PART_OF_REASON = new Map<ReasonCode, ErrorPart>([
  ['network_unreachable', 'line'],
  ['line_too_slow', 'line'],
  ['source_missing', 'server'],
  ['access_denied', 'server'],
  ['server_error', 'server'],
  ['server_busy', 'server'],
  ['source_corrupt', 'container'],
  ['source_protected', 'container'],
  ['engine_failed', 'engine'],
]);

/** Where the reason sits, when the reason alone says so. */
export function partOfReason(reason: ReasonCode): ErrorPart | undefined {
  return PART_OF_REASON.get(reason);
}

const REASON_OF_CODE = new Map<string, ReasonCode>([
  ['core:media/missing-url', 'source_missing'],
  ['core:stream/media-absent', 'source_missing'],
  ['core:stream/server-error', 'server_error'],
  // Before the `core:network/` rule: a server that says "not now" was reached.
  ['core:network/rate-limited', 'server_busy'],
]);

/** `MediaError.code`. Code 4 is left out: a browser gives it for a missing file too. */
const REASON_OF_MEDIA_ERROR = new Map<unknown, ReasonCode>([
  [1, 'stopped_by_user'],
  [2, 'network_unreachable'],
  [3, 'measured_decode_error'],
]);

/** What an HTTP status says went wrong; 0 when no server answered. */
export function reasonOfStatus(status: number): ReasonCode {
  switch (status) {
    case 0:
      return 'network_unreachable';
    case 401:
    case 403:
      return 'access_denied';
    case 404:
    case 410:
      return 'source_missing';
    case 429:
      return 'server_busy';
    default:
      return status >= 500
        ? 'server_error'
        : 'unexplained_error';
  }
}

/** The reason that an error code, a status or a `MediaError` proves by itself. */
export function reasonOfError(
  code: string,
  context: Record<string, unknown> = {},
): ReasonCode | undefined {
  const { httpStatus, mediaErrorCode } = context;

  if (code.startsWith('core:auth/'))
    return 'access_denied';

  if (typeof httpStatus === 'number')
    return reasonOfStatus(httpStatus);

  const known = REASON_OF_CODE.get(code);

  if (known === undefined && code.startsWith('core:network/'))
    return 'network_unreachable';

  return known ?? REASON_OF_MEDIA_ERROR.get(mediaErrorCode);
}
