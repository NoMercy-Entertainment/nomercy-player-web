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

async function pickDuringSetup(page: Page) {
  await page.goto('/e2e/fixture.html?defer');

  await page.evaluate(async () => {
    const { player } = window;

    window.__log = [];

    player.on('ready', () =>
      window.__log.push({
        name: 'ready',
        at: performance.now(),
      }));

    player.on('beforeLoad', ({ data }) =>
      window.__log.push({
        name: `load ${data.item.id}`,
        at: performance.now(),
      }));

    player.setup({
      muted: true,
      autoPlay: false,
      playlist: [
        {
          id: 'one',
          url: '/e2e/media/stream.m3u8',
        },
        {
          id: 'two',
          url: '/e2e/media/sample.mp4',
        },
      ],
    });

    player.item('two', { autoplay: false });
    await player.togglePlayback();
  });
}

// start/early-commands
test('An early pick and play toggle open the chosen movie after ready', async ({ page }) => {
  await pickDuringSetup(page);
  await page.waitForFunction(() => window.player.time() > 0);
  const events = await page.evaluate(() => window.__log.map(({ name }) => name));

  expect(events).toEqual(['ready', 'load two']);
  expect(await page.evaluate(() => window.player.item()?.id)).toBe('two');
});

// line-start/start-first-item-not-primed
test('Setup shows the first frame in silence with autoplay off', async ({ page }) => {
  await start(page, false);
  const picture = await firstPicture(page);

  expect(picture.paused).toBe(true);
  expect(picture.position).toBe(0);
  expect(picture.frames).toBeGreaterThan(0);
});

// line-start/start-no-load-issued, start/muted, start/autoplay
test('Muted autoplay advances HLS pictures without a second play request', async ({ page }) => {
  const requests: string[] = [];

  page.on('request', (request) => {
    const url = new URL(request.url());

    requests.push(url.pathname);
  });

  await start(page, true);
  const first = await firstPicture(page);

  await page.waitForFunction((position) => window.player.time() > position + 0.2, first.position);
  const playing = await firstPicture(page);
  const muted = await page.evaluate(() => window.player.videoElement?.muted);

  expect(muted).toBe(true);
  expect(playing.paused).toBe(false);
  expect(playing.frames).toBeGreaterThan(first.frames);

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

async function playEpisodes(page: Page, lead = 10) {
  await page.addInitScript(() => performance.setResourceTimingBufferSize(2000));
  await page.goto(`/e2e/warmup-fixture.html?lead=${lead}`);
  await page.waitForFunction(() => window.__playerReady && window.player.time() > 0);
  await page.evaluate(() => window.player.time(11));
}

// start/no-preload
test('Disabling preload sends no early requests for the next episode', async ({ page }) => {
  const requests: string[] = [];

  page.on('request', (request) => {
    if (request.url().includes('/ep2/')) {
      requests.push(request.url());
    }
  });

  await playEpisodes(page, 0);
  await page.waitForFunction(() => window.player.time() > 19);
  expect(requests).toEqual([]);
  await page.evaluate(() => window.player.item('ep2'));
  await episodePlaying(page);
  expect(requests.some((url) => url.endsWith('/master.m3u8'))).toBe(true);
});

async function takeOver(page: Page, resource: 'master' | 'second segment') {
  const pattern = resource === 'master'
    ? '**/ep2/master.m3u8'
    : '**/ep2/*/seg_001.ts';
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const requests: string[] = [];

  await page.route(pattern, async (route) => {
    const request = route.request();

    if (request.method() === 'GET') {
      requests.push(request.url());
      await pending;
    }

    await route.continue();
  });

  try {
    await playEpisodes(page);
    await expect.poll(() => requests.length, { timeout: 10000 }).toBe(1);
    await page.evaluate(() => window.player.item('ep2'));
    await page.waitForFunction(() => window.player.item()?.id === 'ep2');

    if (resource === 'second segment') {
      await episodePlaying(page);
    }
  } finally {
    release();
  }

  await episodePlaying(page);

  return requests;
}

async function episodePlaying(page: Page) {
  await page.waitForFunction(() => window.__log.some((entry) =>
    entry.item === 'ep2' && entry.name === 'playing'));
}

// queue/preload-reuse
test('Selecting the next episode reuses the pending master request', async ({ page }) => {
  const requests = await takeOver(page, 'master');

  expect(requests).toHaveLength(1);
});

// queue/partial-preload
test('A partially prepared episode plays while its second segment waits', async ({ page }) => {
  const requests = await takeOver(page, 'second segment');

  // A quality change may ask for the same moment in the other version; the same file never twice.
  expect(requests).toEqual([...new Set(requests)]);
});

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
