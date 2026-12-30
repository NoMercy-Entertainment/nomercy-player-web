import type { NMVideoPlayer } from '../src/index';
import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    player: NMVideoPlayer;
    __playerReady: boolean;
  }
}

test.use({ channel: 'chrome' });

test('switches the live video element between visible sound outputs', async ({
  browserName,
  page,
}) => {
  test.skip(browserName !== 'chromium', 'Chrome sound output test');
  await page.goto('/e2e/fixture.html');
  await page.waitForFunction(() => window.__playerReady);
  const count = await page.evaluate(async () => (await window.player.audioOutputs()).length);

  test.skip(count < 2, 'Requires two visible sound outputs');
  const switched = await page.evaluate(async () => {
    const player = window.player;
    const element = player.backend().mediaElement();
    const original = element.sinkId;
    const outputs = await player.audioOutputs();
    const target = outputs.find(({ deviceId }) => deviceId && deviceId !== (original || 'default'));

    if (!target)
      return false;

    try {
      await player.audioOutput(target.deviceId);

      return element.sinkId === target.deviceId && await player.audioOutput() === target.deviceId;
    } finally {
      await player.audioOutput(original);
    }
  });

  expect(switched).toBe(true);
});
