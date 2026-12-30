import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

async function openPlayer(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({
    width,
    height,
  });

  await page.goto('/e2e/shortcuts-fixture.html');
  await page.waitForFunction(() => 'player' in window && !(window.player instanceof Element));

  await page.evaluate(() => {
    if ('player' in window && window.player && typeof window.player === 'object' &&
      'setup' in window.player && typeof window.player.setup === 'function') {
      window.player.setup({});
    }
  });

  await page.locator('#settings').waitFor({ state: 'attached' });
  await page.addStyleTag({ content: '#player {width:100vw;height:100vh}' });

  await page.locator('#player').evaluate((element) => {
    element.classList.add('nomercyplayer', 'active');
  });
}

async function hitRows(bar: Locator): Promise<number[]> {
  return bar.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const x = bounds.left + bounds.width / 2;
    const rows: number[] = [];

    for (let y = Math.floor(bounds.top) - 24; y < bounds.bottom + 24; y++) {
      if (element.contains(document.elementFromPoint(x, y))) {
        rows.push(y);
      }
    }

    return rows;
  });
}

test('N257 the same rows accept a seek before and during track growth', async ({ page }) => {
  await openPlayer(page, 1280, 720);
  const bar = page.locator('.slider-bar');

  await expect(bar).toHaveCSS('height', '8px');
  const before = await hitRows(bar);

  expect(before.length).toBeGreaterThanOrEqual(32);
  await bar.hover();
  await expect(bar).toHaveCSS('height', '12px');
  expect(await hitRows(bar)).toEqual(before);
});

for (const width of [800, 1600]) {
  test(`N299 N300 N304 playlist bounds and season keyboard selection at ${width}`, async ({ page }) => {
    await openPlayer(page, width, 640);

    await page.evaluate(() => {
      if (!('player' in window) || !window.player || typeof window.player !== 'object')
        throw new Error('Missing fixture player');

      const queue = [1, 2, 2].map((season, index) => ({
        id: String(index),
        title: `Item ${index}`,
        season,
        episode: index + 1,
      }));

      Object.assign(window.player, {
        queue: () => queue,
        queueLength: () => queue.length,
      });

      if ('emit' in window.player && typeof window.player.emit === 'function') {
        window.player.emit('chapters', { chapters: [] });
      }
    });

    await page.locator('#settings').click();
    const playlist = page.locator('#menu-button-playlist');

    await expect(playlist).toBeVisible();
    const first = page.locator('.main-scroll-container button:visible').first();

    await expect(first).toBeFocused();
    const rows = page.locator('.main-scroll-container button:visible');
    const count = await rows.count();

    for (let i = 1; i < count; i++) {
      await page.keyboard.press('ArrowDown');
    }

    await expect(playlist).toBeFocused();
    await page.keyboard.press('Enter');
    const frame = page.locator('.menu-frame.open');
    const expected = Math.min(832, width * 0.62);

    expect(await frame.evaluate((element) => element.clientWidth)).toBeCloseTo(expected, 0);
    const cards = page.locator('.playlist-menu-button');

    await expect(cards).toHaveCount(1);
    const season = page.locator('#season-button-2');

    await expect(page.locator('#season-button-1')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(season).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(season).toBeFocused();
    await expect(cards).toHaveCount(2);
    const cover = cards.first().locator('.episode-menu-button-left');
    const bounds = await cover.boundingBox();

    expect(bounds?.width).toBeGreaterThan(0);
    expect(bounds?.width).toBeLessThan(expected * 0.375);
    await page.screenshot({ path: test.info().outputPath('playlist.png') });
    await page.keyboard.press('Escape');
    await expect(page.locator('#settings')).toBeFocused();
  });
}

test.describe('portrait controls', () => {
  test.use({ hasTouch: true });

  test('N334 N122 keeps unlock reachable after the bars hide', async ({ page }) => {
    await openPlayer(page, 360, 720);
    const player = page.locator('#player');
    const lock = page.locator('#touch-lock');

    await expect(player).toHaveAttribute('data-orientation', 'portrait');
    await expect(page.locator('#playback')).toBeVisible();
    await expect(page.locator('#fullscreen')).toBeVisible();
    await lock.tap();
    await expect(lock).toHaveAccessibleName('Unlock');

    await player.evaluate((element) => {
      element.classList.remove('active');
      element.classList.add('inactive');
    });

    await expect(page.locator('#playback')).toBeHidden();
    await expect(page.locator('#center-btn')).toBeHidden();
    await expect(lock).toBeInViewport();
    await page.screenshot({ path: test.info().outputPath('locked.png') });
    await lock.tap();
    await expect(lock).toHaveAccessibleName('Lock');
    await expect(page.locator('#playback')).toBeVisible();
  });
});
