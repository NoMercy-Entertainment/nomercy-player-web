// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { describe, expect, it } from 'vitest';

import { joinPrefix } from '../core/resolved-url';

// 200_000 slashes make the old `\/+$` regex do ~2·10^10 backtracks; the
// linear rewrite does ~2·10^5. 200 ms sits far between both on any machine.
const SLOW_SLASH_COUNT = 200_000;
const TIME_LIMIT_MS = 200;

const BASE = {
  prefix: 'https://cdn.example.com/v1/',
  path: '/videos/movie.mp4',
};

function elapsedMs(run: () => string): number {
  const startedAt = performance.now();

  run();

  return performance.now() - startedAt;
}

describe('joinPrefix', () => {
  it('joins a prefix with a long slash run inside time proportional to its length', () => {
    const prefix = `https://a.test/${
      '/'.repeat(SLOW_SLASH_COUNT)
    }b`;
    const elapsed = elapsedMs(() => joinPrefix(prefix, '/movie.mp4'));

    expect(elapsed).toBeLessThan(TIME_LIMIT_MS);
  });

  it('joins a long slash run on the path side inside time proportional to its length', () => {
    const path = `${
      '/'.repeat(SLOW_SLASH_COUNT)
    }movie.mp4`;
    const elapsed = elapsedMs(() => joinPrefix('https://a.test', path));

    expect(elapsed).toBeLessThan(TIME_LIMIT_MS);
  });

  it('keeps one slash between a prefix and a path', () => {
    expect(joinPrefix(BASE.prefix, BASE.path)).toBe('https://cdn.example.com/v1/videos/movie.mp4');
  });

  it('drops every slash at the end of the prefix', () => {
    expect(joinPrefix(`${BASE.prefix}//`, BASE.path)).toBe('https://cdn.example.com/v1/videos/movie.mp4');
  });

  it('drops every slash at the start of the path', () => {
    expect(joinPrefix(BASE.prefix, `///videos/movie.mp4`)).toBe('https://cdn.example.com/v1/videos/movie.mp4');
  });

  it('preserves slashes in the middle of both parts', () => {
    expect(joinPrefix('https://a.test/v1//api/', '/media//deep/file.m3u8')).toBe('https://a.test/v1//api/media//deep/file.m3u8');
  });

  it('returns one slash for an empty prefix and an empty path', () => {
    expect(joinPrefix('', '')).toBe('/');
  });

  it('returns one slash for a prefix and a path of only slashes', () => {
    expect(joinPrefix('///', '///')).toBe('/');
  });

  it('keeps the trailing slash when the path is empty', () => {
    expect(joinPrefix('https://a.test/v1/', '')).toBe('https://a.test/v1/');
  });

  it('keeps the leading slash when the prefix is empty', () => {
    expect(joinPrefix('', '/zh-Hant-TW/videos/movie.mp4')).toBe('/zh-Hant-TW/videos/movie.mp4');
  });

  it('joins a multi-part prefix and path with one slash', () => {
    expect(joinPrefix('https://a.test/v1/api/', '/zh-Hant-TW/v2/media/../file.m3u8')).toBe('https://a.test/v1/api/zh-Hant-TW/v2/media/../file.m3u8');
  });
});
