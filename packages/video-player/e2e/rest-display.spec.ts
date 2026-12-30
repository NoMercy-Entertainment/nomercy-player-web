import type { Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';
import './hls-line';

async function openControls(page: Page, source = 'video') {
  const audio = source === 'audio';
  const url = audio
    ? '/tone.webm'
    : '/picture.webm';
  const input = audio
    ? ['sine=duration=20', '-c:a', 'libopus']
    : ['color=blue:s=160x90:r=8:d=20', '-c:v', 'libvpx-vp9'];
  const body = execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    ...input,
    '-f',
    'webm',
    'pipe:1',
  ], { timeout: 10000 });

  await page.route(`**${url}`, (route) =>
    route.fulfill({
      body,
      contentType: audio
        ? 'audio/webm'
        : 'video/webm',
    }));

  await page.goto('/e2e/fixture.html?defer');
  await page.addStyleTag({ url: '/src/plugins/desktop-ui/styles.css' });
  await page.addStyleTag({ content: 'body{margin:0} #player{width:100vw;height:100vh}' });

  await page.evaluate(mount, source === 'empty'
    ? ''
    : url);

  if (source !== 'empty') {
    await page.waitForFunction(() => window.player.time() > 0);
  }
}

async function mount(url: string) {
  const path = '/src/plugins/desktop-ui/index.ts';
  const module: typeof import('../src/plugins/desktop-ui') = await import(path);
  const { player } = window;

  player.addPlugin(module.DesktopUiPlugin, { buttons: { pip: true } });

  player.setup({
    muted: true,
    autoPlay: Boolean(url),
    playlist: url
      ? [{
          id: 'one',
          url,
        }]
      : [],
  });

  await player.ready();
  player.backend();
}

async function fullscreen(page: Page) {
  await page.evaluate(() => window.player.fullscreen(true));
  await page.waitForFunction(() => document.fullscreenElement?.id === 'player');
}

async function floating(page: Page) {
  await page.evaluate(() => window.player.pip(true));
  await page.waitForFunction(() => Boolean(document.pictureInPictureElement));
}

async function unavailable(page: Page) {
  return page.locator('#pip').evaluate((button) => {
    if (!(button instanceof HTMLButtonElement))
      throw new TypeError('Missing picture in picture control');

    return button.disabled || button.getClientRects().length === 0;
  });
}

// picture/control-alignment
test('time and transport icons share a vertical center', async ({ page }) => {
  await openControls(page);
  const elements = page.locator('#current-time, #remaining-time, #playback svg, #volume svg');
  const centers = await elements.evaluateAll((items) => items.map((item) => {
    const rect = item.getBoundingClientRect();

    if (!rect.height)
      throw new Error('Hidden control');

    return rect.top + rect.height / 2;
  }));

  expect(centers).toHaveLength(4);
  expect(Math.max(...centers) - Math.min(...centers)).toBeLessThanOrEqual(1);
});

// picture/fullscreen-denied
test('a denied fullscreen request leaves the controls usable', async ({ page }) => {
  const errors: string[] = [];

  page.on('pageerror', (error) =>
    errors.push(error.message));

  await openControls(page);

  await page.locator('#player').evaluate((element) => {
    element.requestFullscreen = () => Promise.reject(new TypeError('Fullscreen denied'));
  });

  await page.locator('#fullscreen').click();
  await page.locator('#playback').click();
  await page.waitForFunction(() => window.player.videoElement?.paused);
  await page.locator('#playback').click();
  await page.waitForFunction(() => window.player.videoElement?.paused === false);

  expect(errors).toEqual([]);
  expect(await page.evaluate(() => window.player.fullscreen())).toBe('off');
});

// picture/fullscreen-fallback
test('a video-only fullscreen platform can still expand the picture', async ({ page }) => {
  await page.addInitScript(() => {
    const enter = Element.prototype.requestFullscreen;

    Object.defineProperty(HTMLVideoElement.prototype, 'webkitEnterFullscreen', {
      value(this: HTMLVideoElement) {
        void enter.call(this);
      },
    });

    Reflect.deleteProperty(Element.prototype, 'requestFullscreen');
  });

  await openControls(page);
  await page.evaluate(() => window.player.fullscreen(true));

  await expect.poll(() => page.evaluate(() =>
    document.fullscreenElement === window.player.videoElement)).toBe(true);
});

// picture/fullscreen-state
test('another video entering fullscreen leaves this player in normal view', async ({ page }) => {
  await openControls(page);

  await page.evaluate(async () => {
    const other = document.body.appendChild(document.createElement('video'));

    await other.requestFullscreen();
  });

  expect(await page.evaluate(() => window.player.fullscreen())).toBe('off');
});

// picture/one-control-bar
test('fullscreen shows the player controls without a second native bar', async ({ page }) => {
  await openControls(page);
  await fullscreen(page);
  await page.mouse.move(400, 300);

  await expect(page.locator('#playback')).toBeVisible();
  await expect(page.locator('#player video')).toHaveJSProperty('controls', false);
});

// picture/pip-audio
test('an audio stream has no video popout control', async ({ page }) => {
  await openControls(page, 'audio');

  expect(await page.evaluate(() => window.player.videoElement?.videoWidth)).toBe(0);
  expect(await unavailable(page)).toBe(true);
});

// picture/pip-support
test('the popout becomes unavailable when the video disallows it', async ({ page }) => {
  await openControls(page);

  expect(await unavailable(page)).toBe(false);

  await page.locator('#player video').evaluate((video) => {
    video.setAttribute('disablepictureinpicture', '');
  });

  await expect.poll(() => unavailable(page)).toBe(true);
});

// picture/pip-ready
test('a video without metadata cannot claim a floating picture', async ({ page }) => {
  await openControls(page, 'empty');

  expect(await page.evaluate(() => window.player.videoElement?.readyState)).toBe(0);
  await page.evaluate(() => window.player.pip(true));

  expect(await page.evaluate(() => window.player.pip())).toBe('off');
  await expect(page.locator('#pip')).not.toHaveClass(/is-active/);
});

// picture/pip-policy
test('a system ban keeps the picture in the normal player', async ({ page }) => {
  await page.route('**/fixture.html?defer', async (route) => {
    const response = await route.fetch();
    const headers = {
      ...response.headers(),
      'permissions-policy': 'picture-in-picture=()',
    };

    await route.fulfill({
      response,
      headers,
    });
  });

  await openControls(page);

  expect(await page.evaluate(() => document.pictureInPictureEnabled)).toBe(false);
  await page.evaluate(() => window.player.pip(true));

  expect(await page.evaluate(() => document.pictureInPictureElement)).toBeNull();
  expect(await page.evaluate(() => window.player.pip())).toBe('off');
});

// picture/pip-detach
test('removing the player closes its floating video', async ({ page }) => {
  await openControls(page);
  await floating(page);

  await page.evaluate(async () => {
    await window.player.dispose();
    document.getElementById('player')?.remove();
  });

  const floatingVideo = () => page.evaluate(() => Boolean(document.pictureInPictureElement));

  await expect.poll(floatingVideo).toBe(false);
});

// picture/pip-external
test('closing the floating video outside the player resets its button', async ({ page }) => {
  await openControls(page);
  await floating(page);

  await expect(page.locator('#pip')).toHaveClass(/is-active/);
  await page.evaluate(() => document.exitPictureInPicture());
  await expect(page.locator('#pip')).not.toHaveClass(/is-active/);
  expect(await page.evaluate(() => window.player.pip())).toBe('off');
});

// picture/pip-fullscreen, picture/exclusive-modes
test('each display mode closes the previous mode before entering', async ({ page }) => {
  await openControls(page);
  await floating(page);
  const changes = await page.evaluateHandle(() => {
    const events: string[] = [];
    const video = window.player.videoElement;

    video?.addEventListener('leavepictureinpicture', () =>
      events.push('inline'));

    video?.addEventListener('enterpictureinpicture', () =>
      events.push('floating'));

    document.addEventListener('fullscreenchange', () => {
      events.push(document.fullscreenElement
        ? 'full'
        : 'window');
    });

    return events;
  });

  await fullscreen(page);
  await expect.soft.poll(() => changes.jsonValue()).toEqual(['inline', 'full']);

  await page.evaluate(async () => {
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture();
    }
  });

  await changes.evaluate((events) => {
    events.length = 0;
  });

  await floating(page);
  await expect.poll(() => changes.jsonValue()).toEqual(['window', 'floating']);
});
