// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/e2e/fixture.html');

  await page.waitForFunction(
    () => (window as any).__playerReady === true,
    { timeout: 10_000 },
  );

  const error = await page.evaluate(() => (window as any).__playerError);

  if (error) {
    throw new Error(`Player init failed: ${error}`);
  }
});

test.describe('Empty playlist', () => {
  test('next() does not throw on empty playlist', async ({ page }) => {
    const index = await page.evaluate(async () => {
      const p = (window as any).player;

      await p.next();

      return p.playlistIndex();
    });

    expect(index).toBe(-1);
  });

  test('previous() does not throw on empty playlist', async ({ page }) => {
    const index = await page.evaluate(async () => {
      const p = (window as any).player;

      await p.previous();

      return p.playlistIndex();
    });

    expect(index).toBe(-1);
  });
});

test.describe('Loading a playlist', () => {
  test('load() sets playlist items', async ({ page }) => {
    const result = await page.evaluate(() => {
      const p = (window as any).player;

      p.load([
        {
          file: 'video1.mp4',
          title: 'Video 1',
        },
        {
          file: 'video2.mp4',
          title: 'Video 2',
        },
        {
          file: 'video3.mp4',
          title: 'Video 3',
        },
      ]);

      return {
        length: p.playlist().length,
        firstTitle: p.playlist()[0].title,
        lastTitle: p.playlist()[2].title,
      };
    });

    expect(result.length).toBe(3);
    expect(result.firstTitle).toBe('Video 1');
    expect(result.lastTitle).toBe('Video 3');
  });

  test('hasPlaylists() returns true with multiple items', async ({ page }) => {
    const has = await page.evaluate(() => {
      const p = (window as any).player;

      p.load([
        {
          file: 'a.mp4',
          title: 'A',
        },
        {
          file: 'b.mp4',
          title: 'B',
        },
      ]);

      return p.hasPlaylists();
    });

    expect(has).toBe(true);
  });

  test('playlistItem() returns object after load', async ({ page }) => {
    const result = await page.evaluate(() => {
      const p = (window as any).player;

      p.load([
        {
          file: 'a.mp4',
          title: 'First',
        },
        {
          file: 'b.mp4',
          title: 'Second',
        },
      ]);

      // The cursor moves to the first item when the queue is filled.
      return p.playlistItem()?.title;
    });

    expect(result).toBe('First');
  });
});

test.describe('Track filtering', () => {
  test('tracks() returns empty array when queue is empty', async ({ page }) => {
    // In v2 the cursor moves to item 0 as soon as the queue is populated,
    // so tracks() reflects the current item immediately after load().
    // Test the truly-empty case (no queue loaded) instead.
    const result = await page.evaluate(() => {
      const p = (window as any).player;

      // Queue starts empty (fixture calls setup with no playlist)
      return p.tracks().length;
    });

    expect(result).toBe(0);
  });

  test('tracks() returns tracks from playlist array directly', async ({ page }) => {
    const result = await page.evaluate(() => {
      const p = (window as any).player;

      p.load([{
        file: 'video.mp4',
        title: 'Test',
        tracks: [
          {
            kind: 'subtitles',
            file: 'subs.vtt',
            label: 'English',
            language: 'en',
          },
          {
            kind: 'chapters',
            file: 'ch.vtt',
          },
        ],
      }]);

      return p.tracks().map((entry: { kind: string }) => entry.kind);
    });

    expect(result).toEqual(['subtitles', 'chapters']);
  });

  test('tracks() with unknown kind returns empty array', async ({ page }) => {
    const result = await page.evaluate(() => {
      const p = (window as any).player;

      return p.tracks('nonexistent').length;
    });

    expect(result).toBe(0);
  });
});

test.describe('Seasons', () => {
  test('seasons() groups by season', async ({ page }) => {
    const result = await page.evaluate(() => {
      const p = (window as any).player;

      p.load([
        {
          file: '1.mp4',
          title: 'S1E1',
          season: 1,
          episode: 1,
          seasonName: 'Season 1',
        },
        {
          file: '2.mp4',
          title: 'S1E2',
          season: 1,
          episode: 2,
          seasonName: 'Season 1',
        },
        {
          file: '3.mp4',
          title: 'S2E1',
          season: 2,
          episode: 1,
          seasonName: 'Season 2',
        },
      ]);

      return p.seasons();
    });

    expect(result.length).toBe(2);
    expect(result[0].season).toBe(1);
    expect(result[0].episodes).toBe(2);
    expect(result[1].season).toBe(2);
    expect(result[1].episodes).toBe(1);
  });
});

test.describe('Playlist events', () => {
  test('load sets playlist without emitting item event', async ({ page }) => {
    const result = await page.evaluate(() => {
      const p = (window as any).player;
      let itemEmitted = false;

      p.on('item', () => { itemEmitted = true; });

      p.load([{
        file: 'v.mp4',
        title: 'T',
      }]);

      return {
        itemEmitted,
        length: p.playlist().length,
      };
    });

    // load() only assigns the array, doesn't emit item
    expect(result.itemEmitted).toBe(false);
    expect(result.length).toBe(1);
  });

  test('on(\'playlist\') fires when queue is updated', async ({ page }) => {
    // v1 'playlist' event → v2 'queue' event via the compat bridge.
    // Trigger it by actually mutating the queue (not emit('playlist') directly —
    // the interceptor bridges on(), not emit(), so a bare emit would not reach
    // the bridged listener).
    const result = await page.evaluate(() => {
      const p = (window as any).player;
      let received = false;

      p.on('playlist', () => { received = true; });

      p.load([{
        file: 'a.mp4',
        title: 'A',
      }]);

      return received;
    });

    expect(result).toBe(true);
  });
});
