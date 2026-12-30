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
import {
  makePlayerErrorEvent,
  MediaFormatError,
  PlayerError,
  StreamError,
} from '../errors';
import { reasonOfError, reasonOfStatus } from '../errors/reason';
import { appendAuthTokenParam } from './append-auth-token-param';
import { PlayState } from './state';

const LOAD_FAILED = 'core:media/load-failed';
const SOURCE_NOT_SUPPORTED = 4;
const URL_ANSWER_TIMEOUT_MS = 5_000;

/** A server with one of these does not know the question, so it says nothing about the file. */
const QUESTION_REFUSED = [405, 501] as const satisfies ReadonlyArray<number>;

const MEDIA_TYPE = /^(?:video|audio)\//i;

function mediaErrorCodeOf(cause: PlayerError['cause']): number | undefined {
  const hasCode = typeof cause === 'object' && cause !== null && 'code' in cause;

  return hasCode && typeof cause.code === 'number'
    ? cause.code
    : undefined;
}

/** The error of `item`: a cause that is no `PlayerError` is wrapped in one. */
export function itemError(
  item: BasePlaylistItem,
  cause: PlayerError['cause'],
  reason?: ReasonCode,
): PlayerError {
  const mediaErrorCode = mediaErrorCodeOf(cause);
  const detail = typeof cause === 'object' && cause !== null && 'message' in cause
    ? cause.message
    : undefined;
  const context = {
    id: item.id,
    ...(mediaErrorCode === undefined
      ? {}
      : { mediaErrorCode }),
  };

  return cause instanceof PlayerError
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
}

// The backend is not paused here: a line that comes back still plays on by itself.
function stopSayingPlaying(self: Internals): void {
  if (self._playState !== PlayState.PLAYING) return;

  const epoch = self._loadEpoch;

  self._playState = PlayState.PAUSED;
  self.emit('pause', {});

  self.once('playing', () => {
    if (self._loadEpoch !== epoch || self._playState !== PlayState.PAUSED) return;

    self._playState = PlayState.PLAYING;
    self.emit('play', {});
  });
}

export function emitItemFailed(
  self: Internals,
  item: BasePlaylistItem,
  cause: PlayerError['cause'],
  reason?: ReasonCode,
): void {
  stopSayingPlaying(self);

  const error = itemError(item, cause, reason);
  const outage = error.reason === 'network_unreachable' || error.reason === 'server_error';

  self.emit('itemFailed', {
    item,
    error,
  });

  // Only a terminal outage reaches here. A retry or a switch to another source stays silent.
  if (outage && error instanceof StreamError) {
    self.emit('error', makePlayerErrorEvent(error, 'error', error.scope));
  }
}

/** Whether the browser says that it does not open files of this type at all. */
function isUnknownType(contentType: string): boolean {
  return MEDIA_TYPE.test(contentType) &&
    document.createElement('video').canPlayType(contentType) === '';
}

/** Asks the server for the file the browser refused: it may be missing, or need a login. */
async function reasonOfRefusedUrl(
  self: Internals,
  url: string,
  whenThere: ReasonCode,
): Promise<ReasonCode> {
  const question = new AbortController();
  const timer = setTimeout(() => question.abort(), URL_ANSWER_TIMEOUT_MS);

  try {
    const { href } = await self.resolveUrl(url, 'media');
    const ask = self.options?.fetch ?? globalThis.fetch;
    const address = appendAuthTokenParam(href, self._mediaAuthorization(href));
    const answer = await ask(address, {
      method: 'HEAD',
      signal: question.signal,
    });

    if (!answer.ok && !QUESTION_REFUSED.some((status) => status === answer.status))
      return reasonOfStatus(answer.status);

    if (!answer.ok)
      return 'unexplained_error';

    return isUnknownType(answer.headers.get('content-type') ?? '')
      ? 'container_unsupported'
      : whenThere;
  } catch {
    // Another origin may not let a page ask, so no answer proves nothing.
    return 'unexplained_error';
  } finally {
    clearTimeout(timer);
  }
}

/** Why a source of an offer failed. Its facts are known, so a file that is there says enough. */
export async function reasonOfCause(
  self: Internals,
  cause: PlayerError['cause'],
  url: string,
): Promise<ReasonCode> {
  if (cause instanceof PlayerError)
    return cause.reason ?? 'unexplained_error';

  const mediaErrorCode = mediaErrorCodeOf(cause);

  return mediaErrorCode === SOURCE_NOT_SUPPORTED
    ? reasonOfRefusedUrl(self, url, 'container_codec_pair_unsupported')
    : reasonOfError(LOAD_FAILED, { mediaErrorCode }) ?? 'unexplained_error';
}

/** `emitItemFailed`, after asking for the reason when the cause itself does not tell it. */
export async function reportItemFailed(
  self: Internals,
  item: BasePlaylistItem,
  cause: PlayerError['cause'],
  isCurrent: () => boolean,
): Promise<void> {
  if (mediaErrorCodeOf(cause) !== SOURCE_NOT_SUPPORTED) {
    emitItemFailed(self, item, cause);

    return;
  }

  const reason = await reasonOfRefusedUrl(self, item.url ?? '', 'unexplained_error');

  if (isCurrent()) {
    emitItemFailed(self, item, cause, reason);
  }
}
