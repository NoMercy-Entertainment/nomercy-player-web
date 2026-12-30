import type { CDPSession, Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import './hls-line';

const blue = 'color=blue:s=160x90:r=12:d=3';
const split = `${blue},drawbox=x=0:y=0:w=80:h=90:color=red:t=fill`;

function encode(filter = blue, codec = 'libvpx-vp9', group = 120) {
  const output = test.info().outputPath(`${codec}.webm`);

  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    filter,
    '-threads',
    '1',
    '-c:v',
    codec,
    '-cpu-used',
    '8',
    '-g',
    String(group),
    '-y',
    output,
  ], { timeout: 10000 });

  return readFileSync(output);
}

function syncFrames(filter: string) {
  const input = test.info().outputPath('input.mp4');

  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    filter,
    '-c:v',
    'libx264',
    '-g',
    '24',
    '-sc_threshold',
    '0',
    '-bf',
    '0',
    input,
  ], { timeout: 10000 });

  return input;
}

function movie(filter: string, rotation = false) {
  const input = syncFrames(filter);
  const output = test.info().outputPath('movie.mp4');
  const edit = rotation
    ? ['-display_rotation', '90']
    : ['-ss', '0.5'];

  execFileSync('ffmpeg', [
    '-v',
    'error',
    ...edit,
    '-i',
    input,
    '-c',
    'copy',
    '-movflags',
    'faststart',
    output,
  ], { timeout: 10000 });

  return readFileSync(output);
}

async function start(page: Page, body: Buffer, image = '', extension = 'webm', styled = false) {
  const url = `/clip.${extension}`;

  await page.route(`**${url}`, (route) =>
    route.fulfill({
      body,
      contentType: `video/${extension}`,
    }));

  await page.goto('/e2e/fixture.html?defer');
  await page.addStyleTag({ url: '/src/plugins/desktop-ui/styles.css' });
  await page.addStyleTag({ content: 'body{margin:0} #player{width:100vw;height:100vh}' });

  if (styled) {
    await page.evaluate(async () => {
      const path = '/src/plugins/ass-subtitles/index.ts';
      const module: typeof import('../src/plugins/ass-subtitles') = await import(path);

      window.player.addPlugin(module.AssSubtitlesPlugin, {
        workerUrl: '/node_modules/@nomercy-entertainment/nomercy-libass/dist/worker/renderer.js',
      });
    });
  }

  await showClip(page, url, image, styled);
}

async function showClip(page: Page, url: string, image: string, styled: boolean) {
  await page.evaluate(async ({ url, image, styled }) => {
    window.player.setup({
      muted: true,
      autoAdvance: false,
      autoPlay: !image,
      playlist: [{
        id: 'clip',
        url,
        image,
        subtitles: styled
          ? [{
              id: 'one',
              label: 'Test',
              url: '/overlay.ass',
              default: true,
            }]
          : [],
      }],
    });

    await window.player.ready();
  }, {
    url,
    image,
    styled,
  });

  await page.waitForFunction(() => (window.player.videoElement?.readyState ?? 0) >= 2);
}

async function raster(page: Page, session?: CDPSession) {
  const input = session
    ? Buffer.from((await session.send('Page.captureScreenshot')).data, 'base64')
    : await page.locator('#player').screenshot();

  return execFileSync('ffmpeg', [
    '-v',
    'error',
    '-i',
    'pipe:0',
    '-vf',
    'scale=100:100:flags=neighbor',
    '-pix_fmt',
    'rgb24',
    '-f',
    'rawvideo',
    'pipe:1',
  ], {
    input,
    timeout: 5000,
  });
}

async function pixels(page: Page, session?: CDPSession) {
  const data = await raster(page, session);

  return (x: number, y: number) => {
    const index = (100 * y + x) * 3;

    return [...data.subarray(index, index + 3)].map((value) => Math.round(value / 255));
  };
}

const redPixel = [1, 0, 0];
const bluePixel = [0, 0, 1];
const blackPixel = [0, 0, 0];

async function dimensions(page: Page) {
  return page.evaluate(() => {
    const video = window.player.videoElement;

    return [video?.videoWidth, video?.videoHeight];
  });
}

// picture/keyframe-preview
test('a preview holds each single key frame for its listed interval', async ({ page }) => {
  const filter = 'color=blue:s=160x90:r=1/2:d=6,drawbox=color=red:t=fill:enable=\'eq(n,1)\'';

  await start(page, encode(filter, 'libvpx-vp9', 1));

  for (const second of [0.25, 1.5, 2.25, 3.5, 4.25]) {
    await page.waitForFunction((second) => window.player.time() >= second, second);
    const observed = await page.evaluate(() => {
      const video = window.player.videoElement;
      const context = document.createElement('canvas').getContext('2d');

      if (!video || !context)
        throw new Error('Missing preview');

      context.drawImage(video, 0, 0, 1, 1);
      const pixel = context.getImageData(0, 0, 1, 1).data.slice(0, 3);

      return {
        pixel: [...pixel].map((value) => Math.round(value / 255)),
        time: video.currentTime,
      };
    });
    const expected = second >= 2 && second < 4
      ? redPixel
      : bluePixel;

    expect(observed.time).toBeLessThan(second + 0.5);
    expect(observed.pixel).toEqual(expected);
  }
});

// picture/late-frames
test('late frames are dropped and the app receives the browser count', async ({ page }) => {
  await start(page, encode('testsrc2=s=64x36:r=120:d=8', 'libvpx'));
  await page.evaluate(() => window.player.playbackRate(4));
  await page.waitForFunction(() => window.player.videoElement?.ended);
  const result = await page.evaluate(() => {
    const quality = window.player.videoElement?.getVideoPlaybackQuality();

    return {
      dropped: quality?.droppedVideoFrames,
      reported: window.player.metrics().droppedFrames,
      position: window.player.time(),
    };
  });

  expect(result.position).toBeGreaterThan(7.9);
  expect(result.dropped).toBeGreaterThan(0);
  expect(result.reported).toBe(result.dropped);
});

// picture/av1
test('an AV1 movie presents frames through the end', async ({ page }) => {
  await start(page, encode(`${blue},drawbox=color=red:t=fill:enable='gte(t,2)'`, 'libaom-av1'));
  const first = await pixels(page);

  expect(first(50, 50)).toEqual(bluePixel);
  await page.waitForFunction(() => window.player.videoElement?.ended);
  const last = await pixels(page);

  expect(last(50, 50)).toEqual(redPixel);
  expect(await page.evaluate(() => window.player.metrics().presentedFrames)).toBeGreaterThan(1);
});

// picture/vp9-depth
test('ten bit VP9 preserves the colors on each side', async ({ page }) => {
  await start(page, encode(`${split},format=yuv420p10le`));
  const sample = await pixels(page);

  expect(sample(20, 50)).toEqual(redPixel);
  expect(sample(80, 50)).toEqual(bluePixel);
});

// picture/odd-size
test('odd VP9 dimensions keep both edges and the center seam', async ({ page }) => {
  await start(page, encode(`${split},format=yuv444p,scale=161:91,setsar=1`));
  const sample = await pixels(page);

  expect(await dimensions(page)).toEqual([161, 91]);

  expect([1, 48, 52, 98].map((x) => sample(x, 50))).toEqual([
    redPixel,
    redPixel,
    bluePixel,
    bluePixel,
  ]);
});

// picture/last-frame
test('the last picture keeps its dimensions after playback ends', async ({ page }) => {
  await start(page, encode());

  expect(await dimensions(page)).toEqual([160, 90]);
  await page.waitForFunction(() => window.player.videoElement?.ended);

  expect(await dimensions(page)).toEqual([160, 90]);
  const sample = await pixels(page);

  expect(sample(50, 50)).toEqual(bluePixel);
});

// picture/pixel-ratio
test('wide source pixels double the displayed width', async ({ page }) => {
  await start(page, encode('color=blue:s=100x100:d=3,setsar=2/1'));
  const sample = await pixels(page);

  expect(await page.evaluate(() => window.player.videoRect())).toMatchObject({
    width: 1280,
    height: 640,
    y: 40,
  });

  expect(sample(50, 3)).toEqual(blackPixel);
  expect(sample(50, 7)).toEqual(bluePixel);
});

// picture/rotation
test('a rotated movie puts the left half at the bottom', async ({ page }) => {
  await start(page, movie(split, true), '', 'mp4');
  const sample = await pixels(page);

  expect(sample(50, 20)).toEqual(bluePixel);
  expect(sample(50, 80)).toEqual(redPixel);
});

// picture/rotation
test('a quarter turn swaps the displayed width and height', async ({ page }) => {
  await start(page, movie(split, true), '', 'mp4');

  expect(await dimensions(page)).toEqual([90, 160]);

  expect(await page.evaluate(() => window.player.videoRect())).toMatchObject({
    width: 405,
    height: 720,
  });
});

// picture/edit-list
test('an edit hides the sync picture before the selected start', async ({ page }) => {
  const filter = `${blue},drawbox=color=red:t=fill:enable='lt(t,0.5)'`;

  await start(page, movie(filter), '', 'mp4');
  await page.evaluate(() => window.player.pause());
  const sample = await pixels(page);

  expect(await page.evaluate(() => window.player.time())).toBeLessThan(0.5);
  expect(sample(50, 50)).toEqual(bluePixel);
});

// picture/portrait
test('portrait video fills a tall viewport without landscape overflow', async ({ page }) => {
  await page.setViewportSize({
    width: 360,
    height: 640,
  });

  await start(page, encode('color=blue:s=90x160:d=3'));
  const sample = await pixels(page);

  expect(await page.locator('#player video').boundingBox()).toEqual({
    x: 0,
    y: 0,
    width: 360,
    height: 640,
  });

  expect(sample(1, 1)).toEqual(bluePixel);
  expect(sample(98, 98)).toEqual(bluePixel);
});

// picture/rotation
test('rotating a fullscreen player keeps the image centered', async ({ page }) => {
  await start(page, encode());
  await page.evaluate(() => window.player.fullscreen(true));
  await page.waitForFunction(() => document.fullscreenElement?.id === 'player');
  const session = await page.context().newCDPSession(page);

  await session.send('Emulation.setDeviceMetricsOverride', {
    width: 360,
    height: 640,
    deviceScaleFactor: 1,
    mobile: false,
    screenOrientation: {
      type: 'portraitPrimary',
      angle: 0,
    },
  });

  await page.waitForFunction(() => window.innerWidth === 360);
  const sample = await pixels(page, session);

  expect([32, 35, 65, 68].map((y) => sample(50, y))).toEqual([
    blackPixel,
    bluePixel,
    bluePixel,
    blackPixel,
  ]);

  const rect = await page.evaluate(() => window.player.videoRect());

  expect(rect?.x).toBe(0);
  expect(rect?.y).toBe(219);
});

function poster(width: number, height: number) {
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height
    }"><rect width="100%" height="100%" fill="red"/></svg>`,
  )}`;
}

// picture/poster-ratio
test('tall and wide posters preserve their proportions', async ({ page }) => {
  await page.setViewportSize({
    width: 400,
    height: 400,
  });

  const clip = encode();

  for (const tall of [true, false]) {
    const image = tall
      ? poster(100, 200)
      : poster(200, 100);

    await start(page, clip, image);
    const sample = await pixels(page);
    const across = [23, 26, 74, 77].map((offset) =>
      tall
        ? sample(offset, 50)
        : sample(50, offset));

    expect(across).toEqual([blackPixel, redPixel, redPixel, blackPixel]);
    expect(sample(26, 26)).toEqual(redPixel);
    expect(sample(74, 74)).toEqual(redPixel);
  }
});

// picture/poster-handoff
test('the first playing frame replaces the poster', async ({ page }) => {
  await start(page, encode(), poster(160, 90));
  const before = await pixels(page);

  expect(before(50, 50)).toEqual(redPixel);
  await page.evaluate(() => window.player.play());
  await page.waitForFunction(() => window.player.time() > 0);
  const after = await pixels(page);

  expect(after(50, 50)).toEqual(bluePixel);
});

const nextUrl = '/next.webm';

async function switchTitle(page: Page) {
  await page.evaluate((url) => {
    window.player.playNow([{
      id: 'next',
      url,
    }]);
  }, nextUrl);
}

// picture/first-frame
test('the previous picture stays hidden while the new title loads', async ({ page }) => {
  await start(page, encode());
  const before = await pixels(page);

  expect(before(50, 50)).toEqual(bluePixel);
  const pendingRequests = new Set<import('@playwright/test').Route>();

  await page.route(`**${nextUrl}`, (route) => {
    pendingRequests.add(route);
  });

  await switchTitle(page);
  await expect.poll(() => pendingRequests.size).toBeGreaterThan(0);
  const pending = await pixels(page);

  for (const route of pendingRequests) {
    await route.abort();
  }

  expect(pending(50, 50)).toEqual(blackPixel);
});

// picture/flush
test('queued frames never cover the next title after a reset', async ({ page }) => {
  await start(page, encode());

  await page.waitForFunction(() => {
    const video = window.player.videoElement;

    return video?.buffered.length && video.buffered.end(0) - video.currentTime > 1;
  });

  const body = encode('color=red:s=160x90:r=12:d=2', 'libvpx');

  await page.route(`**${nextUrl}`, (route) =>
    route.fulfill({
      body,
      contentType: 'video/webm',
    }));

  await switchTitle(page);

  await page.waitForFunction((url) => {
    const video = window.player.videoElement;

    return video?.currentSrc.endsWith(url) && video.readyState >= 2;
  }, nextUrl);

  const frames = await page.evaluate(collectFrames);

  expect(frames.length).toBeGreaterThan(5);
  expect(Math.min(...frames)).toBeGreaterThan(200);
});

function collectFrames() {
  const video = window.player.videoElement;
  const context = document.createElement('canvas').getContext('2d');

  if (!video || !context)
    throw new Error('Missing video output');

  return new Promise<number[]>((resolve, reject) => {
    const frames: number[] = [];
    const timer = setTimeout(() => reject(new Error('No end of stream')), 6000);

    const sample = () => {
      context.drawImage(video, 0, 0, 1, 1);
      frames.push(context.getImageData(0, 0, 1, 1).data[0] ?? 0);
      video.requestVideoFrameCallback(sample);
    };

    video.addEventListener('ended', () => {
      clearTimeout(timer);
      resolve(frames);
    }, { once: true });

    sample();
  });
}

function dialogue(layer: number, drawing: string) {
  return `Dialogue: ${layer},0:00:00.00,0:00:20.00,Default,,0,0,0,,${drawing}`;
}

function box(color: string, left: number) {
  return `{\\an7\\pos(${left},45)\\bord0\\shad0\\1c&H${color
  }&\\p1}m 0 0 l 120 0 120 90 0 90`;
}

async function styledPicture(page: Page, lines: string[], encoding = 'utf8') {
  const script = [
    '[Script Info]',
    'ScriptType: v4.00+',
    'PlayResX: 320',
    'PlayResY: 180',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
    ...lines,
  ].join('\n');
  const body = encoding === 'utf8'
    ? Buffer.from(script)
    : Buffer.from(`\uFEFF${script}`, 'utf16le');

  if (encoding === 'big') {
    body.swap16();
  }

  await page.route('**/overlay.ass', (route) =>
    route.fulfill({
      body,
      contentType: 'text/plain',
    }));

  await start(page, encode('color=blue:s=320x180:r=6:d=20'), '', 'webm', true);
  await page.evaluate(() => window.player.subtitle(0));
}

const red = box('0000FF', 60);
const green = box('00FF00', 140);
const greenPixel = [0, 1, 0];

// subtitles/styled-layers
test('higher subtitle layers cover lower ones regardless of file order', async ({ page }) => {
  await styledPicture(page, [dialogue(3, red), dialogue(1, green)]);

  await expect.poll(async () => {
    const sample = await pixels(page);

    return [30, 50, 70].map((x) => sample(x, 50));
  }).toEqual([redPixel, redPixel, greenPixel]);
});

// picture/layer-order
test('overlapping drawings on one layer follow the supplied order', async ({ page }) => {
  await styledPicture(page, [dialogue(1, red), dialogue(1, green)]);

  await expect.poll(async () => {
    const sample = await pixels(page);

    return [30, 50, 70].map((x) => sample(x, 50));
  }).toEqual([redPixel, greenPixel, greenPixel]);
});

// picture/overlay-blend
test('transparent overlay pixels preserve the movie underneath', async ({ page }) => {
  await styledPicture(page, [dialogue(1, red), dialogue(2, `{\\alpha&HFF&}${green}`)]);

  await expect.poll(async () => {
    const sample = await pixels(page);

    return [30, 50, 70].map((x) => sample(x, 50));
  }).toEqual([redPixel, redPixel, bluePixel]);
});

async function glyphs(page: Page) {
  const picture = await raster(page);

  const redChannel = picture.filter((value, index) => index % 3 === 0);

  return Buffer.from(redChannel.map((value) => Number(value > 150)));
}

// subtitles/utf16
test('both byte orders of UTF-16 render the same accented text as UTF-8', async ({ page }) => {
  const lines = [dialogue(0, '{\\an5\\pos(160,90)\\fs36}Café Noël')];

  await styledPicture(page, lines);
  await expect.poll(async () => (await glyphs(page)).indexOf(1)).toBeGreaterThan(0);
  const reference = await glyphs(page);

  expect(reference.filter(Boolean).length).toBeGreaterThan(30);

  for (const order of ['little', 'big']) {
    await styledPicture(page, lines, order);

    await expect.soft.poll(async () => (await glyphs(page)).equals(reference), {
      message: `${order} endian glyphs`,
    }).toBe(true);
  }
});
