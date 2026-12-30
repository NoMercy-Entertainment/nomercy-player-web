import type { LocalStorageBackend } from '@nomercy-entertainment/nomercy-player-core';
import type { Page } from '@playwright/test';
import type { DesktopUiPlugin } from '../src/plugins/desktop-ui';
import { expect, test } from '@playwright/test';

const picture = '/e2e/media/sample.mp4';

declare global {
  interface Window {
    LocalStorageBackend: typeof LocalStorageBackend;
  }
}

async function open(page: Page) {
  await page.goto('/e2e/fixture-full.html');
  await page.waitForFunction(() => window.__playerReady);
}

async function captions(page: Page, remember: boolean) {
  await open(page);

  await page.evaluate(async (picture) => {
    const { player } = window;
    const full = {
      id: 'full',
      label: 'English (Full)',
      type: 'full',
      language: 'eng',
      url: new URL('/e2e/media/sample.vtt', location.href).href,
    };
    const signs = {
      ...full,
      id: 'sign',
      label: 'English (Sign)',
      type: 'sign',
      url: '/sign.vtt',
    };

    player.setup({
      storage: new window.LocalStorageBackend(),
      autoPlay: false,
      muted: true,
      playlist: [{
        id: 'episode',
        url: new URL(picture, location.href).href,
        subtitles: [signs, full],
      }],
    });

    await player.ready();
  }, picture);

  await page.waitForFunction(() => (window.player.videoElement?.readyState ?? 0) >= 2);

  if (remember) {
    await page.evaluate(() => window.player.subtitle(1));
  }

  await expect(page.locator('.subtitle-text')).toHaveText('First cue line');
}

test('SUBS-12 restores the visible Full VTT after restart with signs first', async ({ page }) => {
  await captions(page, true);
  await captions(page, false);
  expect(await page.evaluate(() => window.player.subtitle()?.track.id)).toBe('full');
});

test('SUBS-15 sizes the line to the picture inside a wider container', async ({ page }) => {
  await captions(page, true);
  const sizes = await page.evaluate(() => {
    const { player } = window;
    const text = document.querySelector('.subtitle-text');

    if (!text)
      throw new Error('Missing line');

    player.subtitleStyle({ fontSize: 100 });

    return [360, 720].map((height) => {
      player.container.style.width = '1600px';
      player.container.style.height = `${height}px`;
      player.emit('videoRect', { rect: player.videoRect() });

      return getComputedStyle(text).fontSize;
    });
  });

  expect(sizes).toEqual(['16px', '32px']);
});

async function darkness(page: Page, selector = '.subtitle-text') {
  const image = selector === styled
    ? await page.screenshot({
        clip: {
          x: 810,
          y: 465,
          width: 300,
          height: 150,
        },
      })
    : await page.locator(selector).screenshot();

  return page.evaluate(async (data) => {
    const response = await fetch(`data:image/png;base64,${data}`);
    const bitmap = await createImageBitmap(await response.blob());
    const canvas = document.createElement('canvas');

    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d');

    if (!context)
      throw new Error('Missing canvas');

    context.drawImage(bitmap, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let total = 0;

    pixels.forEach((value, index) => {
      const x = (index / 4) % canvas.width;
      const y = Math.floor(index / 4 / canvas.width);
      const interior = x >= 2 && x < canvas.width - 2 && y >= 2 && y < canvas.height - 2;

      if (index % 4 === 0 && interior) {
        total += 255 - value;
      }
    });

    return total;
  }, image.toString('base64'));
}

test('SUBS-17 paints six distinct edges on one live line', async ({ page }) => {
  await captions(page, true);
  await page.addStyleTag({ content: '.subtitle-overlay { z-index: 9999 !important }' });
  const samples = new Map<string, number>();
  const edges = ['none', 'uniform', 'textShadow', 'dropShadow', 'raised', 'depressed'] as const;

  for (const edge of edges) {
    await page.evaluate((edgeStyle) => {
      window.player.subtitleStyle({
        edgeStyle,
        backgroundColor: 'white',
        backgroundOpacity: 100,
        textColor: 'white',
        textOpacity: 100,
      });
    }, edge);

    samples.set(edge, await darkness(page));
  }

  expect(samples.get('none')).toBe(0);
  expect(samples.get('uniform')).toBeGreaterThan(0);
  expect(samples.get('textShadow')).toBeGreaterThan(Number(samples.get('uniform')));
  expect(new Set(samples.values()).size).toBe(6);
});

test('SUBS-18 repaints all style fields on the current text and area', async ({ page }) => {
  await captions(page, true);
  const actual = await page.locator('.subtitle-text').evaluate((text) => {
    window.player.subtitleStyle({
      fontFamily: 'monospace',
      fontSize: 150,
      edgeStyle: 'raised',
      textColor: 'red',
      textOpacity: 50,
      areaColor: 'blue',
      windowOpacity: 100,
      backgroundColor: 'white',
      backgroundOpacity: 0,
    });

    const style = getComputedStyle(text);
    const area = text.closest('.subtitle-area');

    if (!area)
      throw new Error('Missing area');

    return [
      style.fontFamily,
      style.fontSize,
      style.color,
      style.backgroundColor,
      getComputedStyle(area).backgroundColor,
      style.textShadow,
    ];
  });

  expect(actual).toEqual([
    'monospace',
    '24px',
    'rgba(255, 0, 0, 0.5)',
    'rgba(255, 255, 255, 0)',
    'rgb(0, 0, 255)',
    'rgba(0, 0, 0, 0.5) -1px -1px 2px',
  ]);
});

function exerciseSetting(row: number) {
  const { player } = window;
  const ui = player.getPluginById<DesktopUiPlugin>('desktop-ui');
  const text = document.querySelector<HTMLElement>('.subtitle-text');
  const area = text?.parentElement;
  const buttons = () =>
    document.querySelectorAll<HTMLButtonElement>('.subtitleSettings-scroll-container button');

  if (!ui || !text || !area)
    throw new Error('Missing subtitle surface');

  ui.openSubMenu('subtitleSettings');
  buttons()[row]?.click();
  const total = buttons().length;
  const styles = new Set<string>();
  let changes = 0;

  const count = () => {
    changes++;
  };

  player.on('subtitleStyle', count);

  for (let i = 0; i < total; i++) {
    buttons()[i]?.click();
    styles.add(text.style.cssText + area.style.cssText);
  }

  player.off('subtitleStyle', count);
  ui.closeAllMenus();

  return {
    changes,
    styles: styles.size,
    active: text.isConnected && text.textContent === 'First cue line',
  };
}

for (const width of [390, 1280, 1920]) {
  test(`SUBS-17 paints every menu choice exactly once at ${width}px`, async ({ page }) => {
    const height = width === 390
      ? 844
      : width * 9 / 16;

    await page.setViewportSize({
      width,
      height,
    });

    await captions(page, true);

    await page.evaluate((width) => {
      window.player.container.style.width = `${width}px`;
      window.player.container.style.height = `${width * 9 / 16}px`;
    }, width);

    const counts = [5, 7, 11, 5, 6, 11, 5, 11, 5];

    for (const [row, choices] of counts.entries()) {
      const result = await page.evaluate(exerciseSetting, row);

      expect(result).toEqual({
        changes: choices,
        styles: choices,
        active: true,
      });
    }
  });
}

const workerUrl = '/node_modules/@nomercy-entertainment/nomercy-libass/dist/worker/renderer.js';
const styled = '.nomercy-libass-box';

function scriptFor(id: string) {
  const x = id === 'one'
    ? 100
    : 200;
  const bars = Array.from({ length: 10 }, (_, index) => {
    const left = index * 2;

    return `m ${left} 0 l ${left + 1} 0 ${left + 1} 30 ${left} 30`;
  });
  const prefix = 'Dialogue: 0,0:00:00.20,0:00:02.50,Default,,0,0,0,,';

  return [
    '[Script Info]',
    'ScriptType: v4.00+',
    'PlayResX: 1920',
    'PlayResY: 1080',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
    `${prefix}{\\an7\\pos(${x},100)\\bord0\\shad0\\p1}${bars.join(' ')}`,
    `${prefix}{\\an5\\pos(960,540)\\fs90}${id}`,
  ].join('\n');
}

async function startStyled(page: Page) {
  await open(page);

  await page.addStyleTag({
    content: '#player {width:1920px;height:1080px} .nomercy-libass-box {background:black;z-index:9999}',
  });

  await page.evaluate(async ({ picture, workerUrl }) => {
    const { player } = window;

    player.addPlugin(window.AssSubtitlesPlugin, {
      workerUrl,
      aheadRendering: true,
    });

    player.setup({
      muted: true,
      autoPlay: false,
      playlist: ['one', 'two'].map((id) => ({
        id,
        url: new URL(`${picture}?${id}`, location.href).href,
        subtitles: [{
          id: 'full',
          label: 'English',
          language: 'eng',
          url: new URL(`/${id}.ass`, location.href).href,
        }],
      })),
    });

    await player.ready();
  }, {
    picture,
    workerUrl,
  });
}

async function visit(page: Page, id: string, initial: boolean) {
  const requested = page.waitForRequest(`**/${id}.ass`);

  if (initial) {
    await page.waitForFunction(() => (window.player.videoElement?.readyState ?? 0) >= 2);
    await page.evaluate(() => window.player.subtitle(0));
  } else {
    await page.evaluate((id) => {
      void window.player.item(id, { autoplay: false });
    }, id);
  }

  await requested;

  await page.waitForFunction((id) => {
    const video = window.player.videoElement;

    return video && video.readyState >= 2 && video.currentSrc.endsWith(`?${id}`);
  }, id);

  await page.waitForFunction((id) => {
    const plugin = window.player.getPlugin(window.AssSubtitlesPlugin);

    return plugin?.subtitle()?.endsWith(`/${id}.ass`) && plugin.renderer()?.stats().frames;
  }, id);
}

async function seekPicture(page: Page, seconds: number) {
  await page.evaluate(async (seconds) => {
    const { player } = window;

    await player.time(seconds);
  }, seconds);

  await page.waitForFunction((seconds) => {
    const video = window.player.videoElement;

    return video && !video.seeking && video.currentTime === seconds;
  }, seconds);
}

async function stripe(page: Page, x: number) {
  const image = await page.screenshot({
    clip: {
      x,
      y: 112,
      width: 20,
      height: 1,
    },
  });

  return page.evaluate(async (data) => {
    const response = await fetch(`data:image/png;base64,${data}`);
    const bitmap = await createImageBitmap(await response.blob());
    const context = document.createElement('canvas').getContext('2d');

    if (!context)
      throw new Error('Missing canvas');

    context.drawImage(bitmap, 0, 0);

    return [...context.getImageData(0, 0, 20, 1).data]
      .filter((_value, index) => index % 4 === 0)
      .map((red) => Number(red > 127))
      .join('');
  }, image.toString('base64'));
}

test.describe('receiver picture', () => {
  test.use({
    viewport: {
      width: 1920,
      height: 1080,
    },
  });

  test('SUBS-9 delayed tracks keep one-pixel lines on each first due picture', async ({ page }) => {
    await page.route('**/*.ass', async (route) => {
      const id = new URL(route.request().url()).pathname.slice(1, -4);

      await page.waitForFunction((id) => {
        const video = window.player.videoElement;

        return video && video.readyState >= 2 && video.currentSrc.endsWith(`?${id}`);
      }, id);

      await route.fulfill({
        contentType: 'text/plain',
        body: scriptFor(id),
      });
    });

    await startStyled(page);

    const dialogue = new Map<string, number>();

    for (const [index, id] of ['one', 'two', 'one', 'two'].entries()) {
      await visit(page, id, index === 0);
      await expect(page.locator(styled)).toHaveAttribute('width', '1920');
      await expect(page.locator(styled)).toHaveAttribute('height', '1080');
      const x = id === 'one'
        ? 100
        : 200;

      await seekPicture(page, 0.133333);
      expect(await stripe(page, x)).toBe('0'.repeat(20));
      const blank = await darkness(page, styled);

      await seekPicture(page, 0.2);
      await expect.poll(() => stripe(page, x)).toBe('10'.repeat(10));
      expect(await stripe(page, 300 - x)).toBe('0'.repeat(20));
      const ink = blank - await darkness(page, styled);

      expect(ink).toBeGreaterThan(0);
      expect(ink).toBe(dialogue.get(id) ?? ink);
      dialogue.set(id, ink);
    }

    expect(dialogue.get('one')).not.toBe(dialogue.get('two'));
    await page.evaluate(() => window.player.subtitle(null));
    expect(await stripe(page, 200)).toBe('0'.repeat(20));
  });
});

const bracketMs = 1400;
const samplePeriod = 1000 / 15;

function delayed(intervals: number[], refreshMs: number) {
  return intervals.some((gap) => gap > samplePeriod + refreshMs + 1);
}

function denseSign() {
  const signs = Array.from({ length: 32 }, (_, index) => {
    const y = 40 + index * 30;

    return `Dialogue: 1,0:00:01.40,0:00:02.30,Default,,0,0,0,,` +
      `{\\move(300,${y},1200,${y})\\fs28}[phone]`;
  });

  const header = scriptFor('one').split('Dialogue:')[0];

  return [header, ...signs].join('\n');
}

async function shot() {
  const { player } = window;
  const renderer = player.getPlugin(window.AssSubtitlesPlugin)?.renderer();
  const video = player.videoElement;

  if (!renderer || !video)
    throw new Error('Missing renderer or picture');

  const path = '/e2e/ass-probe.ts';
  const probe: typeof import('./ass-probe') = await import(path);
  const waits: number[] = [];
  const waiting = () => waits.push(video.currentTime * 1000);

  player.on('waiting', waiting);
  player.on('stalled', waiting);

  try {
    const { rows, result } = await probe.measure(video, renderer);

    return {
      rows,
      waits,
      refreshMs: result.refreshMs,
      peakMs: result.maxMs,
    };
  } finally {
    player.off('waiting', waiting);
    player.off('stalled', waiting);
  }
}

test('SUBS-26 no missed frame or false waiting before the bracket', async ({ page }) => {
  await page.route('**/one.ass', (route) =>
    route.fulfill({
      contentType: 'text/plain',
      body: denseSign(),
    }));

  await startStyled(page);
  await visit(page, 'one', true);
  const {
    rows,
    waits,
    refreshMs,
    peakMs,
  } = await page.evaluate(shot);

  await test.info().attach('Subtitle timing', {
    body: JSON.stringify({
      peakMs,
      refreshMs,
      rows,
    }),
    contentType: 'application/json',
  });

  expect(peakMs).toBeLessThan(samplePeriod);
  const start = bracketMs - 5 * samplePeriod;
  const inShot = (time: number) => time >= start - 1 && time <= bracketMs + 1;
  const frames = rows.filter((row) => inShot(row.mediaMs));
  const intervals = frames.slice(1).map((frame, index) => {
    const previous = frames[index];

    if (!previous)
      throw new Error('Missing previous frame');

    return frame.expectedMs - previous.expectedMs;
  });

  expect(frames.map((frame) => Math.round(frame.mediaMs))).toEqual([
    1067,
    1133,
    1200,
    1267,
    1333,
    1400,
  ]);

  expect(waits.filter(inShot)).toEqual([]);
  expect(frames[5]?.kind).toBe('frame');
  expect(delayed(intervals, refreshMs)).toBe(false);
  const stalled = intervals.map((value, index) =>
    index === intervals.length - 1
      ? value + 2 * refreshMs
      : value);

  expect(delayed(stalled, refreshMs)).toBe(true);
});
