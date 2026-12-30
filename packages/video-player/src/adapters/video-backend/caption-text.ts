// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SubtitleCue } from './IVideoBackend';

/**
 * Keep only `<i>`, `<b>`, `<u>` so consumers never re-sanitise; same rule as
 *  core's `parseVttSubtitles`. A `<` that could still open a tag is dropped.
 */
const NON_INLINE_TAG_RE = /<(?!\/?[ibu]>)[^<>]*>/gi;
const STRAY_TAG_OPEN_RE = /<(?!\/?[ibu]>)(?=[a-z/!?])/gi;
const ALL_TAG_RE = /<[^>]+>/g;

export function mergeCaptionRows(rows: VTTCue[]): SubtitleCue[] {
  if (rows.length === 0)
    return [];

  const ordered = rows
    .map((cue) => ({
      cue,
      line: typeof cue.line === 'number'
        ? cue.line
        : 0,
    }))
    .sort((upper, lower) => upper.line - lower.line)
    .map(({ cue }) => normaliseVttCue(cue));
  const text = ordered.map((cue) => cue.text).join('\n');
  const plainText = ordered.map((cue) => cue.plainText).join('\n');

  return [{
    text,
    plainText,
    align: 'center',
    size: 100,
  }];
}

/**
 * Translate a native `VTTCue` into the backend-agnostic `SubtitleCue`
 * shape. Aligns with the kit's `parseVttSubtitles` payload so consumers
 * (overlays, debug widgets, accessibility tools) don't need to branch on
 * cue origin. `cue.line` is `'auto'` or a percent number; we drop the
 * `'auto'` case (renderers fall back to safe-area positioning). `cue.size`
 * defaults to 100 per the WebVTT spec.
 */
export function normaliseVttCue(cue: VTTCue): SubtitleCue {
  const raw = cue.text ?? '';
  const safe = raw.replace(NON_INLINE_TAG_RE, '').replace(STRAY_TAG_OPEN_RE, '');
  const plain = safe.replace(ALL_TAG_RE, '').trim();

  // `cue.line` is either a number or 'auto'. `cue.snapToLines` decides
  // whether that number is a LINE INDEX (CEA-608 style: line:1 = top
  // row, line:15 = bottom row of a 15-row grid) or a PERCENT (WebVTT
  // `line:NN%` style: 0 = top, 100 = bottom).
  //
  // The kit's `SubtitleCue.line` is a percentage. Convert when needed:
  //
  //   - snapToLines:false → already a percent, pass through.
  //   - snapToLines:true with positive N → row N of the 15-row CEA-608
  //     grid; map to (N - 1) * 100 / 14 so line:1 → 0% (top), line:15
  //     → 100% (bottom). Anything outside 1–15 clamps to that range.
  //   - snapToLines:true with negative N → count from the bottom;
  //     line:-1 → 100% (last row), line:-15 → 0% (first row).
  let line: number | undefined;
  const rawLine = cue.line;

  if (typeof rawLine === 'number') {
    if (cue.snapToLines === false) {
      if (rawLine >= 0 && rawLine <= 100) {
        line = rawLine;
      }
    } else {
      const ROWS = 15;
      const row = rawLine >= 0
        ? Math.max(1, Math.min(ROWS, rawLine))
        : Math.max(1, Math.min(ROWS, ROWS + 1 + rawLine));

      line = ((row - 1) * 100) / (ROWS - 1);
    }
  }

  let align: 'start' | 'center' | 'end' = 'center';
  const rawAlign = cue.align;

  if (rawAlign === 'start' || rawAlign === 'left') {
    align = 'start';
  } else if (rawAlign === 'end' || rawAlign === 'right') {
    align = 'end';
  }

  const size = typeof cue.size === 'number'
    ? cue.size
    : 100;

  // `cue.position` is `'auto'` (string) or a number 0–100. Surface
  // only when it's an explicit number so renderers can fall back to
  // align-derived defaults.
  let position: number | undefined;
  const rawPosition = cue.position;

  if (typeof rawPosition === 'number' && rawPosition >= 0 && rawPosition <= 100) {
    position = rawPosition;
  }

  return {
    text: safe,
    plainText: plain,
    ...(line !== undefined
      ? { line }
      : {}),
    align,
    size,
    ...(position !== undefined
      ? { position }
      : {}),
  };
}
