// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { BackendParts } from './backend-parts';
import { resetMediaElement } from '@nomercy-entertainment/nomercy-player-core';
import { elementOwners } from './element-owners';

export type SourceClosingParts = Pick<
  BackendParts,
  'host' |
  'session' |
  'restart' |
  'recovery' |
  'standbySwap' |
  'warmAhead' |
  'measure' |
  'outage' |
  'captions' |
  'opening'
>;

/** Lets go of the open source: every part forgets it and the element is empty again. */
export function closeSource(parts: SourceClosingParts): void {
  const { host, session } = parts;

  session.openingPieces.length = 0;
  session.switching = undefined;
  parts.restart.forget();
  parts.recovery.forget();
  parts.standbySwap.dispose();
  parts.warmAhead.clearSeekPrefetch();
  session.state = 'idle';
  session.ended = false;
  session.isOpen = false;
  parts.measure.sampler.stop();
  session.mediaRecoveryStartMs = 0;
  parts.outage.reset();
  // Drop any active subtitle textTrack listener — the new source
  // will repopulate `textTracks` and consumers will pick a track
  // again via `setSubtitleTrack`.
  parts.captions.detachActiveTextTrack();

  const hadStream = Boolean(host.hls());

  parts.opening.destroyHls();
  parts.opening.destroyCustomSource();

  if (elementOwners.get(host.element()) === host.backend) {
    elementOwners.delete(host.element());

    // HLS detach already calls load(). A second load cancels the queued clock reset.
    if (!hadStream || host.element().hasAttribute('src')) {
      resetMediaElement(host.element());
    }
  }

  session.currentUrl = undefined;
  parts.captions.emitEmptySubtitleCue();
  host.backend.emit('waiting');
}
