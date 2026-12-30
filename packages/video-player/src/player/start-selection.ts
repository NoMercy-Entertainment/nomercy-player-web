// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Progress-aware start selection for `autoPlay` — the v1 behaviour: the most
 * recently watched item wins, >90% watched rolls over to the next item
 * (fresh start), anything else resumes at the saved position.
 */

import type { VideoPlaylistItem } from '../types';

export interface StartSelection {
  resumeSeconds?: number;
  index: number;
  /** Offset (seconds) the item should START at — passed as `startAt` so the backend begins fetching there. Absent = start at 0. */
  resumeTime?: number;
}

export function isValidStartTime(seconds: number | undefined): seconds is number {
  return typeof seconds === 'number' && seconds >= 0 && seconds <= Number.MAX_SAFE_INTEGER;
}

/** Seconds `item` should start at from its saved progress; absent when new or finished. */
export function resumeTimeOf(item: VideoPlaylistItem): number | undefined {
  const saved = item.progress;

  const canResume = saved && saved.percentage <= 90 && isValidStartTime(saved.time);

  return canResume
    ? saved.time || undefined
    : undefined;
}

export function pickStartItem(items: ReadonlyArray<VideoPlaylistItem>): StartSelection {
  const withProgress = items.filter((item) => item.progress);

  if (withProgress.length === 0)
    return { index: 0 };

  const mostRecent = [...withProgress].sort((itemA, itemB) => itemB.progress!.timestamp - itemA.progress!.timestamp)[0]!;
  const index = items.indexOf(mostRecent);

  if (mostRecent.progress!.percentage > 90)
    return { index: Math.min(index + 1, items.length - 1) };

  const resumeTime = resumeTimeOf(mostRecent);

  return resumeTime !== undefined
    ? Object.defineProperty({
        index,
        resumeTime,
      }, 'resumeSeconds', { value: resumeTime })
    : { index };
}
