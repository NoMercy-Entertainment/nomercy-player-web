import type { RecoveryLimits } from '@nomercy-entertainment/nomercy-video-player';
import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';
import {
  FILM,
  JUMP,
  LONG_FILM,
  MIDDLE,
  TARGET,
  test,
} from './filmServer';
import { playToHeight, servePlaylists } from './hls-line';

interface Evidence {
  start: number;
  failedAt: number;
  warnedAt: number;
  errors: string[];
  failures: string[];
  warnings: string[];
  playing: number;
}

declare global {
  interface Window {
    evidence: Evidence;
  }
}

const SHORT = {
  silentPieceSeconds: 3,
  noLineSeconds: 9,
} as const satisfies Partial<RecoveryLimits>;
const NETWORK = 'network_unreachable';
const SLOW = 'line_too_slow';

function observe(): void {
  const { player } = window;

  window.evidence = {
    start: performance.now(),
    failedAt: 0,
    warnedAt: 0,
    errors: [],
    failures: [],
    warnings: [],
    playing: 0,
  };

  const { evidence } = window;

  player.on('error', ({ error }) =>
    evidence.errors.push(String(error.reason)));

  player.on('itemFailed', ({ item, error }) => {
    evidence.failedAt = performance.now() - evidence.start;
    evidence.failures.push(`${item.id}:${error.reason}`);
  });

  player.on('warning', ({ error }) => {
    evidence.warnedAt = performance.now() - evidence.start;
    evidence.warnings.push(String(error.reason));
  });

  player.on('playing', () => {
    evidence.playing++;
  });
}

async function start(page: Page, file: string, limits: Partial<RecoveryLimits>): Promise<void> {
  await page.goto('/e2e/fixture.html?defer');
  await page.evaluate(observe);

  await page.evaluate(({ url, recoveryLimits }) => {
    window.player.setup({
      muted: true,
      autoPlay: true,
      recoveryLimits,
      playlist: [{
        id: 'film',
        url,
      }],
    });
  }, {
    url: file,
    recoveryLimits: limits,
  });
}

async function playPast(page: Page, seconds: number): Promise<void> {
  await page.waitForFunction((position) => {
    const video = window.player.videoElement;

    return video && video.currentTime > position;
  }, seconds);
}

async function aboveLowestQuality(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const video = window.player.videoElement;

    return video && video.videoHeight > 180;
  });
}

async function ended(page: Page, reason: string, timeout: number): Promise<number> {
  const read = () => page.evaluate(() => window.evidence);

  await expect.poll(read, { timeout }).toMatchObject({
    errors: [reason],
    failures: [`film:${reason}`],
  });

  await expect(page.locator('#player')).not.toHaveClass(/\b(?:loading|buffering)\b/);

  return (await read()).failedAt;
}

for (const path of [FILM, '/film.mp4']) {
  test(`a silent ${path} ends at the open request limit`, async ({ page, film }) => {
    film.faults.set(path, 'silent');
    await start(page, film.url(path), SHORT);

    await expect.poll(() => film.requests).toContain(path);

    const elapsed = await ended(page, NETWORK, 5500);

    expect(elapsed).toBeGreaterThanOrEqual(3000);
    expect(elapsed).toBeLessThan(5000);
    await expect.poll(() => film.silent.size).toBe(0);
  });
}

test('a silent piece ends playback after the buffer runs out', async ({ page, film }) => {
  film.faults.set(MIDDLE, 'silent');
  await start(page, film.url(FILM), SHORT);
  await playPast(page, 1);
  expect(film.requests).toContain(MIDDLE);

  const elapsed = await ended(page, NETWORK, 14000);

  expect(elapsed).toBeGreaterThanOrEqual(11000);
  expect(elapsed).toBeLessThan(14000);
  await expect.poll(() => film.silent.size).toBe(0);
});

test('a restarting server gets retries until the no-line limit', async ({ page, film }) => {
  await page.clock.install();
  film.faults.set(FILM, 'unavailable');
  await start(page, film.url(FILM), { noLineSeconds: 4 });

  const elapsed = await ended(page, 'server_error', 6500);

  expect(film.requests.length).toBeGreaterThan(1);
  expect(elapsed).toBeGreaterThanOrEqual(4000);
  expect(elapsed).toBeLessThan(6000);

  const attempts = film.requests.length;

  await page.clock.fastForward('02:00');

  expect(await page.evaluate(() => window.evidence)).toMatchObject({
    errors: ['server_error'],
    failures: ['film:server_error'],
  });

  expect(film.requests).toHaveLength(attempts);
});

test('a slow response warns once at five seconds and clears on playback', async ({ page, film }) => {
  film.faults.set('/1.ts', 'slow');
  await start(page, film.url(FILM), {});
  await playPast(page, 0);
  await expect.poll(() => film.requests).toContain('/1.ts');

  await page.evaluate(() => {
    window.evidence.start = 0;

    window.player.once('waiting', () => {
      window.evidence.start = performance.now();
    });
  });

  await page.waitForFunction(() => window.evidence.start > 0);
  await expect(page.locator('#player')).toHaveClass(/buffering/);

  await expect.poll(() => page.evaluate(() => window.evidence.warnings), {
    timeout: 7000,
  }).toEqual([SLOW]);

  const { warnedAt } = await page.evaluate(() => window.evidence);

  expect(warnedAt).toBeGreaterThanOrEqual(5000);
  expect(warnedAt).toBeLessThan(6000);
  film.resume();
  await playPast(page, 5);

  const result = await page.evaluate(() => window.evidence);

  expect(result.warnings).toEqual([SLOW]);
  expect(result.playing).toBeGreaterThan(1);
  expect(result.errors).toEqual([]);
  await expect(page.locator('#player')).not.toHaveClass(/buffering/);
});

for (const state of ['silent', 'disconnected']) {
  test(`a seek warns within five seconds with a ${state} server`, async ({ page, film }) => {
    await start(page, film.url(LONG_FILM), {});
    await playPast(page, 0);
    film.disconnected = state === 'disconnected';
    film.faults.set(TARGET, 'silent');

    const end = await page.evaluate((place) => {
      const { player, evidence } = window;
      const video = player.videoElement;

      if (!video) {
        throw new Error('No video to seek');
      }

      const { buffered } = video;
      const loaded = buffered.end(buffered.length - 1);

      evidence.start = performance.now();
      void player.time(place);

      return loaded;
    }, JUMP);

    expect(end).toBeLessThan(JUMP);
    await expect.poll(() => film.requests).toContain(TARGET);

    await expect.poll(() => page.evaluate(() => window.evidence.warnings), {
      timeout: 6000,
    }).toEqual([NETWORK]);

    const result = await page.evaluate(() => window.evidence);

    expect(result.warnedAt).toBeLessThanOrEqual(5000);
    expect(result.errors).toEqual([]);
  });
}

test('a viewer selects one of three qualities and returns to automatic', async ({
  page,
  baseURL,
}) => {
  const master = '/e2e/media/quality.m3u8';

  await servePlaylists(page, master, [
    '#EXTM3U',
    '#EXT-X-STREAM-INF:BANDWIDTH=400000,RESOLUTION=320x180',
    'ep1/v0/quality.m3u8',
    '#EXT-X-STREAM-INF:BANDWIDTH=1200000,RESOLUTION=640x360',
    'ep1/v1/quality.m3u8',
    '#EXT-X-STREAM-INF:BANDWIDTH=8000000,RESOLUTION=1920x1080',
    'long/index.m3u8',
  ], '**/ep1/*/quality.m3u8');

  await start(page, new URL(master, baseURL).href, {});
  await playPast(page, 0);
  await aboveLowestQuality(page);

  const heights = await page.evaluate(() => {
    const { player } = window;
    const levels = player.qualityLevels();

    player.quality(0);

    return levels.map((level) => level.height);
  });

  expect(heights).toEqual([180, 360, 1080]);
  await playToHeight(page, 180);
  expect(await page.evaluate(() => window.player.quality())).toMatchObject({ index: 0 });
  await page.evaluate(() => window.player.quality('auto'));
  expect(await page.evaluate(() => window.player.quality())).toBe('auto');
  await aboveLowestQuality(page);
  expect(await page.evaluate(() => window.evidence.errors)).toEqual([]);
});
