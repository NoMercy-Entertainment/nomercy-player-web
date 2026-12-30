import type { Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';
import './hls-line';

const playlistType = 'application/vnd.apple.mpegurl';

function oddParity(value: number) {
  const ones = value.toString(2).split('1').length - 1;

  return ones % 2 === 0
    ? value + 128
    : value;
}

// Registered caption data in a supplemental H.264 message, one pair per frame.
function captionPair(first: number, second: number) {
  return Buffer.from([
    0,
    0,
    1,
    6,
    4,
    14,
    181,
    0,
    49,
    71,
    65,
    57,
    52,
    3,
    65,
    255,
    252,
    oddParity(first),
    oddParity(second),
    255,
    128,
  ]);
}

function accessUnits() {
  return execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'color=blue:s=160x90:r=10:d=6',
    '-c:v',
    'libx264',
    '-bf',
    '0',
    '-x264-params',
    'aud=1',
    '-f',
    'h264',
    'pipe:1',
  ], { timeout: 10000 });
}

function captionedFrames(roll: boolean) {
  const frames = accessUnits();
  const commands = new Map([
    [2, captionPair(0x14, roll
      ? 0x25
      : 0x29)],
    [3, captionPair(65, 66)],
  ]);

  if (!roll) {
    commands.set(4, captionPair(0x1C, 0x29));
    commands.set(5, captionPair(67, 68));
    commands.set(40, captionPair(0x14, 0x2C));
    commands.set(42, captionPair(0x1C, 0x2C));
  }

  const delimiter = Buffer.from([0, 0, 0, 1, 9]);
  const parts: Buffer[] = [];
  let offset = 0;

  for (let frame = 0; frame <= 42; frame++) {
    const start = frames.indexOf(delimiter, offset);

    if (start < 0)
      throw new Error('Missing access unit');

    parts.push(frames.subarray(offset, start + 6));
    offset = start + 6;
    const message = commands.get(frame);

    if (message) {
      parts.push(message);
    }
  }

  return Buffer.concat([...parts, frames.subarray(offset)]);
}

function mux(roll: boolean) {
  return execFileSync('ffmpeg', [
    '-v',
    'error',
    '-r',
    '10',
    '-f',
    'h264',
    '-i',
    'pipe:0',
    '-f',
    'lavfi',
    '-i',
    'sine=duration=6',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-f',
    'mpegts',
    'pipe:1',
  ], {
    input: captionedFrames(roll),
    timeout: 10000,
  });
}

async function setup(page: Page, url: string, targetLatency = 6) {
  await page.goto('/e2e/fixture-full.html');
  await page.waitForFunction(() => window.__playerReady);

  await page.evaluate(({ url, targetLatency }) => {
    window.player.setup({
      liveSync: { targetLatency },
      muted: true,
      autoPlay: true,
      playlist: [{
        id: 'captions',
        url,
      }],
    });
  }, {
    url,
    targetLatency,
  });

  await page.waitForFunction(() => window.player.time() > 0);
}

async function playCaptions(page: Page, roll = false) {
  const body = mux(roll);
  const manifest = [
    '#EXTM3U',
    '#EXT-X-TARGETDURATION:6',
    '#EXTINF:6,',
    'captions.ts',
    '#EXT-X-ENDLIST',
  ].join('\n');

  await page.route('**/captions.ts', (route) =>
    route.fulfill({
      body,
      contentType: 'video/mp2t',
    }));

  await page.route('**/captions.m3u8', (route) =>
    route.fulfill({
      body: manifest,
      contentType: playlistType,
    }));

  await setup(page, '/captions.m3u8');

  if (roll) {
    await page.waitForFunction(() => window.player.time() > 1);
  }

  const count = await page.evaluate(() => window.player.subtitles().length);

  expect(count).toBe(roll
    ? 1
    : 2);

  await page.evaluate(() => window.player.subtitle(0));
  await page.waitForFunction(() => window.player.time() > 1);
}

const rendered = (page: Page) => page.locator('.subtitle-overlay').textContent();

// subtitles/muxed
test('captions appear with the muxed audio and video', async ({ page }) => {
  await playCaptions(page);

  expect(await rendered(page)).toBe('AB');
  expect(await page.evaluate(() => window.player.videoElement?.videoWidth)).toBe(160);
});

// subtitles/closed-channel
test('only the selected caption channel appears', async ({ page }) => {
  await playCaptions(page);

  expect(await rendered(page)).toBe('AB');
  await page.evaluate(() => window.player.subtitle(1));
  await expect(page.locator('.subtitle-overlay')).toHaveText('CD');
});

// subtitles/roll-up
test('roll-up captions appear before the next carriage return', async ({ page }) => {
  await playCaptions(page, true);

  expect(await rendered(page)).toBe('AB');
  expect(await page.evaluate(() => window.player.time())).toBeLessThan(4);
});

function liveManifest(start: number) {
  const pieces = [start, start + 1, start + 2].map((number) =>
    `#EXTINF:6,\nlive-${number}.ts`);

  return [
    '#EXTM3U',
    '#EXT-X-TARGETDURATION:6',
    `#EXT-X-MEDIA-SEQUENCE:${start}`,
    `#EXT-X-DISCONTINUITY-SEQUENCE:${start}`,
    pieces.join('\n#EXT-X-DISCONTINUITY\n'),
  ].join('\n');
}

function cueTimes() {
  const track = window.player.videoElement?.textTracks[0];

  if (!track?.cues)
    throw new Error('Missing active caption track');

  return Array.from(track.cues, (cue) => cue.endTime);
}

// subtitles/live-prune
test('expired captions leave memory when the live window advances', async ({ page }) => {
  const body = mux(false);
  let start = 0;

  await page.route('**/live-*.ts', (route) =>
    route.fulfill({
      body,
      contentType: 'video/mp2t',
    }));

  await page.route('**/live.m3u8', (route) =>
    route.fulfill({
      contentType: playlistType,
      body: liveManifest(start),
    }));

  await setup(page, '/live.m3u8', 18);
  await page.evaluate(() => window.player.subtitle(0));
  await expect(page.locator('.subtitle-overlay')).toHaveText('AB');
  const initial = await page.evaluate(cueTimes);

  expect(Math.min(...initial)).toBeLessThan(6);
  const advanced = page.waitForResponse('**/live-3.ts');

  start = 1;
  await advanced;
  await page.waitForFunction(() => window.player.time() > 7);
  const current = await page.evaluate(cueTimes);

  expect(current.length).toBeGreaterThan(0);
  expect(Math.min(...current)).toBeGreaterThan(6);
});

function frameTimedSample() {
  const document = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<tt xmlns="http://www.w3.org/ns/ttml" xmlns:ttp="http://www.w3.org/ns/ttml#parameter"',
    ' ttp:timeBase="media" ttp:frameRate="24" xml:lang="en">',
    '<body><div><p begin="00:00:01:18" end="00:00:03:12">Moon</p></div></body></tt>',
  ].join('');
  const header = Buffer.alloc(8);

  header.writeUInt32BE(Buffer.byteLength(document) + header.length);
  header.write('mdat', 4);

  return Buffer.concat([header, Buffer.from(document)]);
}

function timedVideo() {
  return execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'color=blue:s=160x90:r=12:d=6',
    '-c:v',
    'libx264',
    '-bf',
    '0',
    '-muxdelay',
    '0',
    '-f',
    'mpegts',
    'pipe:1',
  ], { timeout: 10000 });
}

async function serveTimedText(page: Page) {
  const main = [
    '#EXTM3U',
    '#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="text",NAME="English",LANGUAGE="en",URI="text.m3u8"',
    '#EXT-X-STREAM-INF:BANDWIDTH=200000,CODECS="avc1.64000b,stpp.ttml.im1t",SUBTITLES="text"',
    'film.m3u8',
  ];

  await page.route('**/main.m3u8', (route) =>
    route.fulfill({
      contentType: playlistType,
      body: main.join('\n'),
    }));

  await page.route('**/film.ts', (route) =>
    route.fulfill({
      contentType: 'video/mp2t',
      body: timedVideo(),
    }));

  await page.route('**/text.m4s', (route) =>
    route.fulfill({
      contentType: 'application/mp4',
      body: frameTimedSample(),
    }));

  for (const piece of ['film.ts', 'text.m4s']) {
    const body = ['#EXTM3U', '#EXT-X-TARGETDURATION:6', '#EXTINF:6,', piece, '#EXT-X-ENDLIST'];

    await page.route(`**/${piece.split('.')[0]}.m3u8`, (route) =>
      route.fulfill({
        contentType: playlistType,
        body: body.join('\n'),
      }));
  }
}

// subtitles/ttml-clock
test('a stream uses its declared frame rate for caption boundaries', async ({ page }) => {
  await serveTimedText(page);
  await setup(page, '/main.m3u8');
  await page.evaluate(() => window.player.subtitle(0));
  await expect(page.locator('.subtitle-overlay')).toHaveText('Moon');
  const times = await page.evaluate(() => {
    const cue = window.player.videoElement?.textTracks[0]?.activeCues?.[0];

    return [cue?.startTime, cue?.endTime];
  });

  expect(times).toEqual([1.75, 3.5]);
});
