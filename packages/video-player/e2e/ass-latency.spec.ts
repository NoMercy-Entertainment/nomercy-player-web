import type { NMVideoPlayer } from '../src/index';
import type { AssSubtitlesPlugin } from '../src/plugins/ass-subtitles';
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';
import { preview } from 'vite';

const local = createRequire(import.meta.url);
const script = [
  '[Script Info]',
  'ScriptType: v4.00+',
  'PlayResX: 640',
  'PlayResY: 360',
  '[Events]',
  'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  'Dialogue: 0,0:00:00.00,0:00:06.00,Default,,0,0,0,,{\\move(50,280,590,280)\\an5}Timing',
].join('\n');

async function observe(url: string) {
  const player: NMVideoPlayer = Reflect.get(window, 'player');
  const plugin: typeof AssSubtitlesPlugin = Reflect.get(window, 'AssSubtitlesPlugin');
  const path = '/e2e/ass-probe.ts';
  const probe: typeof import('./ass-probe') = await import(path);

  if (new URL(url).origin === location.origin)
    throw new Error('A different media origin is required');

  player.addPlugin(plugin, { workerUrl: '/libass-worker/renderer.js' });

  player.setup({
    playlist: [{
      id: 'timing',
      url,
    }],
    autoPlay: false,
    muted: true,
  });

  try {
    await player.ready();
    const video = player.videoElement;

    if (!video)
      throw new Error('Missing HTML video element');

    if (video.readyState < 2) {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('No playable picture')), 10000);

        video.addEventListener('loadeddata', () => {
          clearTimeout(timer);
          resolve();
        }, { once: true });
      });
    }

    const captions = player.getPlugin(plugin);

    if (!captions)
      throw new Error('Missing ASS plugin');

    if (typeof video.requestVideoFrameCallback !== 'function')
      throw new TypeError('Frame timing unavailable in this browser');

    return await probe.measure(video, async (watch) => {
      player.once(plugin, 'renderer:ready', () =>
        watch(captions.renderer()));

      await captions.subtitle(new URL('/timing.ass', location.href).href);
    });
  } finally {
    await player.dispose();
  }
}

if (process.env['ASS_TIMING']) {
  for (const codec of process.env['ASS_TIMING'].split(',')) {
    if (!['h264', 'hevc', 'av1'].includes(codec))
      throw new Error('Expected h264, hevc or av1');

    for (const file of ['sample.mp4', 'stream.m3u8']) {
      test(`cross-origin ASS ${codec} ${file}`, async ({ page, browserName, browser }, info) => {
        test.setTimeout(50000);
        const server = await preview({
          configFile: false,
          build: { outDir: 'e2e/media' },
          preview: {
            host: '127.0.0.1',
            port: 0,
            cors: true,
          },
        });

        try {
          const address = server.httpServer.address();

          if (!address || typeof address === 'string')
            throw new Error('No media server');

          const origin = `http://127.0.0.1:${address.port}`;
          const url = `${origin}/${codec}/${file}`;

          await page.route('**/libass-worker/*', async (route) => {
            const name = new URL(route.request().url()).pathname.split('/').pop();

            if (!name || !/^[a-z0-9.-]+$/iu.test(name))
              return route.abort();

            return route.fulfill({ path: local.resolve(`@nomercy-entertainment/nomercy-libass/worker/${name}`) });
          });

          await page.route('**/timing.ass', (route) =>
            route.fulfill({
              contentType: 'text/plain',
              body: script,
            }));

          await page.goto('/e2e/fixture-full.html');
          await page.waitForFunction(() => Reflect.get(window, '__playerReady'));
          const measurement = await page.evaluate(observe, url);

          process.stdout.write(`${JSON.stringify({
            browserName,
            version: browser.version(),
            codec,
            file,
            ...measurement.result,
          })}\n`);

          const report = info.outputPath('timing.json');

          await writeFile(report, JSON.stringify({
            browserName,
            version: browser.version(),
            codec,
            file,
            ...measurement,
          }));

          await info.attach('timing.json', {
            path: report,
            contentType: 'application/json',
          });

          expect(measurement.result.callbacks).toBeGreaterThan(1);
          expect(measurement.result.missing).toBe(0);
          expect(measurement.result.beyondRefresh).toBe(0);
        } finally {
          await server.close();
        }
      });
    }
  }
}
