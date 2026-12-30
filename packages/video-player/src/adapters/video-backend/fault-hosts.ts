// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { BackendParts } from './backend-parts';
import { HlsFaultRecovery, MediaFormatError, PlainFileFault } from '@nomercy-entertainment/nomercy-player-core';
import { moveToLevel } from './hls-variants';

export type HlsFaultParts = Pick<BackendParts, 'host' | 'session' | 'outage' | 'errors' | 'source'>;

export type PlainFaultParts = Pick<
  BackendParts,
  'host' | 'session' | 'restart' | 'recovery' | 'source'
>;

/** Core's recovery of an hls.js stream, tied to this backend. */
export function createHlsFaultRecovery(parts: HlsFaultParts): HlsFaultRecovery {
  return new HlsFaultRecovery({
    element: () => parts.host.element(),
    hls: () => parts.host.hls(),
    url: () => parts.session.currentUrl ?? '',
    isLoading: () => parts.session.state === 'loading',
    isGrowing: () => parts.host.backend.isLive(),
    lowerLevel: (level) => {
      const hls = parts.host.hls();

      if (hls) {
        moveToLevel(hls, level - 1);
      }
    },
    openAgain: () => parts.source.openAtViewer(),
    escalate: (code, reason, message) => {
      parts.host.hls()?.stopLoad();
      parts.errors.escalate(code, message, { reason });
      parts.session.isEndedByRecovery = true;
    },
    hold: () => parts.host.element().pause(),
    warn: (error) => parts.host.backend.emit('warning', { error }),
    retrying: (details, attempt, maxAttempts) => {
      parts.outage.markRecovering();

      parts.host.backend.emit('stream:recovering', {
        details,
        attempt,
        maxAttempts,
      });
    },
  });
}

/** Core's look at a plain file that stopped decoding, tied to this backend. */
export function createPlainFileFault(parts: PlainFaultParts): PlainFileFault {
  return new PlainFileFault({
    element: () => parts.host.element(),
    url: () => parts.session.currentUrl ?? '',
    limits: () => parts.recovery.limits(),
    fetch: () => parts.host.fetch(),
    isOffered: () => parts.session.offered !== undefined,
    isPlayWanted: () => parts.restart.isPlayWanted,
    end: (reason, part, wasPlaying) => {
      if (reason === 'measured_decode_error') {
        parts.source.fail({
          reason,
          atSeconds: parts.host.element().currentTime,
          ...(part === 'sound_decoder' || part === 'video_decoder'
            ? { part }
            : {}),
        });
      }

      parts.session.hadError = true;
      parts.session.state = 'error';

      parts.source.stop(new MediaFormatError({
        code: 'core:media/decode-fatal-all',
        scope: {
          kind: 'backend',
          id: 'html5',
        },
        message: 'This file does not play to its end here.',
        reason,
        ...(part === undefined
          ? {}
          : { part }),
      }), { wasPlaying });

      if (parts.session.decodeEvent) {
        parts.host.backend.emit('error', parts.session.decodeEvent);
      }
    },
    warn: (part) => parts.host.backend.emit('warning', {
      error: new MediaFormatError({
        code: 'core:media/decode-skip',
        severity: 'warning',
        scope: {
          kind: 'backend',
          id: 'html5',
        },
        message: 'A damaged stretch is skipped.',
        reason: 'measured_decode_error',
        ...(part === undefined
          ? {}
          : { part }),
      }),
    }),
  });
}
