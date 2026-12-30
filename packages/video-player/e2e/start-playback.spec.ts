import type { Page } from '@playwright/test';
import type { AssSubtitlesPlugin } from '../src/plugins/ass-subtitles';
import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    AssSubtitlesPlugin: typeof AssSubtitlesPlugin;
    __log: Array<{
      name: string;
      at: number;
      item?: string;
    }>;
  }
}

async function start(page: Page, autoPlay: boolean, captions = false) {
  await page.goto('/e2e/fixture-full.html');
  await page.waitForFunction(() => window.__playerReady);

  await page.evaluate(({ autoPlay, captions }) => {
    const { player } = window;

    if (captions) {
      player.addPlugin(window.AssSubtitlesPlugin, {
        workerUrl: '/node_modules/@nomercy-entertainment/nomercy-libass/dist/worker/renderer.js',
      });
    }

    player.setup({
      muted: autoPlay,
      autoPlay,
      playlist: [{
        id: 'episode',
        url: '/e2e/media/stream.m3u8',
        fonts: captions
          ? [{ file: '/slow.ttf' }]
          : [],
      }],
    });
  }, {
    autoPlay,
    captions,
  });
}

async function firstPicture(page: Page) {
  await page.waitForFunction(() => {
    const video = window.player.videoElement;

    if (!video)
      return false;

    return video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth > 0;
  });

  return page.evaluate(() => {
    const video = window.player.videoElement;

    if (!video)
      throw new Error('Missing first picture');

    return {
      paused: video.paused,
      position: video.currentTime,
      frames: video.getVideoPlaybackQuality().totalVideoFrames,
    };
  });
}

// line-start/start-first-item-not-primed
test('Setup shows the first frame in silence with autoplay off', async ({ page }) => {
  await start(page, false);
  const picture = await firstPicture(page);

  expect(picture.paused).toBe(true);
  expect(picture.position).toBe(0);
  expect(picture.frames).toBeGreaterThan(0);
});

// line-start/start-no-load-issued
test('Chromium autoplay requests the HLS playlist and its media', async ({ page }) => {
  const requests: string[] = [];

  page.on('request', (request) => {
    const url = new URL(request.url());

    requests.push(url.pathname);
  });

  await start(page, true);
  await page.waitForFunction(() => window.player.time() > 0);

  expect(requests).toContain('/e2e/media/stream.m3u8');
  expect(requests).toContain('/e2e/media/seg_000.ts');
});

// line-start/start-fonts-before-video
test('The first segment plays while an ASS font is pending', async ({ page }) => {
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });

  await page.route('**/slow.ttf', async (route) => {
    await pending;
    await route.abort();
  });

  try {
    const font = page.waitForRequest('**/slow.ttf');
    const segment = page.waitForResponse('**/seg_000.ts');

    await start(page, true, true);

    await page.evaluate(async () => {
      const { player, AssSubtitlesPlugin } = window;

      await player.ready();
      const plugin = player.getPlugin(AssSubtitlesPlugin);
      const url = new URL('/e2e/media/sample.ass', location.href);

      if (!plugin)
        throw new Error('Missing ASS plugin');

      void plugin.fonts([new URL('/slow.ttf', location.href).href]);
      void plugin.subtitle(url.href);
    });

    await font;
    expect((await segment).ok()).toBe(true);
    await page.waitForFunction(() => window.player.time() > 0);
    const picture = await firstPicture(page);

    expect(picture.frames).toBeGreaterThan(0);
  } finally {
    release();
  }
});

async function playEpisodes(page: Page) {
  await page.addInitScript(() => performance.setResourceTimingBufferSize(2000));
  await page.goto('/e2e/warmup-fixture.html?lead=10');
  await page.waitForFunction(() => window.__playerReady && window.player.time() > 0);
  await page.evaluate(() => window.player.time(11));
}

// sound-queue/end-next-not-prepared-without-autoskip
test('With no auto-skip plugin the next segment arrives before the end', async ({ page }) => {
  const next = page.waitForResponse('**/ep2/*/seg_000.ts');

  await playEpisodes(page);
  expect((await next).ok()).toBe(true);
  const current = await page.evaluate(() => window.player.item()?.id);

  expect(current).toBe('ep1');
});

// system-setup/preroll-without-credits
test('Without credits the next picture starts from prepared media', async ({ page }) => {
  await playEpisodes(page);

  await page.waitForFunction(() => {
    const { player } = window;

    const playing = window.__log.some((entry) => entry.item === 'ep2' && entry.name === 'playing');

    return playing && player.time() > 0;
  });

  const result = await page.evaluate(() => {
    const end = window.__log.find((entry) => entry.name === 'ended');
    const next = window.__log.find((entry) => entry.item === 'ep2' && entry.name === 'playing');

    if (!end || !next)
      throw new Error('Missing episode transition');

    const prepared = performance.getEntriesByType('resource').some((entry) =>
      entry.name.includes('/ep2/') && entry.name.endsWith('.ts') && (entry.startTime + entry.duration) < end.at);

    return {
      prepared,
      delay: next.at - end.at,
    };
  });

  expect(result.prepared).toBe(true);
  expect(result.delay).toBeLessThan(150);
});

// line-start/transport-play-does-nothing-unknown
test('Play on a loaded title advances the picture', async ({ page }) => {
  await start(page, false);
  const picture = await firstPicture(page);

  expect(picture.paused).toBe(true);

  await page.evaluate(async () => {
    const { player } = window;

    await player.mute();
    await player.play();
  });

  await page.waitForFunction(() => window.player.time() > 0.2);
  const playing = await firstPicture(page);

  expect(playing.paused).toBe(false);
  expect(playing.frames).toBeGreaterThan(picture.frames);
});

// line-start/state-stall-read-as-pause
test('A wait keeps the duration and shows buffering while playing', async ({ page }) => {
  await start(page, true);
  await page.waitForFunction(() => window.player.time() > 0);
  const stall = await page.evaluate(() => {
    const { player } = window;
    const before = player.duration();

    player.videoElement?.dispatchEvent(new Event('waiting'));

    return {
      before,
      after: player.duration(),
      state: player.playState(),
      buffering: document.getElementById('player')?.classList.contains('buffering'),
    };
  });

  expect(stall.before).toBeGreaterThan(0);
  expect(stall.after).toBe(stall.before);
  expect(stall.state).toBe('playing');
  expect(stall.buffering).toBe(true);
});
