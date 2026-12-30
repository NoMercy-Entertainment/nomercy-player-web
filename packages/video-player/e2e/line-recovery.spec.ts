import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { openPlayer } from './hls-line';

async function playUntilLoss(page: Page) {
  await openPlayer(page);

  await page.evaluate(() => {
    window.failures = [];

    window.player.on('itemFailed', ({ error }) => {
      window.failures.push(error.code);
    });
  });

  let interrupted = false;

  await page.route('**/ep1/*/seg_001.ts', async (route) => {
    if (interrupted)
      return route.continue();

    interrupted = true;
    await route.abort('connectionreset');
  });

  const failure = page.waitForEvent('requestfailed', {
    predicate: (request) => request.url().endsWith('seg_001.ts'),
  });

  await page.evaluate(() => {
    window.player.playNow([{
      id: 'episode',
      url: '/e2e/media/ep1/master.m3u8',
    }]);
  });

  await failure;
  await page.waitForFunction(() => window.player.time() > 1);
}

// line-start/reload-comes-back-paused
test('Reloading after a connection loss continues from the same position', async ({ page }) => {
  await playUntilLoss(page);
  const { position, resumed } = await page.evaluate(async () => {
    const { player } = window;
    const saved = player.time();
    const playing = new Promise<number>((resolve) => {
      player.once('playing', () =>
        resolve(player.time()));
    });

    player.playItem('episode', { startAt: saved });

    return {
      position: saved,
      resumed: await playing,
    };
  });

  await page.waitForFunction((saved) => window.player.time() > saved + 0.25, position);
  const state = await page.evaluate(() => window.player.playState());

  expect(position).toBeGreaterThan(0);
  expect(Math.abs(resumed - position)).toBeLessThan(0.25);
  expect(state).toBe('playing');
});

// system-setup/server-drop-recovers
test('A lost segment is retried and playback continues without a file error', async ({ page }) => {
  const recovered = page.waitForResponse('**/ep1/*/seg_001.ts');

  await playUntilLoss(page);
  expect((await recovered).ok()).toBe(true);
  await page.waitForFunction(() => window.player.time() > 5);
  const failures = await page.evaluate(() => window.failures);
  const state = await page.evaluate(() => window.player.playState());

  expect(state).toBe('playing');
  expect(failures).toEqual([]);
});

declare global {
  interface Window {
    failures: string[];
  }
}
