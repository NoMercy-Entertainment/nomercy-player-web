import type { MediaSessionPlugin } from '@nomercy-entertainment/nomercy-player-core/plugins/media-session';
import type { Page, TestInfo } from '@playwright/test';
import type { NMMusicPlayer } from '../src/index';
import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    playerBasic: NMMusicPlayer;
    MediaSessionPlugin: typeof MediaSessionPlugin;
    meter: AnalyserNode;
  }
}

function tone(output: string, options: string[] = [], duration = 8) {
  const pitch = 'aevalsrc=0.2*sin(2*PI*if(lt(t\\,4)\\,440\\,880)*t)';

  return execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    `${pitch}:d=${duration}`,
    ...options,
    output,
  ], {
    timeout: 8000,
    maxBuffer: 4000000,
  });
}

async function mount(page: Page) {
  await page.goto('/e2e/fixture-audio.html');
  await page.waitForFunction(() => !!window.playerBasic);
}

async function listen(page: Page, url: string) {
  await mount(page);

  await page.evaluate(async (source) => {
    const player = window.playerBasic;
    const context = new AudioContext();
    const meter = context.createAnalyser();
    const element = player.backend().mediaElement();

    element.crossOrigin = 'anonymous';

    const input = context.createMediaElementSource(element);
    const silent = context.createGain();

    silent.gain.value = 0;

    input.connect(meter).connect(silent)
      .connect(context.destination);

    window.meter = meter;
    await context.resume();

    player.playNow([{
      id: 'song',
      url: source,
    }]);
  }, url);
}

function frequency(page: Page) {
  return page.evaluate(() => {
    const { meter } = window;
    const bins = new Uint8Array(meter.frequencyBinCount);

    meter.getByteFrequencyData(bins);

    return bins.indexOf(Math.max(...bins)) * meter.context.sampleRate / meter.fftSize;
  });
}

async function hear(page: Page, pitch: number) {
  await expect.poll(async () => Math.abs(await frequency(page) - pitch)).toBeLessThan(30);
}

async function jump(page: Page, target: number) {
  await page.evaluate((position) => window.playerBasic.time(position), target);

  await page.waitForFunction((position) =>
    window.playerBasic.time() > position + 0.1, target, { timeout: 2000 });

  expect(await page.evaluate(() => window.playerBasic.time())).toBeLessThan(target + 1);
}

function frameOffsets(path: string) {
  return execFileSync('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'packet=pos',
    '-of',
    'csv=p=0',
    path,
  ], {
    encoding: 'utf8',
    timeout: 5000,
  }).trim()
    .split(/\s+/)
    .map(Number);
}

// A FLAC seek point records a sample number, a byte offset from the first frame and its size.
function recording(info: TestInfo) {
  const path = info.outputPath('tone.flac');

  tone(path, ['-frame_size', '4096']);

  const source = readFileSync(path);
  const positions = frameOffsets(path);
  const table = Buffer.alloc(4 + 18 * 2);

  table.writeUInt8(3);
  table.writeUIntBE(36, 1, 3);

  for (const [index, frame] of [8, 60].entries()) {
    const base = 4 + index * 18;
    const offset = positions[frame];
    const first = positions[0];

    if (offset === undefined || first === undefined)
      throw new Error('Missing FLAC frame');

    table.writeBigUInt64BE(BigInt(frame * 4096), base);
    table.writeBigUInt64BE(BigInt(offset - first), base + 8);
    table.writeUInt16BE(4096, base + 16);
  }

  const afterStreamInfo = 42;

  const header = source.subarray(0, afterStreamInfo);

  return Buffer.concat([header, table, source.subarray(afterStreamInfo)]);
}

async function serveRecording(page: Page, extension: string, body: Buffer) {
  const url = `/tone.${extension}`;

  await page.route(`**${url}`, (route) => {
    const range = route.request().headers()['range'];
    const start = Number(range?.match(/bytes=(\d+)/)?.[1] ?? 0);

    return route.fulfill({
      status: 206,
      contentType: `audio/${extension}`,
      headers: {
        'Accept-Ranges': 'bytes',
        'Content-Range': `bytes ${start}-${body.length - 1}/${body.length}`,
      },
      body: body.subarray(start),
    });
  });

  await listen(page, url);
  await hear(page, 440);
}

// seek/flac-table
test('a FLAC seek table lets the listener jump both ways', async ({ page }, info) => {
  const body = recording(info);

  await serveRecording(page, 'flac', body);
  await jump(page, 6);
  await hear(page, 880);
  await jump(page, 1);
  await hear(page, 440);
});

// seek/raw-aac
test('seeking in raw AAC reaches the requested tone', async ({ page }) => {
  const body = tone('pipe:1', ['-f', 'adts']);

  await serveRecording(page, 'aac', body);
  await jump(page, 5);
  await hear(page, 880);
});

// start/audio-only-hls
test('music plays from a choice of two audio-only streams', async ({ page }) => {
  const variants = [64000, 128000];
  const streams = variants.map((rate) =>
    `#EXT-X-STREAM-INF:BANDWIDTH=${rate},CODECS="mp4a.40.2"\n/${rate}.m3u8`);
  const contentType = 'application/vnd.apple.mpegurl';

  await page.route('**/music.m3u8', (route) =>
    route.fulfill({
      contentType,
      body: ['#EXTM3U', ...streams].join('\n'),
    }));

  for (const rate of variants) {
    const body = tone('pipe:1', ['-c:a', 'aac', '-b:a', String(rate), '-f', 'mpegts']);

    await page.route(`**/${rate}.ts`, (route) =>
      route.fulfill({
        contentType: 'video/mp2t',
        body,
      }));

    await page.route(`**/${rate}.m3u8`, (route) =>
      route.fulfill({
        contentType,
        body: `#EXTM3U\n#EXT-X-TARGETDURATION:8\n#EXTINF:8,\n/${rate}.ts\n#EXT-X-ENDLIST`,
      }));
  }

  await listen(page, '/music.m3u8');
  await hear(page, 440);
  const tag = await page.evaluate(() => window.playerBasic.backend().mediaElement().tagName);

  expect(tag).toBe('AUDIO');
});

async function serveSong(page: Page) {
  const body = tone('pipe:1', ['-f', 'mp3']);

  await page.route('**/tone.mp3', (route) =>
    route.fulfill({
      contentType: 'audio/mpeg',
      body,
    }));
}

async function song(page: Page) {
  await serveSong(page);
  await listen(page, '/tone.mp3');
  await hear(page, 440);
}

// system-media/foreground
test('music keeps playing when the browser reports a hidden page', async ({ page }) => {
  await song(page);

  // Headless tabs stay visible. Supply the browser signal and measure the real audio output.
  const before = await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden' });
    Object.defineProperty(document, 'hidden', { value: true });
    document.dispatchEvent(new Event('visibilitychange'));

    return window.playerBasic.time();
  });
  const clock = () => page.evaluate(() => window.playerBasic.time());

  await expect.poll(clock).toBeGreaterThan(before + 0.5);
  expect(await page.evaluate(() => window.playerBasic.visibilityState())).toBe('hidden');
  await hear(page, 440);
});

// start/history-return
test('returning through history leaves music paused with autoplay off', async ({ page }) => {
  await serveSong(page);

  await page.addInitScript(() => {
    window.addEventListener('DOMContentLoaded', async () => {
      const player = window.playerBasic;

      if (!player) return;

      const track = {
        id: 'song',
        name: 'Tone',
        url: '/tone.mp3',
      };

      player.queue([track]);
      player.item('song', { autoplay: false });
      await player.load(track);
    }, { once: true });
  });

  await mount(page);
  await page.waitForFunction(() => window.playerBasic.duration() > 0);
  expect(await page.evaluate(() => window.playerBasic.backend().mediaElement().paused)).toBe(true);
  await page.goto('about:blank');
  await page.goBack();
  await page.waitForFunction(() => window.playerBasic.duration() > 0);

  expect(await page.evaluate(() => window.playerBasic.item()?.id)).toBe('song');
  expect(await page.evaluate(() => window.playerBasic.backend().mediaElement().paused)).toBe(true);
});

// seek/mp3-tail
test('jumping to the unloaded MP3 tail preserves the full duration', async ({ page }, info) => {
  const file = info.outputPath('song.mp3');

  tone(file, ['-b:a', '192k'], 60);

  const data = readFileSync(file);
  const server = createServer((request, response) => {
    const start = Number(request.headers.range?.match(/bytes=(\d+)/)?.[1] ?? 0);

    response.writeHead(206, {
      'Content-Type': 'audio/mpeg',
      'Accept-Ranges': 'bytes',
      'Access-Control-Allow-Origin': '*',
      'Content-Length': data.length - start,
      'Content-Range': `bytes ${start}-${data.length - 1}/${data.length}`,
    });

    if (start === 0) {
      response.write(data.subarray(0, 96000));
    } else {
      response.end(data.subarray(start));
    }
  });

  server.listen(0, '127.0.0.1');
  await once(server, 'listening', { signal: AbortSignal.timeout(3000) });

  try {
    const address = server.address();

    if (!address || typeof address === 'string')
      throw new Error('No media port');

    await listen(page, `http://127.0.0.1:${address.port}/song.mp3`);
    await verifyTail(page);
  } finally {
    server.close();
    server.closeAllConnections();
  }
});

async function verifyTail(page: Page) {
  await page.waitForFunction(() => window.playerBasic.time() > 0);

  const before = await page.evaluate(() => window.playerBasic.duration());
  const loaded = await page.evaluate(() =>
    window.playerBasic.backend().mediaElement().buffered.end(0));

  expect(before).toBeCloseTo(60, 0);
  expect(loaded).toBeLessThan(58);
  await jump(page, 58);
  await hear(page, 880);
  expect(await page.evaluate(() => window.playerBasic.duration())).toBeCloseTo(before, 1);
}

async function serveCover(page: Page) {
  const image = 'http://127.0.0.1:5504/cover.png';
  const body = execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'color=blue:s=3072x2048',
    '-frames:v',
    '1',
    '-f',
    'image2pipe',
    '-c:v',
    'png',
    'pipe:1',
  ], { timeout: 5000 });

  await page.route(image, (route) =>
    route.fulfill({
      contentType: 'image/png',
      body,
    }));

  return image;
}

// system-media/large-artwork, system-media/artwork
test('system metadata retains a readable large cover from another host', async ({ page }) => {
  const image = await serveCover(page);

  await song(page);

  await page.evaluate(async (cover) => {
    const player = window.playerBasic;

    player.addPlugin(window.MediaSessionPlugin);
    await player.ready();

    player.queue([{
      id: 'album',
      name: 'Blue',
      title: 'Blue',
      url: '/tone.mp3',
      image: cover,
    }]);

    player.item('album');
    await player.play();
  }, image);

  await page.waitForFunction(() => navigator.mediaSession.metadata?.artwork.length);

  const result = await page.evaluate(async () => {
    const { metadata } = navigator.mediaSession;
    const cover = new Image();

    cover.src = metadata?.artwork[0]?.src ?? '';
    await cover.decode();

    const state = navigator.mediaSession.playbackState;

    return [metadata?.title, cover.naturalWidth, cover.naturalHeight, state];
  });

  expect(result).toEqual(['Blue', 3072, 2048, 'playing']);
});
