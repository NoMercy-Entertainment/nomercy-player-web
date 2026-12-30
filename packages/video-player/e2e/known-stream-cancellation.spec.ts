import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { FILM, test } from './filmServer';

const source = '/watch.m3u8';
const key = '/piece.key';

function list(encrypted: boolean) {
  const protection = encrypted
    ? ['#EXT-X-KEY:METHOD=AES-128,URI="piece.key"']
    : [];

  return [
    '#EXTM3U',
    '#EXT-X-VERSION:3',
    '#EXT-X-TARGETDURATION:4',
    '#EXT-X-MEDIA-SEQUENCE:0',
    ...protection,
    '#EXTINF:4,',
    '0.ts',
    '#EXTINF:4,',
    '1.ts',
    '#EXTINF:4,',
    '2.ts',
    ...(encrypted
      ? ['#EXT-X-ENDLIST']
      : []),
  ].join('\n');
}

async function start(page: Page, address: string) {
  await page.goto('/e2e/fixture.html?defer');

  await page.evaluate((url) => {
    window.player.setup({
      muted: true,
      autoPlay: true,
      playlist: [{
        id: 'film',
        url,
      }],
    });
  }, address);
}

async function firstPlaylist(page: Page, url: string, encrypted: boolean) {
  await page.route(url, (route) =>
    route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      contentType: 'application/vnd.apple.mpegurl',
      body: list(encrypted),
    }), { times: 1 });

  await start(page, url);
}

// lifetime/abort-key
test('canceling an encrypted segment closes its outstanding key request', async ({ page, film }) => {
  film.faults.set(key, 'silent');
  await firstPlaylist(page, film.url(source), true);
  await expect.poll(() => film.requests).toContain(key);
  await expect.poll(() => film.silent.size).toBe(1);

  await page.evaluate(() => window.player.backend().unload());

  await expect.poll(() => film.silent.size).toBe(0);
});

// lifetime/refresh-cancel
test('switching playlists closes the outstanding live refresh', async ({ page, film }) => {
  film.faults.set(source, 'silent');
  await firstPlaylist(page, film.url(source), false);
  await expect.poll(() => film.requests, { timeout: 12_000 }).toContain(source);
  await expect.poll(() => film.silent.size).toBe(1);

  await page.evaluate((url) =>
    window.player.load({
      id: 'other',
      url,
    }), film.url(FILM));

  await expect.poll(() => film.silent.size).toBe(0);
  expect(film.requests).toContain(FILM);
});

// events-and-options/reset-order
test('the old video empties before listeners see its clock reset', async ({ page, film }) => {
  await start(page, film.url(FILM));
  await page.waitForFunction(() => window.player.time() > 0);

  const events = await page.evaluate(async () => {
    const backend = window.player.backend();
    const heard: string[] = [];
    const reset = new Promise<void>((resolve) => {
      backend.on('emptied', () =>
        heard.push('empty'));

      backend.on('timeupdate', () => {
        if (backend.currentTime() !== 0) return;

        heard.push('zero');
        resolve();
      });
    });

    backend.unload();
    await reset;

    return heard;
  });

  expect(events).toEqual(['empty', 'zero']);
});
