// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { IRetryPolicy, RetryConfig } from '../../errors';
import type { AttemptCtx } from './types';

/** The policy entry for a failure: the code, its category, the status range, then `*`. */
export function retryConfigFor(policy: IRetryPolicy, code: string, status: number | undefined): RetryConfig | undefined {
  const category = code.slice(0, code.lastIndexOf('/') + 1);
  const range = status === undefined
    ? undefined
    : policy[`${Math.floor(status / 100)}xx`];

  return policy[code] ?? policy[category] ?? range ?? policy['*'];
}

/** Sets the retry budget for the failure in `ctx.lastError`; a call with its own `retry` has no policy. */
export function useRetryPolicy<T>(ctx: AttemptCtx<T>, status: number | undefined): void {
  if (!ctx.retryPolicy || !ctx.lastError) return;

  ctx.retry = retryConfigFor(ctx.retryPolicy, ctx.lastError.code, status) ?? ctx.baseRetry;
  ctx.maxAttempts = Math.max(1, ctx.retry.attempts + 1);
}
