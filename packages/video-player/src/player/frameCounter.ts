// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { FrameCount } from '@nomercy-entertainment/nomercy-player-core';

/** Deprecated. Import from core. */
export type { FrameCount };

const NO_FRAMES = {
  presented: 0,
  dropped: 0,
} as const satisfies FrameCount;

/** Counts the frames of one item, also when its element is replaced or its source reloads. */
export class FrameCounter {
  private _element: HTMLVideoElement | undefined;
  private _elementCount: FrameCount = NO_FRAMES;
  private _itemCount: FrameCount = NO_FRAMES;

  /** Starts a new item at zero. `null` when this browser does not count frames. */
  restart(element: HTMLVideoElement): FrameCount | null {
    if (!this.read(element))
      return null;

    this._itemCount = NO_FRAMES;

    return this._itemCount;
  }

  /** The frames of this item so far. `null` when this browser does not count frames. */
  read(element: HTMLVideoElement): FrameCount | null {
    if (typeof element.getVideoPlaybackQuality !== 'function')
      return null;

    const { totalVideoFrames, droppedVideoFrames } = element.getVideoPlaybackQuality();
    const count: FrameCount = {
      presented: totalVideoFrames - droppedVideoFrames,
      dropped: droppedVideoFrames,
    };
    // A browser counts from zero again after a new source.
    const isContinued = element === this._element &&
      count.presented >= this._elementCount.presented &&
      count.dropped >= this._elementCount.dropped;
    const before = isContinued
      ? this._elementCount
      : NO_FRAMES;

    this._itemCount = {
      presented: this._itemCount.presented + count.presented - before.presented,
      dropped: this._itemCount.dropped + count.dropped - before.dropped,
    };

    this._element = element;
    this._elementCount = count;

    return this._itemCount;
  }
}
