import type { Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

const poster = '/cover.svg';
const film = '/e2e/media/sample.mp4';
const live = '/e2e/media/live.m3u8';

test.beforeEach(async ({ page }) => {
  await page.route('**/cover.svg', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: [
        '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180">',
        '<rect width="320" height="180" fill="magenta"/></svg>',
      ].join(''),
    }));

  await page.goto('/e2e/fixture-full.html');
  await page.waitForFunction(() => window.__playerReady);
});

async function load(page: Page, url = film, credentials: RequestCredentials = 'same-origin') {
  await page.evaluate(({ url, image, credentials }) => {
    window.player.setup({
      playlist: [{
        id: 'feature',
        url,
        image,
      }],
      auth: { credentials },
      muted: true,
      autoPlay: false,
    });
  }, {
    url,
    image: poster,
    credentials,
  });

  const expected = credentials === 'omit'
    ? /^blob:/
    : /cover\.svg$/;

  await expect(page.locator('video').first()).toHaveAttribute('poster', expected);
}

async function photograph(page: Page) {
  const shot = await page.locator('#player').screenshot({
    style: '.overlay, .player-message { visibility: hidden !important }',
  });

  return page.evaluateHandle(async (source) => {
    const image = new Image();

    image.src = `data:image/png;base64,${source}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    const { width, height } = image;

    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');

    if (!context)
      throw new Error('Missing picture');

    context.drawImage(image, 0, 0);

    return context;
  }, shot.toString('base64'));
}

type Photograph = Awaited<ReturnType<typeof photograph>>;

async function frameDifference(picture: Photograph) {
  return picture.evaluate((context) => {
    const { width, height } = context.canvas;
    const video = window.player.videoElement;

    if (!video)
      throw new Error('Missing video frame');

    const actual = context.getImageData(0, 0, width, height).data;
    const visibleWidth = video.videoHeight * width / height;
    const left = (video.videoWidth - visibleWidth) / 2;

    context.drawImage(video, left, 0, visibleWidth, video.videoHeight, 0, 0, width, height);
    const expected = context.getImageData(0, 0, width, height).data;
    const total = actual.reduce((sum, value, i) => sum + Math.abs(value - expected[i]!), 0);

    return total / actual.length;
  });
}

async function showsPoster(page: Page) {
  const picture = await photograph(page);

  return picture.evaluate((context) => {
    const { width, height } = context.canvas;
    const pixels = context.getImageData(0, 0, width, height).data;
    const magenta = [255, 0, 255, 255];

    return pixels.every((value, i) => value === magenta[i % 4]);
  });
}

async function seek(page: Page) {
  await page.evaluate(() => window.player.time(1));

  await page.waitForFunction(() => {
    const video = window.player.videoElement;

    return video && !video.seeking && video.currentTime === 1 && video.readyState >= 2;
  });
}

// picture/poster-hide
test('The first playing frames replace the poster', async ({ page }) => {
  await load(page);
  await expect.poll(() => showsPoster(page)).toBe(true);
  await page.evaluate(() => window.player.play());
  await page.waitForFunction(() => window.player.time() > 0);

  expect(await showsPoster(page)).toBe(false);
});

// picture/poster-seek
test('A paused seek replaces the poster with the requested frame', async ({ page }) => {
  await load(page);
  await expect.poll(() => showsPoster(page)).toBe(true);
  await seek(page);

  expect(await page.evaluate(() => window.player.videoElement?.paused)).toBe(true);
  const picture = await photograph(page);

  expect(await frameDifference(picture)).toBeLessThan(5);
});

// picture/live-poster
test('A live movie keeps its poster until playback starts', async ({ page }) => {
  await page.route('**/seg_000.ts', (route) =>
    route.fulfill({
      contentType: 'video/mp2t',
      path: fileURLToPath(new URL('./media/seg_000.ts', import.meta.url)),
    }));

  await page.route('**/live.m3u8', (route) =>
    route.fulfill({
      contentType: 'application/vnd.apple.mpegurl',
      body: [
        '#EXTM3U',
        '#EXT-X-VERSION:3',
        '#EXT-X-TARGETDURATION:3',
        '#EXT-X-MEDIA-SEQUENCE:0',
        ...Array.from({ length: 5 }).fill('#EXTINF:3.000,\nseg_000.ts\n#EXT-X-DISCONTINUITY'),
      ].join('\n'),
    }));

  await load(page, live);

  await page.waitForFunction(() => {
    const video = window.player.videoElement;

    return window.player.live() && video && video.readyState >= 2;
  });

  expect(await page.evaluate(() => window.player.videoElement?.paused)).toBe(true);
  await expect.poll(() => showsPoster(page)).toBe(true);

  await page.evaluate(() => window.player.play());
  await expect.poll(() => showsPoster(page)).toBe(false);
});

// picture/poster-auth
test('Omitting credentials keeps the session cookie off the poster request', async ({ page }) => {
  await page.context().addCookies([{
    name: 'testSession',
    value: 'sample',
    url: new URL('/', page.url()).href,
  }]);

  const cookies = await page.context().cookies(new URL(poster, page.url()).href);

  expect(cookies.map((cookie) => cookie.name)).toContain('testSession');
  const request = page.waitForRequest('**/cover.svg');

  await load(page, film, 'omit');
  const sent = await request;
  const headers = await sent.allHeaders();

  expect(headers['cookie'] ?? '').not.toContain('testSession=');
  await expect.poll(() => showsPoster(page)).toBe(true);
});

// picture/auto-height
test('A player without a fixed height uses the movie aspect ratio', async ({ page }) => {
  const player = page.locator('#player');

  await player.evaluate((element) => {
    element.style.height = 'auto';
  });

  await load(page);
  await page.waitForFunction(() => window.player.videoElement?.videoWidth === 320);

  await expect(player).toHaveCSS('height', '360px');

  await player.evaluate((element) => {
    element.style.width = '320px';
  });

  await expect(player).toHaveCSS('height', '180px');
});

async function square(page: Page, mode: 'uniform' | 'exactfit') {
  await load(page);

  await page.locator('#player').evaluate((element, mode) => {
    element.style.width = '320px';
    element.style.height = '320px';
    window.player.aspectRatio(mode);
  }, mode);

  await seek(page);

  return photograph(page);
}

// picture/fit
test('Fit centers the wide frame between equal top and bottom bars', async ({ page }) => {
  const picture = await square(page, 'uniform');
  const rows = await picture.evaluate((context) => {
    const { width, height } = context.canvas;
    const pixels = context.getImageData(0, 0, width, height).data;

    return Array.from({ length: height }, (_, y) => y).filter((y) => {
      const row = pixels.subarray(y * width * 4, (y + 1) * width * 4);

      return row.some((value, i) => i % 4 !== 3 && value > 10);
    });
  });

  expect(rows).toEqual(Array.from({ length: 180 }, (_, y) =>
    y + 70));
});

// picture/crop
test('Crop fills the square with the undistorted middle of the wide frame', async ({ page }) => {
  const picture = await square(page, 'exactfit');

  expect(await frameDifference(picture)).toBeLessThan(5);
});
