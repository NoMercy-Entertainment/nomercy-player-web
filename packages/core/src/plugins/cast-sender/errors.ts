// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** The codes and reasons of a cast failure, the same as the native library's. */

import { PlayerError } from '../../errors';

export { CastErrorCodes } from './error-codes';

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
