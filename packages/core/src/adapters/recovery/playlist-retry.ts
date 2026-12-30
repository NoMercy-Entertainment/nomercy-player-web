// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  IFetch,
  IRetryPolicy,
  ReasonCode,
  RetryConfig,
} from '../../index';
import { computeBackoff } from '../../core/auth-fetch/attempt';
import { retryConfigFor } from '../../core/auth-fetch/policy';
import { reasonOfStatus } from '../../errors/reason';
import { DEFAULT_RETRY_POLICY } from '../retry-policy/default';
import { probeSignal } from './probe-signal';
import { isOriginDownStatus, SOURCE_OUTAGE_BACKOFF_MS } from './source-outage';

const NO_ANSWER_CODE = 'core:network/timeout';
const PLAYLIST_CODE = 'core:stream/playlist';

export interface PlaylistRetry {
  delayMs: number;
  attempts: number;
}

/** The wait before try `attempt` (1 is the first retry), or `undefined` when no try is left. */
export function playlistRetry(
  status: number,
  attempt: number,
  appPolicy: IRetryPolicy | undefined,
): PlaylistRetry | undefined {
  const code = status === 0
    ? NO_ANSWER_CODE
    : PLAYLIST_CODE;
  const own = appPolicy && retryConfigFor(appPolicy, code, status);

  // A restarting server answers 502 to 530 for longer than the default tries last.
  if (!own && isOriginDownStatus(status)) {
    const delayMs = SOURCE_OUTAGE_BACKOFF_MS[attempt - 1];

    return delayMs === undefined
      ? undefined
      : {
          delayMs,
          attempts: SOURCE_OUTAGE_BACKOFF_MS.length,
        };
  }

  const config: RetryConfig | undefined = own ?? retryConfigFor(DEFAULT_RETRY_POLICY, code, status);

  return config && attempt <= config.attempts
    ? {
        delayMs: computeBackoff(config, attempt),
        attempts: config.attempts,
      }
    : undefined;
}

/** A browser hides a redirect loop behind status 0; a request that follows nothing shows it. */
export async function reasonOfLostPlaylist(
  url: string,
  status: number,
  ask: IFetch,
): Promise<ReasonCode> {
  if (status !== 0)
    return reasonOfStatus(status);

  try {
    const answer = await ask(url, {
      method: 'HEAD',
      redirect: 'manual',
      signal: probeSignal(),
    });

    return answer.type === 'opaqueredirect'
      ? 'server_error'
      : reasonOfStatus(status);
  } catch {
    return reasonOfStatus(status);
  }
}
