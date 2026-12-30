import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';
import { openPlayer } from './hls-line';

const playlist = [
  '#EXTM3U',
  '#EXT-X-VERSION:3',
  '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="sound",NAME="Tone",DEFAULT=YES,AUTOSELECT=YES,URI="sound.m3u8"',
  '#EXT-X-STREAM-INF:BANDWIDTH=400000,CODECS="avc1.42c00c,mp4a.40.2",AUDIO="sound"',
  'picture.m3u8',
];

function track(name: string): string {
  return [
    '#EXTM3U',
    '#EXT-X-VERSION:3',
    '#EXT-X-TARGETDURATION:2',
    '#EXT-X-PLAYLIST-TYPE:VOD',
    '#EXTINF:2,',
    `${name}-first.ts`,
    '#EXT-X-DISCONTINUITY',
    '#EXTINF:2,',
    `${name}-last.ts`,
    '#EXT-X-ENDLIST',
  ].join('\n');
}

function segment(source: string, offset: string, ...codec: string[]) {
  return execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    source,
    ...codec,
    '-output_ts_offset',
    offset,
    '-f',
    'mpegts',
    'pipe:1',
  ], { timeout: 10_000 });
}

function media() {
  const video = ['-c:v', 'libx264', '-profile:v', 'baseline', '-pix_fmt', 'yuv420p'];
  const audio = ['-c:a', 'aac', '-ar', '48000'];

  return new Map([
    ['picture-first.ts', segment('color=black:s=128x96:d=2', '0', ...video)],
    ['picture-last.ts', segment('color=white:s=128x96:d=2', '9', ...video)],
    ['sound-first.ts', segment('sine=f=440:d=2', '0', ...audio)],
    ['sound-last.ts', segment('sine=f=880:d=2', '9', ...audio)],
  ]);
}

async function measure() {
  const video = window.player.videoElement;
  const canvas = document.createElement('canvas');
  const picture = canvas.getContext('2d');

  if (!video || !picture)
    throw new Error('Missing video probe');

  const context = new AudioContext();
  const analyzer = context.createAnalyser();

  analyzer.smoothingTimeConstant = 0;
  const sink = context.createGain();

  sink.gain.value = 0;
  analyzer.connect(sink).connect(context.destination);
  context.createMediaElementSource(video).connect(analyzer);
  await context.resume();
  await window.player.mute();
  await window.player.unmute();
  await window.player.play();

  const bins = new Uint8Array(analyzer.frequencyBinCount);
  const changes = {
    dark: false,
    low: false,
    white: -1,
    high: -1,
  };

  while (!video.ended && video.currentTime < 3.5) {
    await new Promise(requestAnimationFrame);
    picture.drawImage(video, 0, 0);
    analyzer.getByteFrequencyData(bins);

    const pixel = picture.getImageData(0, 0, 1, 1).data[0] ?? 0;
    const peak = bins.indexOf(Math.max(...bins)) * context.sampleRate / analyzer.fftSize;

    if (pixel < 20 && video.currentTime > 0.3) {
      changes.dark = true;
    }

    if (Math.abs(peak - 440) < 30) {
      changes.low = true;
    }

    if (pixel > 230 && changes.white < 0) {
      changes.white = video.currentTime;
    }

    if (Math.abs(peak - 880) < 30 && changes.high < 0) {
      changes.high = video.currentTime;
    }
  }

  await context.close();

  return changes;
}

// sound/timeline-change
test('alternate audio and picture change together across a timestamp jump', async ({ page }) => {
  const files = media();

  await openPlayer(page);

  await page.route('**/signal/**', async (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop() ?? '';
    const body = files.get(name);

    if (body) {
      return route.fulfill({
        contentType: 'video/mp2t',
        body,
      });
    }

    const list = name === 'main.m3u8'
      ? playlist.join('\n')
      : track(name.split('.')[0]!);

    return route.fulfill({
      contentType: 'application/vnd.apple.mpegurl',
      body: list,
    });
  });

  await page.evaluate(async () => {
    const item = {
      id: 'signal',
      url: '/signal/main.m3u8',
      title: 'Signal',
    };

    window.player.queue([item]);
    await window.player.load(item);
  });

  const changes = await page.evaluate(measure);

  expect(changes).toMatchObject({
    dark: true,
    low: true,
  });

  expect(Math.abs(changes.white - 2)).toBeLessThan(0.2);
  expect(Math.abs(changes.high - changes.white)).toBeLessThan(0.15);
});
