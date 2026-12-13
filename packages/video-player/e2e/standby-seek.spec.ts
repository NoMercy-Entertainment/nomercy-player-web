// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * standby-seek.spec.ts
 *
 * Seeks 6.6 s into a 10 s one-keyframe segment and measures the time until the
 * target frame is on screen, with and without a prefetch and a standby preroll.
 */

import { expect, test } from '@playwright/test';

const SEEK_TARGET_SECONDS = 16.6;

interface SeekRun {
  prerolled: boolean;
  seekToFrameMs: number;
}

async function measureSeek(page: import('@playwright/test').Page, preroll: boolean): Promise<SeekRun> {
  await page.goto(`/e2e/standby-fixture.html?standby=${preroll
    ? 1
    : 0}`);

  await page.waitForFunction(() => (window as any).__playerReady === true, { timeout: 10_000 });

  return page.evaluate(async ({ target, withPreroll }) => {
    const player = (window as any).player;

    await new Promise<void>((resolve) => {
      const check = () =>
        player.videoElement?.currentTime > 0.5
          ? resolve()
          : setTimeout(check, 50);

      check();
    });

    if (withPreroll) {
      await player.prefetchAt(target);
      await player.prerollAt(target);
    }

    const prerolled = player.isPrerolled(target);
    const start = performance.now();

    player.time(target);

    const seekToFrameMs = await new Promise<number>((resolve) => {
      const check = () => {
        const el = player.videoElement as HTMLVideoElement;

        if (!el.seeking && el.readyState >= 2 && Math.abs(el.currentTime - target) < 0.5) {
          resolve(performance.now() - start);

          return;
        }

        requestAnimationFrame(check);
      };

      check();
    });

    return {
      prerolled,
      seekToFrameMs,
    };
  }, {
    target: SEEK_TARGET_SECONDS,
    withPreroll: preroll,
  });
}

test.describe('standby decoder seek', () => {
  test('a seek far from its keyframe lands faster when the target was prerolled', async ({ page }) => {
    const without = await measureSeek(page, false);
    const withStandby = await measureSeek(page, true);

    test.info().annotations.push(
      {
        type: 'seek without preroll (ms)',
        description: String(Math.round(without.seekToFrameMs)),
      },
      {
        type: 'seek with preroll (ms)',
        description: String(Math.round(withStandby.seekToFrameMs)),
      },
    );

    expect(without.prerolled).toBe(false);
    expect(withStandby.prerolled).toBe(true);
    expect(withStandby.seekToFrameMs).toBeLessThan(without.seekToFrameMs);
  });
});
