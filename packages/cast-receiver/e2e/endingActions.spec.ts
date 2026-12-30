import { expect, test } from '@playwright/test';

test.use({
  viewport: {
    width: 960,
    height: 540,
  },
  deviceScaleFactor: 2,
});

test('N290 remote arrows move between receiver actions without a seek', async ({ page }) => {
  await page.route('https://**', (route) =>
    route.abort());

  await page.route('**/src/main.ts', (route) =>
    route.fulfill({
      body: '',
      contentType: 'text/javascript',
    }));

  await page.goto('/');

  await page.addScriptTag({
    type: 'module',
    url: '/e2e/endingActions.ts',
  });

  const skip = page.getByRole('button', { name: 'Skip credits' });
  const next = page.getByRole('button', { name: 'Next episode' });

  expect(await page.evaluate(() => [innerWidth, devicePixelRatio])).toEqual([960, 2]);
  await expect(skip).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(next).toBeFocused();
  const row = page.locator('.ending-actions');

  await expect(row).toHaveCSS('right', '52px');
  await expect(row).toHaveCSS('bottom', '88px');
  await expect(row).toHaveCSS('gap', '12px');
  await expect(next).toHaveCSS('font-size', '14px');
  await expect(next).toHaveCSS('padding', '10px 20px');
  await expect(next).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(skip).toHaveCSS('background-color', 'rgba(38, 38, 48, 0.92)');
  await page.screenshot({ path: test.info().outputPath('credits.png') });
  await page.keyboard.press('ArrowLeft');
  await expect(skip).toBeFocused();
  const host = page.locator('body');

  expect(await host.getAttribute('data-seek')).toBeNull();
  await page.keyboard.press('Enter');
  await expect(host).toHaveAttribute('data-seek', '20');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(host).toHaveAttribute('data-advanced', 'true');
});
