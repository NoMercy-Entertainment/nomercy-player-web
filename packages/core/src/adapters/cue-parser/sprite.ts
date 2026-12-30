// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { parseVttSprite } from './vtt';

export interface SpriteCue {
  start: number;
  end: number;
  url: string;
  x: number;
  y: number;
  w: number;
  h: number;
  width?: number;
  height?: number;
}

export function parseSpriteVtt(text: string, baseUrl: string): SpriteCue[] {
  const result = parseVttSprite(text, baseUrl);

  return result.cues.map((cue) => ({
    start: cue.start,
    end: cue.end,
    url: cue.payload.url,
    x: cue.payload.x,
    y: cue.payload.y,
    w: cue.payload.w,
    h: cue.payload.h,
    width: cue.payload.w,
    height: cue.payload.h,
  }));
}
