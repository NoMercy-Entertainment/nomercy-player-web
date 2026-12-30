// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** The second up to which `element` can play on without loading more. */
export function bufferedEnd(element: HTMLVideoElement): number {
  const ranges = element.buffered;
  const currentTime = element.currentTime;

  for (let i = 0; i < ranges.length; i += 1) {
    if (currentTime >= ranges.start(i) && currentTime <= ranges.end(i))
      return ranges.end(i);
  }

  if (ranges.length === 0)
    return 0;

  // Past every range → clamp to the buffered max; in a gap or before the
  // first range → nothing is buffered ahead of the playhead.
  const lastEnd = ranges.end(ranges.length - 1);

  return currentTime > lastEnd
    ? lastEnd
    : currentTime;
}
