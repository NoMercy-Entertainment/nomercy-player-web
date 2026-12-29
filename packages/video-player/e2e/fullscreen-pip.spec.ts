// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * fullscreen-pip.spec.ts
 *
 * Proves fullscreen and Picture-in-Picture against real browser APIs.
 * jsdom stubs these as no-ops. Headless Chromium actually implements the
 * Fullscreen API.
 *
 *   FULLSCREEN:
 *     - toggleFullscreen() → document.fullscreenElement === player.container
 *     - toggle again → document.fullscreenElement === null
 *     - player.fullscreen() reports the state
 *
 *   PIP:
 *     - pip(true) engages when the browser supports it, else pip() stays off
 */

import { expect, test } from '@playwright/test';

// ── helpers ────────────────────────────────────────────────────────────────────

async function loadFixture(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/e2e/fixture-full.html');

  await page.waitForFunction(
    () => (window as any).__playerReady === true,
    { timeout: 10_000 },
  );

  const error = await page.evaluate(() => (window as any).__playerError);

  if (error) {
    throw new Error(`Player init failed: ${error}`);
  }

  // setup() transitions the player out of idle so the platform is initialized.
  await page.evaluate(() => {
    (window as any).player.setup({ playlist: [] });
  });
}

function containerIsFullscreen(page: import('@playwright/test').Page): Promise<boolean> {
  return page.evaluate(() => document.fullscreenElement === (window as any).player.container);
}

// ── Fullscreen ─────────────────────────────────────────────────────────────────

test.describe('Fullscreen — real browser API', () => {
  test('toggleFullscreen() makes container the fullscreen element', async ({ page }) => {
    await loadFixture(page);

    await page.evaluate(() => (window as any).player.toggleFullscreen());

    await expect.poll(() => containerIsFullscreen(page)).toBe(true);
    expect(await page.evaluate(() => (window as any).player.fullscreen())).toBe('on');
  });

  test('exiting fullscreen clears document.fullscreenElement', async ({ page }) => {
    await loadFixture(page);

    await page.evaluate(() => (window as any).player.toggleFullscreen());
    await expect.poll(() => containerIsFullscreen(page)).toBe(true);

    await page.evaluate(() => (window as any).player.toggleFullscreen());

    await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true);
    expect(await page.evaluate(() => (window as any).player.fullscreen())).toBe('off');
  });

  test('player.fullscreen() returns OFF when not in fullscreen', async ({ page }) => {
    await loadFixture(page);

    const state = await page.evaluate(() => (window as any).player.fullscreen());

    expect(state).toBe('off');
  });
});

// ── Picture-in-Picture ─────────────────────────────────────────────────────────

test.describe('PiP — real browser API', () => {
  test('pip(true) engages when the browser supports it, else stays off', async ({ page }) => {
    await loadFixture(page);

    await page.evaluate(() => {
      (window as any).player.setup({
        playlist: [{
          id: 'pip-source',
          file: '/e2e/media/sample.mp4',
        }],
        muted: true,
        autoPlay: true,
      });
    });

    await page.waitForFunction(
      () => (window as any).player.videoElement?.readyState >= 2,
      { timeout: 20_000 },
    );

    const supported = await page.evaluate(() => document.pictureInPictureEnabled);

    await page.evaluate(() => (window as any).player.pip(true));

    await expect.poll(() => page.evaluate(() =>
      document.pictureInPictureElement === (window as any).player.videoElement)).toBe(supported);

    expect(await page.evaluate(() => (window as any).player.pip())).toBe(supported
      ? 'on'
      : 'off');
  });
});
