import type { Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';
import { openPlayer } from './hls-line';

const playlistType = 'application/vnd.apple.mpegurl';
const seconds = 2;

function segment(size: string, color: string, rate: string) {
  return execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    `color=${color}:s=${size}:r=12:d=${seconds}`,
    '-c:v',
    'libx264',
    '-bf',
    '0',
    '-muxrate',
    rate,
    '-f',
    'mpegts',
    'pipe:1',
  ], { timeout: 10000 });
}

async function serve(page: Page, name: string, lines: string[]) {
  await page.route(`**/${name}.m3u8`, (route) =>
    route.fulfill({
      contentType: playlistType,
      body: ['#EXTM3U', ...lines].join('\n'),
    }));
}

async function play(page: Page) {
  await page.evaluate(() => {
    window.player.playNow([{
      id: 'movie',
      url: '/movie.m3u8',
    }]);
  });

  await page.waitForFunction(() => window.player.time() > 0);
}

// Keep the real loader, adaptation and decoder. Localhost timings cannot model a slow line.
function line(bitsPerSecond: number) {
  const backend = window.player.backend();

  if (!('hls' in backend) || !backend.hls || typeof backend.hls !== 'object')
    throw new Error('Missing stream engine');

  const engine = backend.hls;

  if (!('abrController' in engine))
    throw new Error('Missing adaptive controller');

  const controller = engine.abrController;

  if (!controller || typeof controller !== 'object' || !('bwEstimator' in controller))
    throw new Error('Missing bandwidth estimator');

  const estimator = controller.bwEstimator;

  if (!estimator || typeof estimator !== 'object' || !('getEstimate' in estimator))
    throw new Error('Missing bandwidth estimate');

  estimator.getEstimate = () => bitsPerSecond;
}

async function playlists(page: Page, upgrade: boolean) {
  const highRate = upgrade
    ? 2500000
    : 450000;

  await serve(page, 'movie', [
    '#EXT-X-STREAM-INF:BANDWIDTH=150000,RESOLUTION=320x180,CODECS="avc1.640016"',
    'low.m3u8',
    `#EXT-X-STREAM-INF:BANDWIDTH=${highRate},RESOLUTION=640x360,CODECS="avc1.640016"`,
    'high.m3u8',
  ]);

  for (const name of ['low', 'high']) {
    await serve(page, name, [
      `#EXT-X-TARGETDURATION:${seconds}`,
      ...Array.from({ length: 18 }, (_, index) =>
        `#EXT-X-DISCONTINUITY\n#EXTINF:2,\n${name}${index}.ts`),
      '#EXT-X-ENDLIST',
    ]);
  }
}

async function speedUp(page: Page) {
  const end = await page.evaluate(() => {
    const ranges = window.player.videoElement?.buffered;

    return ranges?.length
      ? ranges.end(0)
      : 0;
  });

  await page.evaluate(line, end >= 10
    ? 50000000
    : 400000);

  return end;
}

async function ladder(page: Page, upgrade: boolean) {
  await openPlayer(page);
  await playlists(page, upgrade);
  const small = segment('320x180', 'blue', '0');
  const large = segment('640x360', 'red', '1600000');
  const requests: string[] = [];
  let bufferedUntil = 0;

  await page.route(/\/(low|high)\d+\.ts$/, async (route) => {
    const path = new URL(route.request().url()).pathname;

    if (upgrade && path.startsWith('/low')) {
      bufferedUntil = Math.max(bufferedUntil, await speedUp(page));
    }

    if (!upgrade) {
      const index = Number.parseInt(path.replace(/\D/g, ''), 10);

      await page.waitForFunction((start) => window.player.time() >= start - 8, index * seconds);
    }

    requests.push(path);

    return route.fulfill({
      contentType: 'video/mp2t',
      body: path.startsWith('/high')
        ? large
        : small,
    });
  });

  await play(page);

  return {
    requests,
    buffered: () => bufferedUntil,
  };
}

function picture() {
  const video = window.player.videoElement;
  const context = document.createElement('canvas').getContext('2d');

  if (!video || !context || video.seeking)
    return null;

  context.drawImage(video, 0, 0, 1, 1);
  const [red, , blue] = context.getImageData(0, 0, 1, 1).data;

  return {
    height: video.videoHeight,
    red: Number(red) > 200,
    blue: Number(blue) > 200,
  };
}

const lighter = {
  height: 180,
  red: false,
  blue: true,
};
const heavier = {
  height: 360,
  red: true,
  blue: false,
};

async function replacement(page: Page) {
  const { requests, buffered } = await ladder(page, true);

  expect(await page.evaluate(picture)).toEqual(lighter);
  await expect.poll(() => requests.some((path) => path.startsWith('/high'))).toBe(true);
  const repeated = requests.find((path) =>
    path.startsWith('/high') && requests.includes(path.replace('high', 'low')));

  if (!repeated)
    throw new Error(`No lower rendition was replaced: ${requests.join(', ')}`);

  const target = Number.parseInt(repeated.slice(5), 10) * seconds + 0.5;

  expect(target).toBeLessThan(buffered());

  return target;
}

// quality/fast-replace
test('a fast upgrade replaces pictures already in the buffer', async ({ page }) => {
  const target = await replacement(page);

  await page.waitForFunction((target) => window.player.time() >= target, target);

  expect(await page.evaluate(() => window.player.time())).toBeLessThan(target + 1);
  expect(await page.evaluate(picture)).toEqual(heavier);
});

// picture/reappend
test('seeking back into a replaced segment shows the higher picture', async ({ page }) => {
  test.setTimeout(30000);
  const target = await replacement(page);

  await page.waitForFunction((target) => window.player.time() > target + 2, target);
  await page.evaluate((target) => window.player.time(target), target);
  await page.waitForFunction((target) => Math.abs(window.player.time() - target) < 0.5, target);

  expect(await page.evaluate(picture)).toEqual(heavier);
});

// quality/frame-loss
test('sustained frame loss makes the picture step down in automatic mode', async ({ page }) => {
  test.setTimeout(35000);
  await ladder(page, false);
  await expect.poll(() => page.evaluate(picture)).toEqual(heavier);

  await page.evaluate(() => {
    const video = window.player.videoElement;

    if (!video)
      throw new Error('Missing picture');

    const read = video.getVideoPlaybackQuality.bind(video);

    video.getVideoPlaybackQuality = () => {
      const { totalVideoFrames, creationTime } = read();

      return {
        creationTime,
        totalVideoFrames,
        droppedVideoFrames: Math.floor(totalVideoFrames / 2),
        corruptedVideoFrames: 0,
      };
    };
  });

  await expect.poll(() => page.evaluate(picture), { timeout: 28000 }).toEqual(lighter);
  expect(await page.evaluate(() => window.player.time())).toBeGreaterThan(10);
  await page.unrouteAll({ behavior: 'wait' });
});

async function fragmented(page: Page, name: string, encoder: string, color: string) {
  const movie = execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    `color=${color}:s=320x180:r=12:d=3`,
    '-c:v',
    encoder,
    '-bf',
    '0',
    '-movflags',
    'frag_keyframe+empty_moov+default_base_moof',
    '-f',
    'mp4',
    'pipe:1',
  ], { timeout: 10000 });
  const offset = movie.indexOf(Buffer.from('moof')) - 4;

  if (offset <= 0)
    throw new Error('Missing fragmented movie');

  await page.route(`**/${name}.mp4`, (route) =>
    route.fulfill({
      contentType: 'video/mp4',
      body: movie.subarray(0, offset),
    }));

  await page.route(`**/${name}.m4s`, (route) =>
    route.fulfill({
      contentType: 'video/mp4',
      body: movie.subarray(offset),
    }));
}

// quality/codec-transition
test('a codec change keeps the right picture on both sides', async ({ page }) => {
  await openPlayer(page);
  await fragmented(page, 'first', 'libx264', 'blue');
  await fragmented(page, 'second', 'libvpx-vp9', 'red');

  await serve(page, 'movie', [
    '#EXT-X-VERSION:7',
    '#EXT-X-TARGETDURATION:3',
    '#EXT-X-MAP:URI="first.mp4"',
    '#EXTINF:3,',
    'first.m4s',
    '#EXT-X-DISCONTINUITY',
    '#EXT-X-MAP:URI="second.mp4"',
    '#EXTINF:3,',
    'second.m4s',
    '#EXT-X-ENDLIST',
  ]);

  await play(page);
  await page.waitForFunction(() => window.player.time() > 2);

  expect(await page.evaluate(picture)).toEqual(lighter);
  await expect.poll(() => page.evaluate(() => window.player.time())).toBeGreaterThan(4);

  expect(await page.evaluate(picture)).toEqual({
    ...lighter,
    blue: false,
    red: true,
  });
});
