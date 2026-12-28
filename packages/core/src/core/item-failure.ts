// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { ReasonCode } from '../adapters/quality/verdicts';
import type { BasePlaylistItem } from '../types';
import type { Internals } from './state';
import { MediaFormatError, PlayerError } from '../errors';
import { reasonOfError, reasonOfStatus } from '../errors/reason';
import { appendAuthTokenParam } from './append-auth-token-param';

const LOAD_FAILED = 'core:media/load-failed';
const SOURCE_NOT_SUPPORTED = 4;
const URL_ANSWER_TIMEOUT_MS = 5_000;

/** A server with one of these does not know the question, so it says nothing about the file. */
const QUESTION_REFUSED: ReadonlyArray<number> = [405, 501];

const MEDIA_TYPE = /^(?:video|audio)\//i;

function mediaErrorCodeOf(cause: unknown): number | undefined {
  const hasCode = typeof cause === 'object' && cause !== null && 'code' in cause;

  return hasCode && typeof cause.code === 'number'
    ? cause.code
    : undefined;
}

/** Emit `itemFailed` for `item`; a cause that is no `PlayerError` is wrapped in one. */
export function emitItemFailed(
  self: Internals,
  item: BasePlaylistItem,
  cause: unknown,
  reason?: ReasonCode,
): void {
  const mediaErrorCode = mediaErrorCodeOf(cause);
  const detail = (cause as { message?: unknown } | null)?.message;
  const context = {
    id: item.id,
    ...(mediaErrorCode === undefined
      ? {}
      : { mediaErrorCode }),
  };
  const error = cause instanceof PlayerError
    ? cause
    : new MediaFormatError({
        code: LOAD_FAILED,
        severity: 'error',
        scope: { kind: 'core' },
        message: `${LOAD_FAILED}: ${typeof detail === 'string' && detail !== ''
          ? detail
          : 'The media failed to load.'}`,
        cause,
        context,
        reason: reason ?? reasonOfError(LOAD_FAILED, context) ?? 'unexplained_error',
      });

  self.emit('itemFailed', {
    item,
    error,
  });
}

/** Whether the browser says that it does not open files of this type at all. */
function isUnknownType(contentType: string): boolean {
  return MEDIA_TYPE.test(contentType) &&
    document.createElement('video').canPlayType(contentType) === '';
}

/** Asks the server for the file the browser refused: it may be missing, or need a login. */
async function reasonOfRefusedUrl(self: Internals, item: BasePlaylistItem): Promise<ReasonCode> {
  const question = new AbortController();
  const timer = setTimeout(() => question.abort(), URL_ANSWER_TIMEOUT_MS);

  try {
    const { href } = await self.resolveUrl(item.url ?? '', 'media');
    const ask = self.options?.fetch ?? globalThis.fetch;
    const answer = await ask(appendAuthTokenParam(href, self._mediaAuthorization(href)), {
      method: 'HEAD',
      signal: question.signal,
    });

    if (!answer.ok && !QUESTION_REFUSED.includes(answer.status))
      return reasonOfStatus(answer.status);

    return answer.ok && isUnknownType(answer.headers.get('content-type') ?? '')
      ? 'container_unsupported'
      : 'unexplained_error';
  } catch {
    // Another origin may not let a page ask, so no answer proves nothing.
    return 'unexplained_error';
  } finally {
    clearTimeout(timer);
  }
}

/** `emitItemFailed`, after asking for the reason when the cause itself does not tell it. */
export async function reportItemFailed(
  self: Internals,
  item: BasePlaylistItem,
  cause: unknown,
  isCurrent: () => boolean,
): Promise<void> {
  if (mediaErrorCodeOf(cause) !== SOURCE_NOT_SUPPORTED) {
    emitItemFailed(self, item, cause);

    return;
  }

  const reason = await reasonOfRefusedUrl(self, item);

  if (isCurrent()) {
    emitItemFailed(self, item, cause, reason);
  }
}
