// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SourceChosen, SourceSwitched } from '../adapters/quality/source-events';

/** How a live stream stays near the live edge. Every field is optional; the backend's defaults apply to the rest. */
export interface LiveSyncOptions {
  /** Seconds behind the live edge the player aims for. A VOD ignores it. */
  targetLatency?: number;
  /** Highest playback rate used to catch up to the target; 1 turns catch-up off. The pitch is kept. */
  maxCatchUpRate?: number;
  /** Seconds of media kept buffered ahead of the playhead on a live stream. */
  forwardBuffer?: number;
}

/** What a level that came on screen means for the source that plays. */
export interface PlayingLevel {
  chosen?: SourceChosen;
  switched?: SourceSwitched;
}

export interface FrameCount {
  presented: number;
  dropped: number;
}
