import type { Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { createServer } from 'vite';

// system-media/bad-cover
test('the receiver hides a cover that returns an HTML error page', async ({ page }) => {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    configFile: false,
    server: {
      host: '127.0.0.1',
      port: 0,
      hmr: false,
    },
  });

  try {
    await server.listen();
    const origin = server.resolvedUrls?.local[0];

    if (!origin)
      throw new Error('Missing local receiver URL');

    await openReceiver(page, origin);

    const [failure, initiallyHidden] = await Promise.all([
      page.waitForResponse('**/cover.jpg'),
      showCard(page),
    ]);
    const cover = page.locator('[data-part="cover"]');

    expect(initiallyHidden).toBe(false);
    expect(failure.status()).toBe(404);
    await expect(cover).toHaveAttribute('src', '/cover.jpg');
    await expect(cover).toHaveJSProperty('hidden', true);
    await expect(page.locator('[data-part="title"]')).toHaveText('Night rain');
  } finally {
    await server.close();
  }
});

async function openReceiver(page: Page, origin: string) {
  await page.route('**/cover.jpg', (route) =>
    route.fulfill({
      status: 404,
      contentType: 'text/html',
      body: '<html><body>Cover unavailable</body></html>',
    }));

  await page.route('**/card', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<main></main>',
    }));

  await page.goto(`${origin}card`);
}

async function showCard(page: Page) {
  return page.evaluate(async () => {
    const viewPath = '/src/nowPlayingView.ts';
    const mediaPath = '/src/media.ts';
    const { NowPlayingView }: typeof import('../src/nowPlayingView') = await import(viewPath);
    const { nowPlaying }: typeof import('../src/media') = await import(mediaPath);
    const view = new NowPlayingView(document.body);

    const metadata = {
      title: 'Night rain',
      images: [{ url: '/cover.jpg' }],
    };

    view.element.hidden = false;
    view.show(nowPlaying({ metadata }));

    return view.element.querySelector<HTMLImageElement>('[data-part="cover"]')?.hidden;
  });
}
