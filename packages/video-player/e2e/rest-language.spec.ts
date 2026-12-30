import type { Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';
import { openPlayer } from './hls-line';

const playlistType = 'application/vnd.apple.mpegurl';
const english = '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="sound",NAME="English",LANGUAGE="en",' +
  'DEFAULT=YES,AUTOSELECT=YES,URI="en.m3u8"';
const french = '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="sound",NAME="French",LANGUAGE="fr",' +
  'DEFAULT=NO,AUTOSELECT=YES,URI="fr.m3u8"';

async function rendition(page: Page, name: string, frequency?: number) {
  const input = frequency
    ? [`sine=frequency=${frequency}:duration=2`, '-c:a', 'aac']
    : ['color=blue:s=160x90:r=12:d=2', '-c:v', 'libx264', '-bf', '0'];
  const body = execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    ...input,
    '-f',
    'mpegts',
    'pipe:1',
  ], { timeout: 10000 });
  const pieces = Array.from({ length: 8 }, (_, index) => [
    '#EXT-X-DISCONTINUITY',
    '#EXTINF:2,',
    `${name}-${index}.ts`,
  ]).flat();

  await page.route(`**/${name}-*.ts`, (route) =>
    route.fulfill({
      body,
      contentType: 'video/mp2t',
    }));

  await page.route(`**/${name}.m3u8`, (route) =>
    route.fulfill({
      contentType: playlistType,
      body: ['#EXTM3U', '#EXT-X-TARGETDURATION:2', ...pieces, '#EXT-X-ENDLIST'].join('\n'),
    }));
}

async function playLanguages(page: Page, audioOnly = false) {
  await openPlayer(page);
  await rendition(page, 'en', 440);

  if (!audioOnly) {
    await rendition(page, 'fr', 880);
    await rendition(page, 'picture');
  }

  const stream = audioOnly
    ? ['#EXT-X-STREAM-INF:BANDWIDTH=96000,CODECS="mp4a.40.2",AUDIO="sound"', 'en.m3u8']
    : [
        french,
        '#EXT-X-STREAM-INF:BANDWIDTH=300000,RESOLUTION=160x90,AUDIO="sound",' +
        'CODECS="avc1.64000b,mp4a.40.2"',
        'picture.m3u8',
      ];

  await page.route('**/main.m3u8', (route) =>
    route.fulfill({
      contentType: playlistType,
      body: ['#EXTM3U', english, ...stream].join('\n'),
    }));

  await page.evaluate(() => {
    window.player.playNow([{
      id: 'languages',
      url: '/main.m3u8',
    }]);
  });

  await page.waitForFunction(() => window.player.time() > 0);
}

async function selectFrench(page: Page) {
  return page.evaluate(async () => {
    const { player } = window;
    const index = player.audioTracks().findIndex((track) => track.language === 'fr');
    const before = player.time();

    if (index < 0)
      throw new Error('French audio is missing');

    await player.audioTrack(index);

    return before;
  });
}

// tracks/audio-change
test('switching to French keeps the playback clock moving', async ({ page }) => {
  await playLanguages(page);

  expect(await page.evaluate(() => window.player.audioTrack()?.track.language)).toBe('en');
  const before = await selectFrench(page);

  await expect.poll(() => page.evaluate(() => window.player.time())).toBeGreaterThan(before + 1);
  expect(await page.evaluate(() => window.player.audioTrack()?.track.language)).toBe('fr');
});

async function monitorAudio() {
  const video = window.player.videoElement;

  if (!video)
    throw new Error('Missing media element');

  const context = new AudioContext();
  const analyzer = context.createAnalyser();
  const silence = context.createGain();

  silence.gain.value = 0;

  context.createMediaElementSource(video).connect(analyzer)
    .connect(silence)
    .connect(context.destination);

  await context.resume();
  video.muted = false;
  analyzer.smoothingTimeConstant = 0;
  const bins = new Float32Array(analyzer.frequencyBinCount);

  return () => {
    analyzer.getFloatFrequencyData(bins);

    const level = (frequency: number) => {
      const index = Math.round(frequency * analyzer.fftSize / context.sampleRate);

      return bins[index] ?? -Infinity;
    };

    return [level(440) > -45, level(880) > -45];
  };
}

// tracks/audio-exclusive
test('French replaces English in the audio output without mixing', async ({ page }) => {
  await playLanguages(page);
  const monitor = await page.evaluateHandle(monitorAudio);
  const audible = () => monitor.evaluate((read) => read());

  await expect.poll(audible).toEqual([true, false]);
  await selectFrench(page);
  await expect.poll(audible).toEqual([false, true]);
});

// tracks/duplicate-audio
test('an audio playlist listed as its own alternate plays only once', async ({ page }) => {
  const downloads: string[] = [];

  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;

    if (path.endsWith('.ts') && path.startsWith('/en-')) {
      downloads.push(path);
    }
  });

  await playLanguages(page, true);
  await page.waitForFunction(() => window.player.time() > 2.5);

  expect(downloads.filter((path) => path === '/en-0.ts')).toHaveLength(1);
  expect(await page.evaluate(() => window.player.audioTracks().length)).toBe(1);
  expect(await page.evaluate(() => window.player.videoElement?.duration)).toBeCloseTo(16, 0);
});
