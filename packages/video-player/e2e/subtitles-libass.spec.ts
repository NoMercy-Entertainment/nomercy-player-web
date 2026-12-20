// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { NMVideoPlayer } from '../src/index';
import type { AssSubtitlesPlugin } from '../src/plugins/ass-subtitles';
import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';

// ── fixture ────────────────────────────────────────────────────────────────────

/**
 * Load fixture-full.html (has SubtitleOverlayPlugin registered
 * in the plugin queue) and call setup() so the plugin queue runs and use()
 * is called for every queued plugin — which mounts the overlay DOM and
 * wires the subtitleCue listener.
 */
async function loadFixture(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/e2e/fixture-full.html');

  await page.waitForFunction(
    () => (window as any).__playerReady === true,
    { timeout: 10_000 },
  );

  const error = await page.evaluate(() => (window as any).__playerError);

  if (error)
    throw new Error(`Player init failed: ${error}`);

  // Call setup() so the plugin queue flushes and SubtitleOverlayPlugin.use()
  // runs, mounting the .subtitle-overlay DOM and wiring the subtitleCue handler.
  await page.evaluate(() => {
    (window as any).player.setup({ playlist: [] });
  });

  // Wait for the SubtitleOverlayPlugin overlay root to appear in the DOM.
  await page.waitForSelector('.subtitle-overlay', { timeout: 5_000 });
}

// ── SubtitleOverlayPlugin — VTT cue renders into DOM ──────────────────────────

test.describe('SubtitleOverlayPlugin — DOM cue rendering', () => {
  test('.subtitle-area node appears when subtitleCue event fires with active cues', async ({ page }) => {
    await loadFixture(page);

    // Emit a subtitleCue event with a single active cue. The SubtitleOverlayPlugin
    // listens to this event and renders .subtitle-area nodes.
    await page.evaluate(() => {
      (window as any).player.emit('subtitleCue', {
        cues: [{
          text: 'First cue line',
          line: undefined,
        }],
      });
    });

    await page.waitForSelector('.subtitle-area', { timeout: 3_000 });

    const areaCount = await page.locator('.subtitle-area').count();

    expect(areaCount).toBeGreaterThan(0);
  });

  test('.subtitle-text span contains the cue text', async ({ page }) => {
    await loadFixture(page);

    await page.evaluate(() => {
      (window as any).player.emit('subtitleCue', {
        cues: [{
          text: 'First cue line',
          line: undefined,
        }],
      });
    });

    await page.waitForSelector('.subtitle-text', { timeout: 3_000 });

    const text = await page.locator('.subtitle-text').first()
      .textContent();

    expect(text).toContain('First cue line');
  });

  test('two simultaneous cues produce two .subtitle-area nodes', async ({ page }) => {
    await loadFixture(page);

    await page.evaluate(() => {
      (window as any).player.emit('subtitleCue', {
        cues: [
          {
            text: 'Top cue',
            line: 10,
          },
          {
            text: 'Bottom cue',
            line: 85,
          },
        ],
      });
    });

    await page.waitForSelector('.subtitle-area', { timeout: 3_000 });

    const areaCount = await page.locator('.subtitle-area').count();

    expect(areaCount).toBe(2);
  });

  test('empty cue list clears visible .subtitle-area nodes', async ({ page }) => {
    await loadFixture(page);

    // Show a cue.
    await page.evaluate(() => {
      (window as any).player.emit('subtitleCue', {
        cues: [{
          text: 'Temp cue',
          line: undefined,
        }],
      });
    });

    await page.waitForSelector('.subtitle-area', { timeout: 3_000 });

    // Clear.
    await page.evaluate(() => {
      (window as any).player.emit('subtitleCue', { cues: [] });
    });

    // The plugin pools nodes — it hides them rather than removing them.
    // Wait until no visible area has non-empty text.
    await page.waitForFunction(() => {
      const areas = document.querySelectorAll('.subtitle-area');

      for (let i = 0; i < areas.length; i++) {
        const el = areas[i] as HTMLElement;
        const hidden = el.hidden ||
          el.style.display === 'none' ||
          el.style.visibility === 'hidden';
        const hasText = (el.textContent?.trim().length ?? 0) > 0;

        if (!hidden && hasText)
          return false;
      }

      return true;
    }, { timeout: 3_000 });

    const visibleWithText = await page.evaluate(() => {
      const areas = document.querySelectorAll('.subtitle-area');
      let count = 0;

      for (let i = 0; i < areas.length; i++) {
        const el = areas[i] as HTMLElement;
        const hidden = el.hidden ||
          el.style.display === 'none' ||
          el.style.visibility === 'hidden';
        const hasText = (el.textContent?.trim().length ?? 0) > 0;

        if (!hidden && hasText) {
          count++;
        }
      }

      return count;
    });

    expect(visibleWithText).toBe(0);
  });
});

async function serveWorker(page: import('@playwright/test').Page) {
  const local = createRequire(import.meta.url);

  await page.route('**/libass-worker/*', async (route) => {
    const file = new URL(route.request().url()).pathname.split('/').pop();

    if (!file || !/^[a-z0-9.-]+$/iu.test(file))
      return route.abort();

    await route.fulfill({
      path: local.resolve(`@nomercy-entertainment/nomercy-libass/worker/${file}`),
      ...(file.endsWith('.wasm')
        ? { contentType: 'application/wasm' }
        : {}),
    });
  });
}

async function setupLibass(page: import('@playwright/test').Page, synchronizedVideo: boolean) {
  await serveWorker(page);
  const errors: string[] = [];

  page.on('pageerror', (error) =>
    errors.push(error.message));

  await page.goto('/e2e/fixture-full.html');
  await page.waitForFunction(() => Reflect.get(window, '__playerReady'));

  await page.evaluate(async (sync) => {
    const host = window as Window & { player: NMVideoPlayer; AssSubtitlesPlugin: typeof AssSubtitlesPlugin };

    host.player.addPlugin(host.AssSubtitlesPlugin, {
      workerUrl: '/libass-worker/renderer.js',
      engine: { synchronizedVideo: sync },
    });

    host.player.setup({
      playlist: [{
        id: 'episode',
        file: '/e2e/media/sample.mp4',
      }],
      muted: true,
      autoPlay: true,
    });

    await host.player.ready();
  }, synchronizedVideo);

  await page.waitForFunction(() => (document.querySelector('video')?.readyState ?? 0) >= 2);

  return errors;
}

test('pairs the playing frame and cue through pause, resume and a backwards seek', async ({ page }) => {
  await checkTiming(page, false);
});

test('keeps painting timed cues when the decoder stops delivering callbacks', async ({ page }) => {
  await page.addInitScript(() => {
    const nativeCallback = HTMLVideoElement.prototype.requestVideoFrameCallback;

    // Advertise the API but deliver no frames on ports without a native callback.
    // The test still reads the actual decoded picture and ASS pixels during playback.
    if (typeof nativeCallback !== 'function') {
      let handle = 0;

      HTMLVideoElement.prototype.requestVideoFrameCallback = () => ++handle;
      HTMLVideoElement.prototype.cancelVideoFrameCallback = () => {};

      return;
    }

    HTMLVideoElement.prototype.requestVideoFrameCallback = function (callback) {
      return nativeCallback.call(this, (now, metadata) => {
        if (this.paused) {
          callback(now, metadata);
        } else {
          this.requestVideoFrameCallback(callback);
        }
      });
    };
  });

  await checkTiming(page, true);
});

async function checkTiming(page: import('@playwright/test').Page, missedCallbacks: boolean) {
  const errors = await setupLibass(page, true);
  // A red then green box in the centre of the video test pattern.
  const text = [
    '[Script Info]',
    'ScriptType: v4.00+',
    'PlayResX: 320',
    'PlayResY: 180',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
    'Dialogue: 0,0:00:00.00,0:00:01.50,Default,,0,0,0,,{\\an7\\pos(140,80)\\bord0\\shad0\\1c&H0000FF&\\p1}m 0 0 l 40 0 40 20 0 20',
    'Dialogue: 0,0:00:01.50,0:00:03.00,Default,,0,0,0,,{\\an7\\pos(140,80)\\bord0\\shad0\\1c&H00FF00&\\p1}m 0 0 l 40 0 40 20 0 20',
  ].join('\n');

  await page.route('**/timing.ass', (route) =>
    route.fulfill({
      contentType: 'text/plain',
      body: text,
    }));

  await page.evaluate(async () => {
    const host = window as Window & { player: NMVideoPlayer; AssSubtitlesPlugin: typeof AssSubtitlesPlugin };
    const video = host.player.videoElement;

    video.pause();
    video.currentTime = 0.8;
    await host.player.getPlugin(host.AssSubtitlesPlugin)!.subtitle(new URL('/timing.ass', location.href).href);
  });

  // Without VideoFrame the native video supplies the picture underneath
  // the transparent ASS overlay. Sample that picture and the cue together.
  const nativeVideo = await page.evaluate(() => typeof VideoFrame === 'undefined');
  const visible = nativeVideo
    ? 'video, .nomercy-libass-box'
    : '.nomercy-libass-box';

  await page.addStyleTag({ content: `body * { visibility: hidden !important } ${visible} { visibility: visible !important }` });
  const canvas = page.locator('.nomercy-libass-box');

  const pixels = async () => {
    const png = await canvas.screenshot({ animations: 'disabled' });

    return page.evaluate(async (data) => {
      const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
      const temp = document.createElement('canvas');

      temp.width = 320;
      temp.height = 180;
      const ctx = temp.getContext('2d')!;

      ctx.drawImage(bitmap, 0, 0, 320, 180);
      bitmap.close();
      const colour = (x: number) => Array.from(ctx.getImageData(x, 90, 1, 1).data.slice(0, 3), (v) =>
        v > 200
          ? 1
          : 0);

      // The magenta bar belongs to the underlying video. The centre is the ASS box.
      return [colour(100), colour(160)];
    }, png.toString('base64'));
  };

  const first = [[1, 0, 1], [1, 0, 0]];

  await expect.poll(pixels).toEqual(first);
  await page.evaluate(() => document.querySelector('video')!.play());
  await page.waitForFunction(() => document.querySelector('video')!.currentTime > 1.8);

  if (missedCallbacks) {
    // A redraw after pause would hide a stalled presentation clock.
    await expect.poll(pixels, { timeout: 1000 }).toEqual([[1, 0, 1], [0, 1, 0]]);
  }

  await page.evaluate(() => document.querySelector('video')!.pause());
  await expect.poll(pixels).toEqual([[1, 0, 1], [0, 1, 0]]);
  // At 15 fps the picture at 1.500 s started at 1.467 s. The green
  // cue must first be visible on the following picture at 1.533 s.
  await page.evaluate(() => { document.querySelector('video')!.currentTime = 1.5; });
  await expect.poll(pixels).toEqual(first);
  await page.evaluate(() => { document.querySelector('video')!.currentTime = 1.54; });
  await expect.poll(pixels).toEqual([[1, 0, 1], [0, 1, 0]]);
  await page.evaluate(() => { document.querySelector('video')!.currentTime = 0.5; });
  await expect.poll(pixels).toEqual(first);
  await page.evaluate(() => (Reflect.get(window, 'player') as NMVideoPlayer).dispose());
  expect(errors).toEqual([]);
}

test('hides controls immediately during ASS playback and restores transitions on track removal', async ({ page }) => {
  const errors = await setupLibass(page, true);
  const bars = page.locator('#player .top-bar, #player .bottom-bar');
  const durations = () => bars.evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).transitionDuration));
  const activity = (active: boolean) => page.evaluate((active) => {
    const host = window as Window & { player: NMVideoPlayer };

    host.player.emit('activity', { active });
  }, active);

  await activity(false);
  await expect(page.locator('#player')).toHaveClass(/\binactive\b/u);
  await expect(bars).toHaveCount(2);
  const initial = await durations();

  expect(initial.every((value) => value !== '0s')).toBe(true);

  await page.evaluate(async () => {
    const host = window as Window & { player: NMVideoPlayer; AssSubtitlesPlugin: typeof AssSubtitlesPlugin };

    await host.player.getPlugin(host.AssSubtitlesPlugin)!.subtitle(new URL('/e2e/media/sample.ass', location.href).href);
  });

  await expect(page.locator('.nomercy-libass-box')).toBeVisible();
  await activity(false);
  await expect.poll(durations).toEqual(['0s', '0s']);
  await expect(bars.first()).toHaveCSS('opacity', '0');
  await expect(bars.last()).toHaveCSS('opacity', '0');
  await activity(true);
  await expect.poll(durations).toEqual(initial);
  await expect(bars.last()).toHaveCSS('opacity', '1');

  await page.evaluate(async () => {
    const host = window as Window & { player: NMVideoPlayer; AssSubtitlesPlugin: typeof AssSubtitlesPlugin };

    await host.player.getPlugin(host.AssSubtitlesPlugin)!.subtitle(null);
  });

  await activity(false);
  await expect.poll(durations).toEqual(initial);
  expect(errors).toEqual([]);
  await page.evaluate(() => (Reflect.get(window, 'player') as NMVideoPlayer).dispose());
});

test('AssSubtitlesPlugin loads the packaged worker, renders ASS and clears on off', async ({ page }) => {
  const errors = await setupLibass(page, false);
  const loaded = await page.evaluate(async () => {
    const host = window as Window & { player: NMVideoPlayer; AssSubtitlesPlugin: typeof AssSubtitlesPlugin };
    const plugin = host.player.getPlugin(host.AssSubtitlesPlugin)!;

    host.player.videoElement.pause();
    host.player.videoElement.currentTime = 0.5;
    await plugin.subtitle(new URL('/e2e/media/sample.ass', location.href).href);

    return plugin.renderer()?.state();
  });

  expect(loaded).toBe('ready');
  await expect(page.locator('.nomercy-libass-box')).toBeVisible();

  await page.waitForFunction(() => {
    const host = window as Window & { player: NMVideoPlayer; AssSubtitlesPlugin: typeof AssSubtitlesPlugin };

    return (host.player.getPlugin(host.AssSubtitlesPlugin)?.renderer()
      ?.stats().frames ?? 0) > 0;
  });

  // Compare just the overlay against the same background in both screenshots.
  await page.addStyleTag({ content: 'body * { visibility: hidden !important } .nomercy-libass-box { visibility: visible !important }' });
  const canvas = page.locator('.nomercy-libass-box');
  const visible = await canvas.screenshot({ animations: 'disabled' });

  await page.evaluate(async () => {
    const host = window as Window & { player: NMVideoPlayer; AssSubtitlesPlugin: typeof AssSubtitlesPlugin };

    await host.player.getPlugin(host.AssSubtitlesPlugin)!.subtitle(null);
  });

  const cleared = await canvas.screenshot({ animations: 'disabled' });

  expect(visible.equals(cleared)).toBe(false);

  await page.evaluate(async () => {
    const player: NMVideoPlayer = Reflect.get(window, 'player');

    await player.dispose();
  });

  await expect(page.locator('.nomercy-libass-box')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('carried selection paints the second ASS track and off stays off on the third episode', async ({ page }) => {
  await serveWorker(page);
  const requests: string[] = [];

  page.on('request', (request) => {
    const url = new URL(request.url());

    if (url.pathname.endsWith('.ass')) {
      requests.push(url.search);
    }
  });

  await page.goto('/e2e/fixture-full.html');
  await page.waitForFunction(() => Reflect.get(window, '__playerReady'));

  await page.evaluate(async () => {
    const host = window as Window & { player: NMVideoPlayer; AssSubtitlesPlugin: typeof AssSubtitlesPlugin };

    host.player.addPlugin(host.AssSubtitlesPlugin, { workerUrl: '/libass-worker/renderer.js' });
    const playlist = ['one', 'two', 'three'].map((id) => ({
      id,
      title: id,
      file: new URL(`/e2e/media/sample.mp4?${id}`, location.href).href,
      subtitles: [{
        id: 'en',
        language: 'en',
        label: 'English',
        url: new URL(`/e2e/media/sample.ass?${id}`, location.href).href,
      }],
    }));

    host.player.setup({
      playlist,
      muted: true,
      autoPlay: true,
    });

    await host.player.ready();
  });

  await page.waitForFunction(() => (document.querySelector('video')?.readyState ?? 0) >= 2);

  await page.evaluate(async () => {
    const player: NMVideoPlayer = Reflect.get(window, 'player');

    player.videoElement.pause();
    await player.subtitle(0);
  });

  const waitForTrack = async (id: string) => {
    await page.waitForFunction((id) => {
      const host = window as Window & { player: NMVideoPlayer; AssSubtitlesPlugin: typeof AssSubtitlesPlugin };
      const plugin = host.player.getPlugin(host.AssSubtitlesPlugin)!;

      return plugin.subtitle()?.endsWith(`?${id}`) && (plugin.renderer()?.stats().frames ?? 0) > 0;
    }, id, { timeout: 5000 });
  };

  await waitForTrack('one');

  await page.evaluate(() => {
    const player: NMVideoPlayer = Reflect.get(window, 'player');

    player.item(1);
  });

  await waitForTrack('two');

  await page.evaluate(async () => {
    const player: NMVideoPlayer = Reflect.get(window, 'player');

    await player.subtitle(null);
    player.item(2);
  });

  await page.waitForFunction(() => (document.querySelector('video')?.currentSrc ?? '').endsWith('?three'));
  await expect(page.locator('.nomercy-libass-box')).toHaveCount(0);
  expect(requests).toEqual(['?one', '?two']);

  await page.evaluate(async () => {
    const player: NMVideoPlayer = Reflect.get(window, 'player');

    await player.dispose();
  });
});

test('uses the media clock without frame callbacks after pause and backwards seek', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLVideoElement.prototype, 'requestVideoFrameCallback', { value: undefined });
  });

  const errors = await setupLibass(page, true);

  await page.evaluate(async () => {
    const host = window as Window & { player: NMVideoPlayer; AssSubtitlesPlugin: typeof AssSubtitlesPlugin };
    const video = host.player.videoElement;

    video.pause();
    video.currentTime = 0.4;
    await host.player.getPlugin(host.AssSubtitlesPlugin)!.subtitle(new URL('/e2e/media/sample.ass', location.href).href);
  });

  await page.addStyleTag({ content: 'body * { visibility: hidden !important } .nomercy-libass-box { visibility: visible !important }' });
  const canvas = page.locator('.nomercy-libass-box');

  await page.waitForFunction(() => {
    const host = window as Window & { player: NMVideoPlayer; AssSubtitlesPlugin: typeof AssSubtitlesPlugin };

    return !host.player.videoElement.seeking && (host.player.getPlugin(host.AssSubtitlesPlugin)?.renderer()
      ?.stats().frames ?? 0) > 0;
  });

  const snapshot = () => canvas.screenshot({ animations: 'disabled' });
  const first = await snapshot();

  await page.evaluate(() => document.querySelector('video')!.play());
  await page.waitForFunction(() => document.querySelector('video')!.currentTime > 1.8);

  await page.evaluate(() => document.querySelector('video')!.pause());
  await expect.poll(async () => (await snapshot()).equals(first)).toBe(false);
  const second = await snapshot();

  await page.evaluate(() => { document.querySelector('video')!.currentTime = 0.4; });
  await expect.poll(async () => (await snapshot()).equals(first)).toBe(true);

  await page.evaluate(async () => {
    const host = window as Window & { player: NMVideoPlayer; AssSubtitlesPlugin: typeof AssSubtitlesPlugin };

    await host.player.getPlugin(host.AssSubtitlesPlugin)!.subtitle(null);
  });

  const empty = await snapshot();

  expect(empty.equals(first)).toBe(false);
  expect(empty.equals(second)).toBe(false);
  expect(errors).toEqual([]);
  await page.evaluate(() => (Reflect.get(window, 'player') as NMVideoPlayer).dispose());
});
