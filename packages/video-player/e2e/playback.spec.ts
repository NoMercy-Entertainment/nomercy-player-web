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

test.describe('Player initialization', () => {
  test('creates container as HTMLDivElement', async ({ page }) => {
    const hasContainer = await page.evaluate(() => {
      return (window as any).player.container instanceof HTMLDivElement;
    });

    expect(hasContainer).toBe(true);
  });

  test('creates video element', async ({ page }) => {
    const hasVideo = await page.evaluate(() => {
      return (window as any).player.videoElement instanceof HTMLVideoElement;
    });

    expect(hasVideo).toBe(true);
  });

  test('container has nomercyplayer class', async ({ page }) => {
    const cls = await page.evaluate(() => document.getElementById('player')?.className ?? '');

    expect(cls).toContain('nomercyplayer');
  });

  test('desktop UI clips the video and subtitle layers to the player bounds', async ({ page }) => {
    // The bare fixture has no desktop UI stylesheet. Exercise the real
    // plugin so this catches missing CSS as well as an incorrect class.
    await page.goto('/e2e/fixture-full.html');
    await page.waitForFunction(() => Reflect.get(window, '__playerReady'));

    await page.evaluate(async () => {
      const player = Reflect.get(window, 'player');

      player.setup({
        muted: true,
        playlist: [{
          id: 'clip',
          file: '/e2e/media/sample.mp4',
        }],
      });

      await player.ready();
    });

    const container = page.locator('#player');

    await expect(container).toHaveCSS('overflow', 'hidden');
    await expect(container).toHaveCSS('position', 'relative');
    await expect(container).toHaveCSS('display', 'block');
    await expect(container.locator('video')).toBeVisible();
    const bounds = await container.boundingBox();

    await expect.poll(() => container.locator('video').boundingBox()).toEqual(bounds);
    await expect.poll(() => container.locator('.subtitle-overlay').boundingBox()).toEqual(bounds);
  });

  test('element() returns the container', async ({ page }) => {
    const same = await page.evaluate(() => {
      const player = (window as any).player;

      return player.element() === player.container;
    });

    expect(same).toBe(true);
  });

  test('playerId matches the DOM id', async ({ page }) => {
    const id = await page.evaluate(() => (window as any).player.playerId);

    expect(id).toBe('player');
  });
});

test.describe('Playback controls (no source)', () => {
  test('isPlaying is false initially', async ({ page }) => {
    const playing = await page.evaluate(() => (window as any).player.isPlaying);

    expect(playing).toBe(false);
  });

  test('state() returns idle or paused', async ({ page }) => {
    const state = await page.evaluate(() => (window as any).player.state());

    expect(['idle', 'paused']).toContain(state);
  });

  test('currentTime() returns 0 initially', async ({ page }) => {
    const time = await page.evaluate(() => (window as any).player.currentTime());

    expect(time).toBe(0);
  });

  test('duration() returns NaN or 0 without source', async ({ page }) => {
    const dur = await page.evaluate(() => (window as any).player.duration());

    expect(dur === 0 || Number.isNaN(dur)).toBe(true);
  });

  test('togglePlayback() does not throw without source', async ({ page }) => {
    const sent = await page.evaluate(async () => {
      const p = (window as any).player;
      let sent = 0;

      p.on('beforePlay', () => { sent++; });
      // Not awaited: with nothing loaded, play() does not settle.
      void p.togglePlayback();
      await Promise.resolve();

      return sent;
    });

    expect(sent).toBe(1);
  });

  test('pause() does not throw without source', async ({ page }) => {
    const sent = await page.evaluate(async () => {
      const p = (window as any).player;
      let sent = 0;

      p.on('beforePause', () => { sent++; });
      await p.pause();

      return sent;
    });

    expect(sent).toBe(1);
  });

  test('stop() does not throw without source', async ({ page }) => {
    const sent = await page.evaluate(async () => {
      const p = (window as any).player;
      let sent = 0;

      p.on('stop', () => { sent++; });
      await p.stop();

      return sent;
    });

    expect(sent).toBe(1);
  });

  test('seek() sets time without source (no duration to clamp)', async ({ page }) => {
    const target = await page.evaluate(async () => {
      const p = (window as any).player;
      let target: number | undefined;

      p.on('beforeSeek', (event: any) => { target = event.data.time; });
      await p.seek(50);

      return target;
    });

    expect(target).toBe(50);
  });

  test('seek() with a negative value lands at the start', async ({ page }) => {
    const landed = await page.evaluate(() => {
      const p = (window as any).player;

      return new Promise((resolve) => {
        p.on('seeked', (event: any) =>
          resolve(event.time));

        p.seek(-10);
      });
    });

    expect(landed).toBe(0);
  });

  test('rewind() past the start tells the start as its target', async ({ page }) => {
    const target = await page.evaluate(async () => {
      const p = (window as any).player;
      let target: number | undefined;

      p.on('beforeSeek', (event: any) => { target = event.data.time; });
      await p.rewind(5);

      return target;
    });

    expect(target).toBe(0);
  });

  test('forward() does not throw', async ({ page }) => {
    const target = await page.evaluate(async () => {
      const p = (window as any).player;
      let target: number | undefined;

      p.on('beforeSeek', (event: any) => { target = event.data.time; });
      await p.forward(5);

      return target;
    });

    expect(target).toBe(5);
  });

  test('restart() does not throw', async ({ page }) => {
    const target = await page.evaluate(async () => {
      const p = (window as any).player;
      let target: number | undefined;

      p.on('beforeSeek', (event: any) => { target = event.data.time; });
      // Not awaited: it ends in play(), which does not settle with nothing loaded.
      void p.restart();
      await new Promise((resolve) => { requestAnimationFrame(resolve); });

      return target;
    });

    expect(target).toBe(0);
  });
});

test.describe('Speed controls', () => {
  test('speed() returns 1 by default', async ({ page }) => {
    const speed = await page.evaluate(() => (window as any).player.speed());

    expect(speed).toBe(1);
  });

  test('speed(value) sets playback rate', async ({ page }) => {
    const speed = await page.evaluate(async () => {
      const player = (window as any).player;

      // speed() is the v1-compat shim — a synchronous void wrapper around
      // the now-async playbackRate(). Flush a macrotask so the underlying
      // beforePlaybackRate dispatch (no listeners here) settles first.
      player.speed(2);
      await new Promise((resolve) => setTimeout(resolve, 0));

      return player.speed();
    });

    expect(speed).toBe(2);
  });

  test('speeds() returns array of available rates', async ({ page }) => {
    const result = await page.evaluate(() => {
      const speeds = (window as any).player.speeds();

      return {
        isArray: Array.isArray(speeds),
        length: speeds.length,
        includes1: speeds.includes(1),
      };
    });

    expect(result.isArray).toBe(true);
    expect(result.length).toBeGreaterThan(0);
    expect(result.includes1).toBe(true);
  });

  test('hasSpeeds() returns true when multiple speeds', async ({ page }) => {
    const has = await page.evaluate(() => (window as any).player.hasSpeeds());

    expect(has).toBe(true);
  });

  test('speed() applies to the video element', async ({ page }) => {
    const rate = await page.evaluate(async () => {
      const player = (window as any).player;

      player.speed(1.5);
      await new Promise((resolve) => setTimeout(resolve, 0));

      return player.videoElement.playbackRate;
    });

    expect(rate).toBe(1.5);
  });
});

test.describe('Playlist without items', () => {
  test('playlistItem() returns an object', async ({ page }) => {
    const result = await page.evaluate(() => {
      return (window as any).player.playlistItem();
    });

    // The v1 shim answers an empty object, not undefined.
    expect(result).toEqual({});
  });

  test('playlist() returns an array', async ({ page }) => {
    const result = await page.evaluate(() => {
      return Array.isArray((window as any).player.playlist());
    });

    expect(result).toBe(true);
  });

  test('playlistIndex() returns -1 with no playlist', async ({ page }) => {
    const idx = await page.evaluate(() => (window as any).player.playlistIndex());

    expect(idx).toBe(-1);
  });

  test('isFirstPlaylistItem() returns false with no playlist', async ({ page }) => {
    const first = await page.evaluate(() => (window as any).player.isFirstPlaylistItem());

    expect(first).toBe(false);
  });

  test('isLastPlaylistItem() returns true with empty playlist', async ({ page }) => {
    // With empty playlist: index is -1, length-1 is -1, so -1 === -1 → true
    const last = await page.evaluate(() => (window as any).player.isLastPlaylistItem());

    expect(last).toBe(true);
  });

  test('hasPlaylists() returns false with single/no items', async ({ page }) => {
    const has = await page.evaluate(() => (window as any).player.hasPlaylists());

    expect(has).toBe(false);
  });

  test('currentSrc() returns empty string without source', async ({ page }) => {
    const src = await page.evaluate(() => (window as any).player.currentSrc());

    expect(src).toBe('');
  });
});

test.describe('Dispose', () => {
  test('emits dispose event', async ({ page }) => {
    const disposed = await page.evaluate(async () => {
      const player = (window as any).player;
      let fired = false;

      player.on('dispose', () => { fired = true; });
      await player.dispose();

      return fired;
    });

    expect(disposed).toBe(true);
  });

  test('container still exists after dispose but is empty', async ({ page }) => {
    const result = await page.evaluate(async () => {
      await (window as any).player.dispose();
      const el = document.getElementById('player');

      return {
        exists: !!el,
        empty: el?.innerHTML === '',
      };
    });

    expect(result.exists).toBe(true);
    expect(result.empty).toBe(true);
  });

  test('double dispose does not throw', async ({ page }) => {
    const threw = await page.evaluate(async () => {
      try {
        const player = (window as any).player;

        await player.dispose();
        await player.dispose();

        return false;
      } catch {
        return true;
      }
    });

    expect(threw).toBe(false);
  });
});
