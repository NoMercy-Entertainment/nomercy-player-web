// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Proves the EqualizerPlugin applies real BiquadFilter gain changes.
 *
 * getFrequencyResponse() is read on the plugin's own filter node, so it proves
 * the node in the graph follows band() without depending on audio stream timing.
 */

import { expect, test } from '@playwright/test';

async function mountAndPlay(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/e2e/fixture-audio.html');
  await page.waitForFunction(() => (window as any).__playerReady !== undefined, { timeout: 15_000 });
  const err = await page.evaluate(() => (window as any).__playerError);

  if (err)
    throw new Error(`Player mount error: ${err}`);

  const waReady = await page.evaluate(() => (window as any).__waReady);
  const waErr = await page.evaluate(() => (window as any).__waError);

  if (!waReady)
    throw new Error(`WebAudio player unavailable: ${waErr}`);

  // Load and play trackA (440 Hz) so the graph has real audio flowing.
  await page.evaluate(async () => {
    const backend = (window as any).playerWA.backend();

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('canplay timeout')), 10_000);

      backend.on('canplay', () => { clearTimeout(timeout); resolve(); });
      backend.load('/e2e/media/trackA.mp3');
    });

    await backend.play();
    // Let the buffer fill before taking measurements.
    await new Promise<void>((r) => setTimeout(r, 300));
  });
}

/** Gain in dB at 600 Hz of the filter node the EqualizerPlugin put in the graph. */
async function gainAt600Hz(page: import('@playwright/test').Page): Promise<number> {
  return page.evaluate(() => {
    const player = (window as any).playerWA;
    const eq = player.getPlugin((window as any).EqualizerPlugin);
    const node: BiquadFilterNode = eq.filterNodes.find((f: BiquadFilterNode) => f.frequency.value === 600);
    const magnitude = new Float32Array(1);

    node.getFrequencyResponse(new Float32Array([600]), magnitude, new Float32Array(1));

    return 20 * Math.log10(magnitude[0]!);
  });
}

test.describe('equalizer (EqualizerPlugin + AudioGraphPlugin)', () => {
  test.beforeEach(async ({ page }) => {
    await mountAndPlay(page);
  });

  test('the 600 Hz filter in the audio graph gets the band boost', async ({ page }) => {
    await page.evaluate(() => {
      const player = (window as any).playerWA;

      player.getPlugin((window as any).EqualizerPlugin).band({
        frequency: 600,
        gain: 6,
      });
    });

    // Read the plugin's own node: a probe filter built here would prove the browser, not the plugin.
    await expect.poll(() => gainAt600Hz(page)).toBeCloseTo(6, 0);
  });

  test('band boost raises filter gain; band cut lowers it (getFrequencyResponse)', async ({ page }) => {
    const setBand = (gain: number): Promise<void> => page.evaluate((value) => {
      const player = (window as any).playerWA;

      player.getPlugin((window as any).EqualizerPlugin).band({
        frequency: 600,
        gain: value,
      });
    }, gain);

    await setBand(0);
    await expect.poll(() => gainAt600Hz(page)).toBeCloseTo(0, 0);

    await setBand(12);
    await expect.poll(() => gainAt600Hz(page)).toBeCloseTo(12, 0);

    await setBand(-12);
    await expect.poll(() => gainAt600Hz(page)).toBeCloseTo(-12, 0);
  });

  test('EqualizerPlugin.bands() reflects applied gain after band() call', async ({ page }) => {
    const appliedGain = await page.evaluate(() => {
      const EqualizerPlugin = (window as any).EqualizerPlugin;
      const player = (window as any).playerWA;
      const eq = player.getPlugin(EqualizerPlugin);

      eq.band({
        frequency: 1000,
        gain: 9,
      });

      const bands = eq.bands();

      return bands.find((b: { frequency: number | string }) => b.frequency === 1000)?.gain ?? null;
    });

    expect(appliedGain).toBe(9);
  });

  test('preGain() returns the set value after preGain(n)', async ({ page }) => {
    const preGainValue = await page.evaluate(() => {
      const EqualizerPlugin = (window as any).EqualizerPlugin;
      const player = (window as any).playerWA;
      const eq = player.getPlugin(EqualizerPlugin);

      eq.preGain(3);

      return eq.preGain();
    });

    expect(preGainValue).toBe(3);
  });
});
