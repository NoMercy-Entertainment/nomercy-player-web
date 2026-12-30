// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { BackendParts } from './backend-parts';
import { damagedPartOf } from '@nomercy-entertainment/nomercy-player-core';
import { REPEATED_ERROR_MS } from './source-recovery';

export type MediaRecoveryParts = Pick<
  BackendParts,
  'host' | 'session' | 'restart' | 'errors' | 'source'
>;

/** A decoder that broke under hls.js: reset it, step over the picture, or give the source up. */
export class MediaRecovery {
  constructor(private readonly _parts: MediaRecoveryParts) {}

  onMediaError(details: string, buffer?: string): void {
    const {
      host,
      session,
      restart,
      errors,
      source,
    } = this._parts;
    const isSecond = session.mediaRecoveryStartMs > 0 &&
      Date.now() - session.mediaRecoveryStartMs < REPEATED_ERROR_MS;
    const isPairRefused = details === 'bufferIncompatibleCodecsError';
    const hls = host.hls();

    if (details === 'manifestIncompatibleCodecsError' && hls) {
      void errors.refusePlaylist(hls);

      return;
    }

    const place = restart.placeOf(host.element().currentTime);

    if (!isPairRefused && this._skipBrokenPicture(details, place)) return;

    if (isPairRefused || isSecond) {
      const state = (isSecond && session.beforeRecovery) || source.viewerState();
      const atSeconds = host.element().currentTime || state.seconds;
      // Only the buffer that refused the data, or the browser's own words, name a part.
      const part = isPairRefused || buffer === 'audiovideo'
        ? undefined
        : damagedPartOf(buffer ?? host.element().error?.message ?? '');
      const reason = source.fail({
        reason: isPairRefused
          ? 'container_codec_pair_unsupported'
          : 'measured_decode_error',
        atSeconds,
        ...(part
          ? { part }
          : {}),
      }, state);

      if (reason) {
        errors.escalate(details, `HLS media error unrecoverable: ${details}`, {
          reason,
          ...(part
            ? { part }
            : {}),
        }, { atSeconds });
      }

      return;
    }

    session.beforeRecovery = source.viewerState();
    restart.expect(place);
    this._recoverMedia(details);
  }

  restartAfterReset(): void {
    const { host } = this._parts;
    const restart = this._parts.restart.take();

    if (!restart) return;

    if (restart.skipTo !== undefined) {
      host.hls()?.startLoad(restart.skipTo);
      host.element().currentTime = restart.skipTo;
    }

    if (restart.isPlayWanted) {
      void host.backend.play();
    }
  }

  /** `true` when the picture that failed again is left out, as no other version can stand in. */
  private _skipBrokenPicture(details: string, place: number): boolean {
    const { host, session, restart } = this._parts;
    const isOnlyVersion = !session.offered && (host.hls()?.levels.length ?? 0) <= 1;

    if (!isOnlyVersion || !restart.isSamePlace(place))
      return false;

    const skipTo = host.hls()?.levels[0]?.details?.fragments?.find(({ start }) => start > place)?.start ??
      host.hls()?.liveSyncPosition;

    if (!skipTo || skipTo <= place)
      return false;

    restart.expectPast(place, skipTo);
    this._recoverMedia(details);

    return true;
  }

  private _recoverMedia(details: string): void {
    const { host, session, errors } = this._parts;

    session.mediaRecoveryStartMs = Date.now();

    host.backend.emit('stream:recovering', {
      details,
      attempt: 1,
      maxAttempts: 1,
    });

    try { host.hls()?.recoverMediaError?.(); } catch { errors.escalate(details, `HLS recoverMediaError threw: ${details}`, { reason: 'measured_decode_error' }); }
  }
}
