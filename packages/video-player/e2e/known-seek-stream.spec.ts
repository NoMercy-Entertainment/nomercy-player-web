import type { Page, Route } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { openPlayer } from './hls-line';

const folder = '/e2e/media/ep1/v0';
const movie = `${folder}/index.m3u8`;

test.beforeEach(async ({ page }) => {
  await openPlayer(page);
});

async function play(page: Page, url = movie) {
  await page.evaluate((source) => {
    window.player.playNow([{
      id: 'movie',
      url: source,
    }]);
  }, url);
}

async function seek(page: Page, seconds: number) {
  await page.evaluate((target) => window.player.time(target), seconds);
}

async function pauseAtStart(page: Page) {
  await page.waitForFunction(() => window.player.time() > 0);
  await page.evaluate(() => window.player.pause());
}

async function waitForLanding(page: Page, second: number) {
  await page.waitForFunction((target) => {
    const video = window.player.videoElement;

    return video && !video.seeking && Math.abs(video.currentTime - target) < 0.25;
  }, second);
}

async function holdSecondPiece(page: Page, url = movie) {
  const pending: Route[] = [];

  await page.route('**/seg_001.ts', (route) => {
    pending.push(route);
  });

  await play(page, url);
  await pauseAtStart(page);

  // Startup can cancel its first request and replace it before the first frame.
  const active = () => pending.find((route) => !route.request().failure());

  await expect.poll(active).toBeDefined();
  const route = active();

  if (!route)
    throw new Error('The second segment is no longer in flight');

  expect(await page.evaluate(() => window.player.buffered())).toBeLessThan(5);

  return route;
}

// seek/abandon-old
test('a long jump cancels the obsolete segment and loads the target', async ({ page }) => {
  const held = await holdSecondPiece(page);
  const target = page.waitForResponse('**/seg_005.ts');

  await seek(page, 22);
  expect((await target).ok()).toBe(true);
  await waitForLanding(page, 22);
  await expect.poll(() => held.request().failure()?.errorText).toContain('ABORTED');
});

// seek/within-buffer
test('a jump inside the buffer keeps the next download useful', async ({ page }) => {
  const held = await holdSecondPiece(page);
  const request = held.request();

  await seek(page, 2);
  await waitForLanding(page, 2);
  await held.continue();
  expect((await request.response())?.ok()).toBe(true);
  await page.waitForFunction(() => (window.player.videoElement?.buffered.end(0) ?? 0) > 6);
  expect(await page.evaluate(() => window.player.time())).toBeCloseTo(2, 1);
});

async function loadedMovie(page: Page) {
  await play(page);

  await page.waitForFunction(() => {
    const video = window.player.videoElement;

    return video && video.buffered.length === 1 && video.buffered.end(0) >= 23.9;
  });
}

// seek/finish
test('jumping past the end stops playback and announces the end once', async ({ page }) => {
  await loadedMovie(page);

  await page.evaluate(() => {
    window.player.on('ended', () =>
      performance.mark('movie-ended'));
  });

  await seek(page, 30);
  await page.waitForFunction(() => performance.getEntriesByName('movie-ended').length > 0);

  const result = await page.evaluate(() => ({
    events: performance.getEntriesByName('movie-ended').length,
    paused: window.player.videoElement?.paused,
    ended: window.player.videoElement?.ended,
  }));

  expect(result).toEqual({
    events: 1,
    paused: true,
    ended: true,
  });
});

// seek/to-end
test('seeking to a buffered end downloads the final segment only once', async ({ page }) => {
  const requests: string[] = [];

  page.on('request', (request) => {
    if (request.url().endsWith('seg_005.ts')) {
      requests.push(request.url());
    }
  });

  await loadedMovie(page);
  await page.evaluate(() => window.player.time(window.player.duration()));
  await page.waitForFunction(() => window.player.videoElement?.ended);
  expect(requests).toHaveLength(1);
});

// seek/after-end
test('seeking back from the end loads a missing segment for replay', async ({ page }) => {
  await holdSecondPiece(page);
  await seek(page, 23.5);
  await waitForLanding(page, 23.5);
  await page.evaluate(() => window.player.play());
  await page.waitForFunction(() => window.player.videoElement?.ended);
  const replay = page.waitForResponse('**/seg_002.ts');

  await seek(page, 9);
  expect((await replay).ok()).toBe(true);
  await page.evaluate(() => window.player.play());
  await page.waitForFunction(() => window.player.time() > 9.2 && window.player.time() < 12);
  expect(await page.evaluate(() => window.player.playState())).toBe('playing');
});

async function serveList(page: Page, path: string, lines: string[]) {
  await page.route(`**${path}`, (route) =>
    route.fulfill({
      contentType: 'application/vnd.apple.mpegurl',
      body: lines.join('\n'),
    }));
}

async function sharedList(page: Page, path: string, offset: number, length: number) {
  await serveList(page, path, [
    '#EXTM3U',
    '#EXT-X-VERSION:4',
    '#EXT-X-TARGETDURATION:4',
    ...[0, 1, 2, 3].flatMap((index) => ['#EXTINF:4,', `seg_00${index}.ts`]),
    '#EXTINF:4,',
    `#EXT-X-BYTERANGE:${offset}@0`,
    'shared.ts',
    '#EXTINF:4,',
    `#EXT-X-BYTERANGE:${length}@${offset}`,
    'shared.ts',
    '#EXT-X-ENDLIST',
  ]);
}

// seek/range
test('a jump into shared media requests the bytes of the target segment', async ({ page }) => {
  const part = await page.request.get(`${folder}/seg_005.ts`);
  const body = await part.body();
  const previous = await page.request.get(`${folder}/seg_004.ts`);
  const offset = (await previous.body()).length;
  const path = `${folder}/ranges.m3u8`;
  const total = offset + body.length;
  const ranges: string[] = [];

  await sharedList(page, path, offset, body.length);

  await page.route('**/shared.ts', async (route) => {
    ranges.push(await route.request().headerValue('range') ?? '');

    await route.fulfill({
      status: 206,
      contentType: 'video/mp2t',
      headers: { 'Content-Range': `bytes ${offset}-${total - 1}/${total}` },
      body,
    });
  });

  await holdSecondPiece(page, path);
  await seek(page, 22);
  await waitForLanding(page, 22);
  expect(ranges).toContain(`bytes=${offset}-${total - 1}`);
});

async function liveVersions(page: Page) {
  for (const variant of [0, 1]) {
    const sequence = variant === 0
      ? 100
      : 700;

    await serveList(page, `/e2e/media/ep1/v${variant}/index.m3u8`, [
      '#EXTM3U',
      '#EXT-X-VERSION:3',
      '#EXT-X-TARGETDURATION:4',
      `#EXT-X-MEDIA-SEQUENCE:${sequence}`,
      `#EXT-X-PROGRAM-DATE-TIME:2020-01-01T00:00:0${variant * 4}.000Z`,
      ...[0, 1, 2, 3, 4, 5].slice(variant).flatMap((index) => [
        '#EXTINF:4,',
        `seg_00${index}.ts`,
      ]),
    ]);
  }
}

// seek/calendar-alignment
test('a quality change keeps program time across different segment numbers', async ({ page }) => {
  await liveVersions(page);
  await play(page, '/e2e/media/ep1/master.m3u8');
  await page.waitForFunction(() => window.player.videoElement?.videoHeight);
  await page.evaluate(() => window.player.pause());
  const height = await page.evaluate(() => window.player.videoElement?.videoHeight);
  const target = height === 180
    ? 1
    : 0;
  const seconds = target === 1
    ? 9
    : 5;

  await page.evaluate((level) => window.player.quality(level), target);
  await seek(page, seconds);
  await waitForLanding(page, seconds);
  const picture = await page.evaluate(() => {
    const backend = window.player.backend();
    const stream = 'hlsInstance' in backend && backend.hlsInstance;

    if (!stream || typeof stream !== 'object' || !('playingDate' in stream))
      throw new Error('Missing program clock');

    const date = stream.playingDate;

    if (!(date instanceof Date))
      throw new TypeError('Missing program date');

    return {
      date: date.getTime(),
      height: backend.mediaElement().videoHeight,
    };
  });

  expect(picture.height).toBe([180, 360][target]);
  expect(Math.abs(picture.date - Date.parse('2020-01-01T00:00:09Z'))).toBeLessThan(250);
});

// seek/last-wins seek/latest-before-ready
test('only the final startup seek lands when metadata arrives', async ({ page }) => {
  const path = '/e2e/media/sample.mp4';
  const pending: Route[] = [];

  await page.route(`**${path}`, (route) => {
    pending.push(route);
  });

  await play(page, path);
  await expect.poll(() => pending.length).toBeGreaterThan(0);

  const state = await page.evaluate(async () => {
    const { player } = window;
    const video = player.backend().mediaElement();

    video.addEventListener('seeked', () => {
      performance.mark('landed', { detail: video.currentTime });
    });

    await player.time(1);
    await player.time(2);
    await player.time(0.5);

    return video.readyState;
  });

  expect(state).toBe(0);

  for (const route of pending) {
    if (!route.request().failure()) {
      await route.continue();
    }
  }

  await page.unroute(`**${path}`);
  await page.waitForFunction(() => window.player.videoElement?.readyState === 4);
  await page.evaluate(() => window.player.pause());
  const landings = await page.evaluate(() =>
    performance.getEntriesByName('landed').map((entry) => {
      if (!(entry instanceof PerformanceMark))
        throw new TypeError('Missing seek mark');

      return entry.detail;
    }));

  expect(landings).toEqual([expect.closeTo(0.5, 1)]);
});
