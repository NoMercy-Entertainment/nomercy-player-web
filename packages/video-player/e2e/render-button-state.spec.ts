// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * render-button-state.spec.ts
 *
 * Proves that button icon and class state is RENDERED correctly in a real
 * browser after player state changes. jsdom cannot prove these because:
 *
 *   - jsdom's classList behaviour differs from Chromium under CSS rules
 *   - SVG innerHTML changes via setBtnIcon() are not surfaced by jsdom
 *   - PiP and fullscreen APIs are absent in jsdom
 *
 * Contracts under test (source: buttonState.ts):
 *   - play → pause: .btn-icon SVG path `d` attribute swaps to the pause icon
 *   - rate 1.5 → speed button gains `.is-active`
 *   - aspect non-uniform → aspect button gains `.is-active`
 *   - mute → volume button gains `.muted` class
 *   - PiP active → pip button gains `.is-active` (skipped when API absent)
 */

import { expect, test } from '@playwright/test';

// ── fixture ────────────────────────────────────────────────────────────────────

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

  await page.evaluate(() => {
    (window as any).player.setup({
      playlist: [{
        id: 'btn-state-src',
        file: '/e2e/media/sample.mp4',
      }],
      muted: true,
      autoPlay: true,
    });
  });

  // Wait for the overlay DOM to exist.
  await page.waitForSelector('.overlay', { timeout: 5_000 });

  // Wait for media metadata so the player is fully initialised.
  await page.waitForFunction(
    () => {
      const el = (window as any).player.videoElement;

      return el && typeof el.duration === 'number' && Number.isFinite(el.duration) && el.duration > 0;
    },
    { timeout: 20_000 },
  );
}

// ── helpers ────────────────────────────────────────────────────────────────────

/**
 * Read the `d` attribute of the first <path> inside `.btn-icon` on the given
 * button. This is the canonical "which icon is painted" assertion.
 */
async function btnIconPath(
  page: import('@playwright/test').Page,
  btnSelector: string,
): Promise<string | null> {
  return page.evaluate((sel) => {
    const btn = document.querySelector<HTMLButtonElement>(sel);
    const path = btn?.querySelector('.btn-icon path');

    return path?.getAttribute('d') ?? null;
  }, btnSelector);
}

async function btnHasClass(
  page: import('@playwright/test').Page,
  btnSelector: string,
  cls: string,
): Promise<boolean> {
  return page.evaluate(([sel, c]) => {
    const btn = document.querySelector<HTMLButtonElement>(sel as string);

    return btn?.classList.contains(c as string) ?? false;
  }, [btnSelector, cls] as const);
}

// ── tests ──────────────────────────────────────────────────────────────────────

test.describe('Render: play button icon swaps on play/pause', () => {
  test('play button shows pause icon while playing', async ({ page }) => {
    await loadFixture(page);

    await page.waitForFunction(() => (window as any).player.playState() === 'playing');

    const playingIcon = await btnIconPath(page, '[id="playback"]');

    expect(playingIcon).not.toBeNull();

    await page.evaluate(() => (window as any).player.pause());

    await expect.poll(() => btnIconPath(page, '[id="playback"]')).not.toBe(playingIcon);

    await page.evaluate(() => (window as any).player.play());

    await expect.poll(() => btnIconPath(page, '[id="playback"]')).toBe(playingIcon);
  });
});

test.describe('Render: speed button .is-active at non-default rate', () => {
  test('speed button has .is-active when rate is 1.5', async ({ page }) => {
    await loadFixture(page);

    // Verify the speed button is shown (needs buttons: { speed: true }).
    // The fixture-full.html does not enable speed — check if it exists first.
    const speedBtnExists = await page.evaluate(() => {
      return document.querySelector('[id="speed"]') !== null;
    });

    expect(speedBtnExists).toBe(true);

    // Confirm no .is-active at rate 1 (default).
    const defaultActive = await btnHasClass(page, '[id="speed"]', 'is-active');

    expect(defaultActive).toBe(false);

    // Set rate to 1.5 — applyRate() must add .is-active.
    await page.evaluate(() => {
      (window as any).player.playbackRate?.(1.5);
    });

    await page.waitForFunction(
      () => document.querySelector('[id="speed"]')?.classList.contains('is-active') === true,
      { timeout: 3_000 },
    );

    expect(await btnHasClass(page, '[id="speed"]', 'is-active')).toBe(true);

    // Reset to 1 — .is-active must be removed.
    await page.evaluate(() => {
      (window as any).player.playbackRate?.(1);
    });

    await page.waitForFunction(
      () => document.querySelector('[id="speed"]')?.classList.contains('is-active') === false,
      { timeout: 3_000 },
    );

    expect(await btnHasClass(page, '[id="speed"]', 'is-active')).toBe(false);
  });
});

test.describe('Render: aspect-ratio button .is-active at non-default ratio', () => {
  test('aspect button has .is-active when ratio is not "uniform"', async ({ page }) => {
    await loadFixture(page);

    const aspectBtnExists = await page.evaluate(() => {
      return document.querySelector('[id="aspect-ratio"]') !== null;
    });

    expect(aspectBtnExists).toBe(true);

    // Default is 'uniform' — no .is-active.
    const defaultActive = await btnHasClass(page, '[id="aspect-ratio"]', 'is-active');

    expect(defaultActive).toBe(false);

    // Set to 'fill' — applyAspectRatioIcon() toggles .is-active when isDefault=false.
    await page.evaluate(() => {
      (window as any).player.aspectRatio?.('fill');
    });

    await page.waitForFunction(
      () => document.querySelector('[id="aspect-ratio"]')?.classList.contains('is-active') === true,
      { timeout: 3_000 },
    );

    expect(await btnHasClass(page, '[id="aspect-ratio"]', 'is-active')).toBe(true);

    // Restore to 'uniform' — .is-active must be removed.
    await page.evaluate(() => {
      (window as any).player.aspectRatio?.('uniform');
    });

    await page.waitForFunction(
      () => document.querySelector('[id="aspect-ratio"]')?.classList.contains('is-active') === false,
      { timeout: 3_000 },
    );

    expect(await btnHasClass(page, '[id="aspect-ratio"]', 'is-active')).toBe(false);
  });
});

test.describe('Render: volume button .muted class on mute', () => {
  test('volume button gains .muted when player is muted', async ({ page }) => {
    await loadFixture(page);

    // Start unmuted (fixture sets muted:true for autoplay — unmute first).
    await page.evaluate(() => {
      (window as any).player.muted?.(false);
    });

    // Confirm no .muted yet.
    await page.waitForFunction(
      () => document.querySelector('[id="volume"]')?.classList.contains('muted') === false,
      { timeout: 3_000 },
    );

    expect(await btnHasClass(page, '[id="volume"]', 'muted')).toBe(false);

    // Mute — applyMuted() toggles .muted on the button.
    await page.evaluate(() => {
      (window as any).player.muted?.(true);
    });

    await page.waitForFunction(
      () => document.querySelector('[id="volume"]')?.classList.contains('muted') === true,
      { timeout: 3_000 },
    );

    expect(await btnHasClass(page, '[id="volume"]', 'muted')).toBe(true);

    // Unmute — .muted must be removed.
    await page.evaluate(() => {
      (window as any).player.muted?.(false);
    });

    await page.waitForFunction(
      () => document.querySelector('[id="volume"]')?.classList.contains('muted') === false,
      { timeout: 3_000 },
    );

    expect(await btnHasClass(page, '[id="volume"]', 'muted')).toBe(false);
  });

  test('volume button icon HTML changes between muted and high states', async ({ page }) => {
    await loadFixture(page);

    await page.evaluate(() => {
      (window as any).player.muted?.(false);
      (window as any).player.volume?.(80);
    });

    await page.waitForFunction(
      () => {
        const btn = document.querySelector('[id="volume"]');

        return btn?.querySelector('.btn-icon svg') !== null;
      },
      { timeout: 3_000 },
    );

    const highIconPath = await btnIconPath(page, '[id="volume"]');

    await page.evaluate(() => {
      (window as any).player.muted?.(true);
    });

    await page.waitForFunction(
      () => document.querySelector('[id="volume"]')?.classList.contains('muted') === true,
      { timeout: 3_000 },
    );

    const mutedIconPath = await btnIconPath(page, '[id="volume"]');

    // The muted icon path must differ from the high-volume icon path — proves
    // setBtnIcon() swapped the rendered SVG in the live DOM.
    expect(mutedIconPath).not.toBeNull();
    expect(highIconPath).not.toBeNull();
    expect(mutedIconPath).not.toBe(highIconPath);
  });
});

test.describe('Render: PiP button .is-active when PiP is engaged', () => {
  test('pip button .is-active when picture-in-picture is active', async ({ page }) => {
    // PiP is only available in secure contexts with a real document. Headless
    // Chromium supports document.pictureInPictureEnabled, but actually entering
    // PiP from a headless test is unreliable — the API throws on some builds.
    const pipSupported = await page.evaluate(() => Boolean(document.pictureInPictureEnabled));

    if (!pipSupported) {
      test.skip();

      return;
    }

    await loadFixture(page);

    const pipBtnExists = await page.evaluate(() => {
      return document.querySelector('[id="pip"]') !== null;
    });

    expect(pipBtnExists).toBe(true);

    // The pip button should start without .is-active.
    expect(await btnHasClass(page, '[id="pip"]', 'is-active')).toBe(false);

    // Simulate the 'pip' event the player emits when PiP enters — the plugin
    // listens for this event and calls applyPipIcon(true). We cannot safely
    // call videoElement.requestPictureInPicture() in headless CI because it
    // requires a user gesture, so we drive the event directly.
    // applyPipIcon reads document.pictureInPictureElement, so report the video there.
    await page.evaluate(() => {
      Object.defineProperty(document, 'pictureInPictureElement', {
        configurable: true,
        get: () => document.querySelector('video'),
      });

      (window as any).player.emit('pip', {});
    });

    await expect.poll(() => btnHasClass(page, '[id="pip"]', 'is-active')).toBe(true);
  });
});
