// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SoundGraph } from './playback-host';
import { browserDisplayRangeProbe, PAGE_RANGE_QUERY, VIDEO_RANGE_QUERY } from './display-range';

/** What a result is remembered for. A name that nobody knows is left out. */
export interface OutputNames {
  screen?: string;
  sound?: string;
}

/** Firefox rounds the size to whole CSS pixels, so its real pixels come out a few off. */
const REAL_PIXEL_STEP = 10;

/** The size that a page zoom does not change, the longest side first. */
function screenSize({ width, height }: Screen): [number, number] {
  // A phone that is turned is still the same screen.
  const longest = Math.max(width, height);
  const shortest = Math.min(width, height);

  // Only Firefox divides the size by the page zoom. Elsewhere the zoom is in the ratio alone.
  if (!/Firefox\//.test(navigator.userAgent))
    return [longest, shortest];

  const realPixels = (side: number): number =>
    Math.round(side * devicePixelRatio / REAL_PIXEL_STEP) * REAL_PIXEL_STEP;

  return [realPixels(longest), realPixels(shortest)];
}

/** A browser does not name its screen, so the values that it tells stand in for the name. */
function screenName(): string | undefined {
  const { screen } = globalThis;

  if (!screen)
    return undefined;

  const probe = browserDisplayRangeProbe();
  const { colorDepth } = screen;

  return JSON.stringify([
    ...screenSize(screen),
    colorDepth,
    probe?.matches(PAGE_RANGE_QUERY) ?? null,
    probe?.matches(VIDEO_RANGE_QUERY) ?? null,
  ]);
}

/** Only the `audioContext` of a player tells about the sound output. */
export function browserOutputNames(audioContext?: SoundGraph): OutputNames {
  const screen = screenName();

  return {
    ...(screen === undefined
      ? {}
      : { screen }),
    ...(audioContext
      ? { sound: String(audioContext.destination.maxChannelCount) }
      : {}),
  };
}
