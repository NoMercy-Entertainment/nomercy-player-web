import type { NMMusicPlayer } from '../src/index';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    player: NMMusicPlayer;
  }
}

test.beforeEach(async ({ page }) => {
  const path = fileURLToPath(new URL('../../video-player/e2e/media/sample.mp4', import.meta.url));

  await page.route('**/song.mp4', (route) =>
    route.fulfill({
      path,
      contentType: 'audio/mp4',
    }));

  await page.goto('/e2e/fixture.html');

  await page.evaluate(async () => {
    const source = '/src/plugins/auto-advance/index.ts';
    const entry = '/src/index.ts';
    const plugins: typeof import('../src/plugins/auto-advance') = await import(source);
    const music: typeof import('../src/index') = await import(entry);
    const { player } = window;

    player.setup({ backend: 'audio-element' });
    player.addPlugin(plugins.AutoAdvancePlugin);
    await player.ready();
    await player.mute();

    player.queue([{
      id: 'song',
      name: 'Song',
      url: '/song.mp4',
    }]);

    await player.repeatState(music.RepeatState.ONE);
    await player.play();
  });
});

// queue/loop-seek
test('Seeking to the end of repeating music starts the song again', async ({ page }) => {
  await page.waitForFunction(() => window.player.time() > 1);
  await page.evaluate(() => window.player.time(window.player.duration()));

  await page.waitForFunction(() => {
    const audio = window.player.backend().mediaElement();

    return !audio.paused && audio.currentTime > 0 && audio.currentTime < 1;
  });

  expect(await page.evaluate(() => window.player.item()?.id)).toBe('song');
  expect(await page.evaluate(() => window.player.playState())).toBe('playing');
});
