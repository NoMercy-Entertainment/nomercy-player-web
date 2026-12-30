import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { openPlayer } from './hls-line';

const playlist = '/e2e/media/ep1/master.m3u8';

async function play(page: Page) {
  await openPlayer(page);

  await page.evaluate((url) => {
    window.player.playNow([{
      id: 'episode',
      url,
    }]);
  }, playlist);

  await page.waitForFunction(() => window.player.time() > 0);
}

// picture/bad-rung-removed
test('A malformed resolution is dropped and the valid version plays', async ({ page }) => {
  const requests: string[] = [];

  page.on('request', (request) => {
    const url = new URL(request.url());

    requests.push(url.pathname);
  });

  await page.route(`**${playlist}`, (route) =>
    route.fulfill({
      contentType: 'application/vnd.apple.mpegurl',
      body: [
        '#EXTM3U',
        '#EXT-X-STREAM-INF:BANDWIDTH=400000,RESOLUTION=broken',
        'v0/index.m3u8',
        '#EXT-X-STREAM-INF:BANDWIDTH=1200000,RESOLUTION=640x360',
        'v1/index.m3u8',
      ].join('\n'),
    }));

  await play(page);
  const versions = await page.evaluate(() =>
    window.player.qualityLevels().map((level) => level.height));

  expect(versions).toEqual([360]);
  expect(requests).toContain('/e2e/media/ep1/v1/seg_000.ts');
  expect(requests).not.toContain('/e2e/media/ep1/v0/index.m3u8');
});

// picture/pick-keeps-buffer
test('A quality switch plays through the current buffer', async ({ page }) => {
  await play(page);

  await page.waitForFunction(() => {
    const video = window.player.videoElement;

    return video?.buffered.length && video.buffered.end(0) - video.currentTime > 4;
  });

  const result = await page.evaluate(async () => {
    const { player } = window;
    const video = player.videoElement;

    if (!video)
      throw new Error('Missing video output');

    const before = video.currentTime;
    const target = video.videoHeight === 180
      ? 360
      : 180;
    const level = player.qualityLevels().find((entry) => entry.height === target);

    if (!level)
      throw new Error('Missing alternate version');

    const waits: number[] = [];

    const record = () => {
      waits.push(video.currentTime);
    };

    video.addEventListener('waiting', record);
    player.quality(level.index);

    await new Promise<void>((resolve) => {
      video.addEventListener('resize', () => resolve(), { once: true });
    });

    video.removeEventListener('waiting', record);

    return {
      waits,
      target,
      height: video.videoHeight,
      elapsed: video.currentTime - before,
    };
  });

  expect(result.height).toBe(result.target);
  expect(result.elapsed).toBeGreaterThan(0);
  expect(result.waits).toEqual([]);
});
