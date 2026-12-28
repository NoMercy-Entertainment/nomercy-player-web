// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { browserOutputNames } from '../adapters/quality/output-names';

const SCREEN = {
  width: 1920,
  height: 1080,
  colorDepth: 24,
};

function showHighRange(...queries: string[]): void {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: queries.includes(query) }));
}

beforeEach(() => {
  vi.stubGlobal('screen', SCREEN);
  vi.stubGlobal('devicePixelRatio', 1);
  showHighRange();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('browserOutputNames()', () => {
  it.each<[string, () => void]>([
    ['size', () => vi.stubGlobal('screen', {
      ...SCREEN,
      width: 2560,
    })],
    ['color depth', () => vi.stubGlobal('screen', {
      ...SCREEN,
      colorDepth: 30,
    })],
    ['range of the page', () => showHighRange('(dynamic-range: high)')],
    ['range of the video', () => showHighRange('(video-dynamic-range: high)')],
  ])('gives another screen another name by its %s', (_name, change) => {
    const before = browserOutputNames().screen;

    change();

    expect(browserOutputNames().screen).not.toBe(before);
  });

  // What the browsers told at a page zoom of 100%, 125%, 150% and 80%.
  it.each([
    {
      browser: 'Chrome/159.0',
      sizes: [[1366, 768], [1366, 768], [1366, 768], [1366, 768]],
      name: '[1366,768,24,false,false]',
    },
    {
      browser: 'Firefox/159.0',
      sizes: [[1366, 768], [1093, 614], [911, 512], [1708, 960]],
      name: '[1370,770,24,false,false]',
    },
  ])('keeps the name of the screen when the page is zoomed in $browser', ({
    browser,
    sizes,
    name,
  }) => {
    vi.stubGlobal('navigator', { userAgent: `Mozilla/5.0 ${browser}` });

    const names = [1, 1.25, 1.5, 0.8].map((ratio, index) => {
      const [width, height] = sizes[index] ?? [];

      vi.stubGlobal('devicePixelRatio', ratio);

      vi.stubGlobal('screen', {
        ...SCREEN,
        width,
        height,
      });

      return browserOutputNames().screen;
    });

    expect(names).toEqual([name, name, name, name]);
  });

  it('knows a phone again after it is turned', () => {
    const before = browserOutputNames().screen;

    vi.stubGlobal('screen', {
      ...SCREEN,
      width: SCREEN.height,
      height: SCREEN.width,
    });

    expect(browserOutputNames().screen).toBe(before);
  });

  it('has no name for a screen that is not there', () => {
    vi.stubGlobal('screen', undefined);

    expect(browserOutputNames()).toEqual({});
  });

  it('names the sound output by its channels, when a sound graph tells them', () => {
    const graph = {
      sampleRate: 48000,
      destination: {
        channelCount: 2,
        maxChannelCount: 8,
      },
    };

    expect([browserOutputNames().sound, browserOutputNames(graph).sound])
      .toEqual([undefined, '8']);
  });
});
