// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** The codes and reasons of a cast failure, the same as the native library's. */

import { PlayerError } from '../../errors';

/**
 * The codes a cast failure carries. A refused sign-in function uses
 * `core:auth/refresh-failed` and a receiver that cannot play uses `core:media/load-failed`.
 */
export const CastErrorCodes = {
  /** Google Cast cannot start on this device. */
  DISCOVERY_FAILED: 'cast:discovery/failed',
  /** The app gave the player no cast session. */
  UNSUPPORTED: 'cast:receiver/unsupported',
  LAUNCH_FAILED: 'cast:receiver/launch-failed',
  LAUNCH_TIMEOUT: 'cast:receiver/launch-timeout',
  /** The receiver did not answer a load. */
  NO_ANSWER: 'cast:receiver/no-ack',
  /** The receiver refused a load, a command or a message. */
  REFUSED: 'cast:command/refused',
  /** A session ended with an error, or a saved one could not come back. */
  SESSION_LOST: 'cast:session/lost',
} as const;

/** A cast failure: `code` says which kind. It never holds sign-in data. */
export class CastError extends PlayerError {
  override readonly name = 'CastError';

  constructor(code: string, message: string, cause?: unknown) {
    super({
      code,
      message,
      cause,
      scope: {
        kind: 'plugin',
        id: 'cast-sender',
      },
    });
  }
}

/** The SDK's status of a failure: it rejects with a string, or with an object that has a `code`. */
export function castStatus(failure: unknown, secret?: string): string {
  const status = typeof failure === 'string'
    ? failure
    : (failure as { code?: unknown } | null | undefined)?.code;

  if (typeof status !== 'string' || (secret && status.includes(secret)))
    return 'unknown';

  return status;
}
