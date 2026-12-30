import type { Page } from '@playwright/test';
import type { DesktopUiPlugin } from '../src/plugins/desktop-ui';
import { expect, test } from '@playwright/test';

const playback = '#playback';
const volume = '#volume';
const settings = '#settings';
const dialog = '#nmplayer-keybinds-dialog';
const menu = '.menu-frame-dialog';

test.beforeEach(async ({ page }) => {
  await page.goto('/e2e/fixture-full.html');
  await page.waitForFunction(() => window.__playerReady);

  await page.locator('#player').evaluate((element) => {
    element.style.width = '1100px';
    element.style.height = '600px';

    window.player.setup({
      playlist: ['first', 'last'].map((id) => ({
        id,
        url: `/e2e/media/sample.mp4?${id}`,
      })),
      muted: true,
      autoPlay: false,
    });
  });

  await expect(page.locator(playback)).toBeVisible();
  await page.waitForFunction(() => window.player.videoElement?.readyState === 4);
});

async function help(page: Page) {
  await page.locator(playback).press('?');
  await expect(page.locator(dialog)).toHaveClass(/keybinds-dialog-visible/);

  return page.locator(dialog);
}

async function speeds(page: Page) {
  await page.locator(settings).click();
  await page.locator('#menu-button-speed').click();

  const rows = page.locator('.speed-scroll-container button:visible');

  await expect(rows.nth(2)).toBeVisible();

  return rows;
}

// access-and-input/button-enter
test('Enter on Play starts and pauses exactly once per press', async ({ page }) => {
  const button = page.locator(playback);

  await page.evaluate(() => {
    for (const event of ['play', 'pause']) {
      document.addEventListener(event, () => {
        document.body.dataset['actions'] = (document.body.dataset['actions'] ?? '') + event;
      }, true);
    }
  });

  await button.press('Enter');
  await expect(page.locator('video').first()).toHaveJSProperty('paused', false);
  await button.press('Enter');
  await expect(page.locator('video').first()).toHaveJSProperty('paused', true);
  await expect(page.locator('body')).toHaveAttribute('data-actions', 'playpause');
});

// access-and-input/button-space
test('Space on the volume button changes mute alone', async ({ page }) => {
  const mute = await page.evaluate(async () => {
    await window.player.mute();

    window.player.on('beforePlay', () => {
      document.body.dataset['playRequested'] = 'true';
    });

    return window.player.volumeState();
  });

  await page.locator(volume).press('Space');
  expect(await page.evaluate(() => window.player.volumeState())).not.toBe(mute);
  await expect(page.locator('body')).not.toHaveAttribute('data-play-requested', 'true');
});

// access-and-input/disabled
test('Disabled Previous rejects focus and leaves the first movie in place', async ({ page }) => {
  const previous = page.locator('#previous');

  await expect(previous).toBeDisabled();
  await page.locator(playback).focus();

  await previous.evaluate((button: HTMLButtonElement) => {
    window.player.on('beforePrevious', () => {
      document.body.dataset['previousRequested'] = 'true';
    });

    button.focus();
    button.click();
  });

  await expect(page.locator(playback)).toBeFocused();
  await expect(page.locator('body')).not.toHaveAttribute('data-previous-requested', 'true');
  expect(await page.evaluate(() => window.player.item()?.id)).toBe('first');
});

// access-and-input/last-item
test('Next becomes unavailable after advancing to the last movie', async ({ page }) => {
  const next = page.locator('#next');

  await expect(next).toBeEnabled();
  await next.click();
  await expect.poll(() => page.evaluate(() => window.player.item()?.id)).toBe('last');
  await expect(next).toBeDisabled();
});

// access-and-input/help-backdrop
test('A click inside help keeps it open and a backdrop click closes it', async ({ page }) => {
  const overlay = await help(page);

  await overlay.locator('.keybinds-heading').click();
  await expect(overlay).toHaveClass(/keybinds-dialog-visible/);

  await overlay.click({
    position: {
      x: 4,
      y: 4,
    },
  });

  await expect(overlay).not.toHaveClass(/keybinds-dialog-visible/);
});

// access-and-input/help-focus
test('Opening help puts focus on a usable dialog control', async ({ page }) => {
  const overlay = await help(page);
  const control = overlay.locator(':focus:is(button:enabled, a[href], [tabindex="0"])');

  await expect(control).toBeVisible();
});

// access-and-input/dialog-focus
test('Tab in either direction keeps focus inside keyboard help', async ({ page }) => {
  const overlay = await help(page);
  const controls = overlay.locator('button:enabled, a[href], [tabindex="0"]');

  for (const key of ['Tab', 'Shift+Tab']) {
    if (await controls.count()) {
      const boundary = key === 'Tab'
        ? controls.last()
        : controls.first();

      await boundary.focus();
    }

    await page.keyboard.press(key);
    await expect.soft(overlay.locator(':focus')).toHaveCount(1, { timeout: 1000 });
  }
});

// access-and-input/help-filter
test('Help omits the unbound mute shortcut and retains play', async ({ page }) => {
  await page.evaluate(() => {
    const keys = window.player.getPluginById<{ unbind: (key: string) => void }>('key-handler');

    if (!keys)
      throw new Error('Keyboard controls did not load');

    keys.unbind('m');
  });

  const guide = await help(page);
  const rows = guide.locator('.keybinds-row');

  await expect(rows.filter({ hasText: 'Play / Pause' })).toBeVisible();
  await expect(rows.filter({ hasText: 'Mute / Unmute' })).toHaveCount(0);
});

// access-and-input/menu-enter
test('Enter selects the focused playback speed', async ({ page }) => {
  const rows = await speeds(page);

  await rows.filter({ hasText: '1.5' }).press('Enter');
  expect(await page.evaluate(() => window.player.playbackRate())).toBe(1.5);
});

// access-and-input/menu-skip
test('Arrow navigation skips a disabled speed', async ({ page }) => {
  const rows = await speeds(page);

  await rows.nth(1).evaluate((row: HTMLButtonElement) => {
    row.disabled = true;
  });

  await rows.first().press('ArrowDown');
  await expect(rows.nth(2)).toBeFocused();
});

// access-and-input/menu-wrap
test('Down from the last speed focuses the first option', async ({ page }) => {
  const rows = await speeds(page);

  await rows.last().press('ArrowDown');
  await expect(page.locator('.speed-menu button:visible').first()).toBeFocused();
});

// access-and-input/menu-focus
test('Dismissing settings restores focus to its button', async ({ page }) => {
  await page.locator(settings).click();
  await expect(page.locator(menu)).toBeVisible();
  await page.locator('#menu-button-speed').press('Escape');
  await expect(page.locator(menu)).toBeHidden();
  await expect(page.locator(settings)).toBeFocused();
});

test.describe('Touch settings', () => {
  test.use({ hasTouch: true });

  // access-and-input/menu-outside
  test('Tapping outside settings dismisses the menu', async ({ page }) => {
    await page.locator(settings).tap();
    await expect(page.locator(menu)).toBeVisible();
    await page.touchscreen.tap(20, 200);
    await expect(page.locator(menu)).toBeHidden();
  });
});

// access-and-input/play-name
test('The playback name announces the next action', async ({ page }) => {
  const button = page.locator(playback);

  expect(await page.evaluate(() => window.player.videoElement?.paused)).toBe(true);
  await expect.soft(button).toHaveAccessibleName('Play', { timeout: 1000 });
  await button.click();
  await expect(page.locator('video').first()).toHaveJSProperty('paused', false);
  await expect(button).toHaveAccessibleName('Pause', { timeout: 1000 });
});

// access-and-input/mute-name
test('The volume name announces whether sound will return or stop', async ({ page }) => {
  const button = page.locator(volume);

  await page.evaluate(() => window.player.mute());
  await expect.soft(button).toHaveAccessibleName('Unmute', { timeout: 1000 });
  await button.click();
  await expect.poll(() => page.evaluate(() => window.player.volumeState())).toBe('unmuted');
  await expect(button).toHaveAccessibleName('Mute', { timeout: 1000 });
});

// access-and-input/range-keys
test('A volume arrow changes the level without seeking', async ({ page }) => {
  await page.evaluate(async () => {
    await window.player.play();
    await window.player.pause();
    await window.player.time(1);
    await window.player.volume(50);
  });

  const range = page.locator('#volume-slider');

  await range.press('ArrowRight');
  await expect(range).toHaveValue('51');
  expect(await page.evaluate(() => window.player.time())).toBeCloseTo(1);
});

// access-and-input/speed-key
test('Keyboard speed changes stop at both available limits', async ({ page }) => {
  const rates = await page.evaluate(() => window.player.playbackRates());
  const cooldown = 300;

  await page.clock.install();
  expect(rates.length).toBeGreaterThan(1);

  for (const key of [']', '[']) {
    for (let i = 0; i <= rates.length; i++) {
      await page.clock.fastForward(cooldown + 1);
      await page.keyboard.press(key);
    }

    const limit = key === ']'
      ? rates.at(-1)
      : rates[0];

    expect(await page.evaluate(() => window.player.playbackRate())).toBe(limit);
  }
});

// access-and-input/stale-button
test('A visible mute button cannot silence audio after the app blocks mute', async ({ page }) => {
  const button = page.locator(volume);

  const audible = await page.evaluate(async () => {
    await window.player.volume(60);

    window.player.on('beforeMute', (event) =>
      event.preventDefault());

    window.player.on('mutePrevented', () => {
      document.body.dataset['blocked'] = 'true';
    });

    return window.player.volume();
  });

  expect(audible).toBe(60);
  await button.click();
  await expect(page.locator('body')).toHaveAttribute('data-blocked', 'true');
  expect(await page.evaluate(() => window.player.volume())).toBe(audible);
});

// access-and-input/modal-pause
test('Closing help resumes only a movie it interrupted', async ({ page }) => {
  const paused = () => page.evaluate(() => window.player.videoElement?.paused);

  await page.evaluate(async () => {
    await window.player.play();
    await window.player.pause();
  });

  await help(page);
  await page.keyboard.press('Escape');
  await expect(page.locator(dialog)).not.toHaveClass(/keybinds-dialog-visible/);
  expect(await paused()).toBe(true);

  await page.evaluate(() => window.player.play());
  expect(await paused()).toBe(false);
  await help(page);
  expect(await paused()).toBe(true);
  await page.keyboard.press('Escape');
  await expect.poll(paused).toBe(false);
});

test('An app can keep the movie playing during keyboard help', async ({ page }) => {
  await page.evaluate(async () => {
    const controls = window.player.getPluginById<DesktopUiPlugin>('desktop-ui');

    if (!controls)
      throw new Error('Missing desktop controls');

    controls.options({ pauseOnHelp: false });
    await window.player.play();
  });

  await help(page);
  expect(await page.evaluate(() => window.player.videoElement?.paused)).toBe(false);
  await page.keyboard.press('Escape');
  await expect(page.locator(dialog)).not.toHaveClass(/keybinds-dialog-visible/);
  expect(await page.evaluate(() => window.player.videoElement?.paused)).toBe(false);
});
