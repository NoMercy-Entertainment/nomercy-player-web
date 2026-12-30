import type { Page, Route } from '@playwright/test';
import type { NMVideoPlayer } from '../src/index';
import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import { globSync } from 'node:fs';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    player: NMVideoPlayer;
  }
}

const playlistType = 'application/vnd.apple.mpegurl';
const channel = '/broadcast/channel.m3u8';
const master = '/broadcast/master.m3u8';
const variant = '#EXT-X-STREAM-INF:BANDWIDTH=200000,RESOLUTION=128x72,CODECS="avc1.42c00a"';
const initialization = '#EXT-X-MAP:URI="init.mp4"';
const edge = 20;
const targetDelay = 6;
const speedLimit = 1.03;

// The same timeline supplies both the sliding windows and the independent parts.
function makeMedia(encoder: string, audio: boolean) {
  const source = audio
    ? 'anullsrc=r=48000:cl=stereo'
    : 'testsrc2=size=128x72:rate=10';
  const codec = audio
    ? ['-c:a', 'aac', '-frag_duration', '1000000']
    : ['-an', '-c:v', 'libx264', '-threads', '1', '-preset', 'ultrafast', '-g', '10'];
  const movie = execFileSync(encoder, [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    source,
    '-t',
    '90',
    ...codec,
    '-movflags',
    'frag_keyframe+empty_moov+default_base_moof',
    '-f',
    'mp4',
    'pipe:1',
  ], {
    timeout: 10000,
    maxBuffer: 8 * 1024 * 1024,
  });

  return splitMedia(movie);
}

function splitMedia(movie: Buffer) {
  const offsets: number[] = [];

  for (let offset = 0; offset < movie.length; offset += movie.readUInt32BE(offset)) {
    if (movie.toString('ascii', offset + 4, offset + 8) === 'moof') {
      offsets.push(offset);
    }
  }

  return {
    init: movie.subarray(0, offsets[0]),
    segments: offsets.map((start, index) => movie.subarray(start, offsets[index + 1])),
  };
}

let video: ReturnType<typeof makeMedia>;
let audio: ReturnType<typeof makeMedia>;

test.beforeAll(() => {
  // Use the fixture generator's local encoder without downloading anything during a test.
  const cache = new URL('../../../.cache/ffmpeg/', import.meta.url);
  const cached = globSync('*/ffmpeg{,.exe}', { cwd: fileURLToPath(cache) });
  const encoder = process.env['NOMERCY_FFMPEG'] ?? cached.map((file) =>
    fileURLToPath(new URL(file, cache)))[0];

  if (!encoder)
    throw new Error('Generate the media fixtures first or set NOMERCY_FFMPEG');

  video = makeMedia(encoder, false);
  audio = makeMedia(encoder, true);
});

function playlist(end = edge, start = 0, header = initialization, footer = '', seconds = 1) {
  const suffix = seconds === 2
    ? '-pair'
    : '';
  const segments = Array.from({ length: (end - start) / seconds }, (_, index) =>
    `#EXTINF:${seconds},\n${start + index * seconds}${suffix}.m4s`);

  return [
    '#EXTM3U',
    '#EXT-X-VERSION:9',
    `#EXT-X-TARGETDURATION:${seconds}`,
    `#EXT-X-MEDIA-SEQUENCE:${start}`,
    header,
    ...segments,
    footer,
  ].join('\n');
}

function segment(path: string) {
  const name = path.split('/').pop() ?? '';
  const media = path.includes('/audio/')
    ? audio
    : video;

  if (name === 'init.mp4')
    return media.init;

  const index = Number.parseInt(name, 10);

  if (name.endsWith('-pair.m4s'))
    return Buffer.concat(media.segments.slice(index, index + 2));

  return media.segments[index];
}

function send(route: Route, body: string) {
  return route.fulfill({
    contentType: playlistType,
    body,
  });
}

test.beforeEach(async ({ page }) => {
  await page.goto('/e2e/fixture.html?defer');
  await page.waitForFunction(() => Boolean(window.player));

  await page.route('**/broadcast/**/*.{mp4,m4s}', (route) => {
    const path = new URL(route.request().url()).pathname;
    const body = segment(path);

    if (!body)
      return route.fulfill({ status: 404 });

    return route.fulfill({
      contentType: path.includes('/audio/')
        ? 'audio/mp4'
        : 'video/mp4',
      headers: { 'Access-Control-Allow-Origin': '*' },
      body,
    });
  });
});

async function start(page: Page, lines = [variant, channel]) {
  await page.route('**/broadcast/master.m3u8', (route) =>
    send(route, ['#EXTM3U', ...lines].join('\n')));

  await page.evaluate(({ file, speedLimit }) => {
    window.player.setup({
      muted: true,
      autoPlay: true,
      preferHlsJs: true,
      liveSync: { maxCatchUpRate: speedLimit },
      playlist: [{
        id: 'broadcast',
        url: new URL(file, location.href).href,
      }],
    });
  }, {
    file: master,
    speedLimit,
  });
}

async function playing(page: Page, after = 0) {
  await expect.poll(() => page.evaluate(() => {
    const media = window.player.videoElement;

    return media && !media.paused && media.readyState >= 2
      ? media.currentTime
      : 0;
  }), { timeout: 10000 }).toBeGreaterThan(after);
}

async function watch(page: Page, current = () => playlist()) {
  await page.route('**/broadcast/channel.m3u8*', (route) =>
    send(route, current()));

  await start(page);
  await playing(page);
}

// live/initial
test('starts near live and resumes at the paused position', async ({ page }) => {
  await watch(page);
  const position = await page.evaluate(() => window.player.videoElement?.currentTime);

  expect(position).toBeGreaterThanOrEqual(edge - targetDelay - 1);
  expect(position).toBeLessThan(edge - targetDelay + 2);

  await page.evaluate(async () => {
    await window.player.pause();
    await window.player.time(4);
    await window.player.play();
  });

  await playing(page, 4);
  expect(await page.evaluate(() => window.player.videoElement?.currentTime)).toBeLessThan(6);
});

// live/final-playlist
test('stops reporting live when the same playlist ends', async ({ page }) => {
  let final = false;

  await watch(page, () =>
    playlist(edge, 0, initialization, final
      ? '#EXT-X-ENDLIST'
      : ''));

  const live = () => page.evaluate(() => window.player.live());

  expect(await live()).toBe(true);
  final = true;
  await expect.poll(live).toBe(false);
});

// live/growing-duration
test('reports the longer duration as new segments arrive', async ({ page }) => {
  let end = edge;

  await watch(page, () =>
    playlist(end));

  const duration = () => page.evaluate(() => window.player.duration());

  expect(await duration()).toBe(edge);
  end += 3;
  await expect.poll(duration).toBe(end);
});

// live/retain-init
test('plays beyond the old edge when a refresh omits the unchanged map', async ({ page }) => {
  let extended = false;

  await watch(page, () =>
    extended
      ? playlist(26, 1, '')
      : playlist());

  extended = true;
  await playing(page, edge + 0.5);
});

// live/empty-start
test('keeps refreshing an empty live playlist until playback starts', async ({ page }) => {
  let requests = 0;

  await watch(page, () =>
    ++requests < 3
      ? playlist(0, 0, '')
      : playlist());

  expect(requests).toBeGreaterThanOrEqual(3);
  expect(await page.evaluate(() => window.player.live())).toBe(true);
});

const blocking = '#EXT-X-SERVER-CONTROL:CAN-BLOCK-RELOAD=YES,PART-HOLD-BACK=3';
const parts = '#EXT-X-PART-INF:PART-TARGET=1';
const partialHeader = [initialization, blocking, parts].join('\n');

function partial(count: number, start: number) {
  return [
    ...Array.from({ length: count }, (_, index) =>
      `#EXT-X-PART:DURATION=1,INDEPENDENT=YES,URI="${start + index}.m4s"`),
    `#EXT-X-PRELOAD-HINT:TYPE=PART,URI="${start + count}.m4s"`,
  ].join('\n');
}

// live/parts-only
test('starts on independent parts before a complete segment arrives', async ({ page }) => {
  const opening = playlist(0, 0, partialHeader, partial(3, 0), 4);

  await watch(page, () => opening);
  expect(await page.evaluate(() => window.player.live())).toBe(true);
});

async function refreshes(page: Page, first: string, count: number, second?: string, query = '') {
  const requests: URL[] = [];

  await page.route('**/broadcast/channel.m3u8*', (route) => {
    requests.push(new URL(route.request().url()));

    if (requests.length === 1)
      return send(route, first);

    if (requests.length === 2 && count === 3) {
      if (second === undefined)
        return route.fulfill({ status: 400 });

      return send(route, second);
    }

    return send(route, playlist(edge + 6, 0, initialization, '', second
      ? 1
      : 2));
  });

  await start(page, [variant, channel + query]);
  await expect.poll(() => requests.length).toBeGreaterThanOrEqual(count);

  return requests;
}

const lowLatency = playlist(edge, 0, partialHeader, partial(1, edge), 2);

// live/refresh-parts
test('requests the hinted part as the next unpublished part', async ({ page }) => {
  const requests = await refreshes(page, lowLatency, 2);
  const query = requests[1]!.searchParams;

  expect([query.get('_HLS_msn'), query.get('_HLS_part')]).toEqual(['10', '1']);
});

// live/preserve-query
test('adds live refresh parameters without rewriting the signed query', async ({ page }) => {
  const signed = '?key=a%2Fb%3D&label=wide%20view&tag=1&tag=2';
  const requests = await refreshes(page, lowLatency, 2, undefined, signed);
  const refresh = requests[1]!;

  expect(refresh.searchParams.get('_HLS_msn')).toBe('10');
  expect(refresh.search.startsWith(`${signed}&`)).toBe(true);
});

// live/blocking-fallback
test('retries a rejected blocking refresh with an ordinary request', async ({ page }) => {
  const requests = await refreshes(page, lowLatency, 3);

  expect(requests[1]!.searchParams.has('_HLS_msn')).toBe(true);
  expect(requests[2]!.search).toBe('');
});

// live/delta-recovery
test('requests a full playlist when a delta skips unknown segments', async ({ page }) => {
  const skip = '#EXT-X-SERVER-CONTROL:CAN-SKIP-UNTIL=8';
  const first = playlist(edge, 0, [initialization, skip].join('\n'));
  const delta = playlist(25, 22, [skip, '#EXT-X-SKIP:SKIPPED-SEGMENTS=4'].join('\n'))
    .replace('SEQUENCE:22', 'SEQUENCE:18');
  const requests = await refreshes(page, first, 3, delta);

  expect(requests[1]!.searchParams.get('_HLS_skip')).toBe('YES');
  expect(requests[2]!.searchParams.has('_HLS_skip')).toBe(false);
});

async function moveTo(page: Page, seconds: number) {
  await page.evaluate((position) => window.player.time(position), seconds);
  await playing(page, seconds);
}

function rate(page: Page) {
  return page.evaluate(() => window.player.videoElement?.playbackRate);
}

// live/catch-up
test('catches up within the speed limit and returns to normal near live', async ({ page }) => {
  await watch(page);
  await moveTo(page, 11);
  await expect.poll(() => rate(page)).toBeGreaterThan(1);
  expect(await rate(page)).toBeLessThanOrEqual(speedLimit);
  await moveTo(page, 17);
  await expect.poll(() => rate(page)).toBe(1);
});

// live/manual-rate
test('keeps the viewer speed when automatic catch-up would apply', async ({ page }) => {
  await watch(page);
  await moveTo(page, 11);
  await expect.poll(() => rate(page)).toBeGreaterThan(1);
  await page.evaluate(() => window.player.playbackRate(0.75));
  await moveTo(page, 12);

  expect(await rate(page)).toBe(0.75);
});

// live/user-seek
test('preserves the viewer delay across live updates after seeking back', async ({ page }) => {
  let end = edge;

  await watch(page, () =>
    playlist(end));

  await moveTo(page, 3);
  end++;
  await expect.poll(() => page.evaluate(() => window.player.duration())).toBe(end);
  await playing(page, 4);

  expect(await rate(page)).toBe(1);
  expect(await page.evaluate(() => window.player.videoElement?.currentTime)).toBeLessThan(6);
});

async function insideWindow(page: Page, start: number) {
  await playing(page, start);
  const position = await page.evaluate(() => window.player.videoElement?.currentTime);

  expect(position).toBeLessThan(start + edge);
  expect(await page.evaluate(() => window.player.live())).toBe(true);
}

// live/window-expiry
test('resumes inside the live window after the paused position expires', async ({ page }) => {
  let start = 0;

  await watch(page, () =>
    playlist(start + edge, start));

  await moveTo(page, 4);
  await page.evaluate(() => window.player.pause());
  start = 10;
  await expect.poll(() => page.evaluate(() => window.player.duration())).toBe(start + edge);
  const resumed = await page.evaluate(async () => {
    await window.player.play();

    return window.player.videoElement?.currentTime;
  });

  expect(resumed).toBeGreaterThanOrEqual(start);
  await insideWindow(page, start);
});

// live/window-replaced
test('recovers live playback after the entire previous window expires', async ({ page }) => {
  let start = 0;

  await watch(page, () => {
    const date = new Date(Date.UTC(2025, 0, 1, 0, 0, start)).toISOString();
    const header = [initialization, `#EXT-X-PROGRAM-DATE-TIME:${date}`].join('\n');

    return playlist(start + edge, start, header);
  });

  start = 30;
  await insideWindow(page, start);
});

// live/stall-margin live/after-stall
test('each stall adds live delay up to one segment of extra margin', async ({ page }) => {
  await watch(page, () =>
    playlist(edge, 0, initialization, '', 2));

  await moveTo(page, 13);
  await expect.poll(() => rate(page)).toBeGreaterThan(1);
  const delays = await page.evaluate(() => {
    const backend = window.player.backend();

    if (!('hls' in backend))
      throw new Error('Missing live engine');

    const engine = backend.hls;

    if (!engine || typeof engine !== 'object' || !('targetLatency' in engine))
      throw new Error('Missing live delay');

    if (!('trigger' in engine) || typeof engine.trigger !== 'function')
      throw new Error('Missing engine event input');

    const result = [engine.targetLatency];

    for (let i = 0; i < 4; i++) {
      engine.trigger('hlsError', {
        type: 'mediaError',
        details: 'bufferStalledError',
        fatal: false,
        error: new Error('Buffer ran dry'),
      });

      result.push(engine.targetLatency);
    }

    return result;
  });

  expect(delays).toEqual([6, 7, 8, 8, 8]);
  await expect.poll(() => rate(page)).toBe(1);
});

const secondVariant = variant.replace('200000', '100000');
const qualities = [secondVariant, `${channel}?q=1`, variant, `${channel}?q=2`];

// live/rendition-report
test('uses the report matching the exact quality query when switching', async ({ page }) => {
  const requests: URL[] = [];

  await page.route('**/broadcast/channel.m3u8*', (route) => {
    requests.push(new URL(route.request().url()));
    const reports = [3, 1, 2, 4].map((quality) =>
      `#EXT-X-RENDITION-REPORT:URI="channel.m3u8?q=${quality}",LAST-MSN=${16 + quality}`);

    return send(route, playlist(edge, 0, initialization, reports.join('\n')));
  });

  await start(page, qualities);
  await playing(page);
  const target = requests[0]!.searchParams.get('q') === '1'
    ? 2
    : 1;

  await page.evaluate((index) => window.player.quality(index), target - 1);
  const selected = () => requests.find((url) => url.searchParams.get('q') === String(target));

  await expect.poll(() => selected()?.searchParams.get('_HLS_msn')).toBe(String(16 + target));
});

// live/frozen-rendition
test('switches to an advancing rendition when the playing rendition freezes', async ({ page }) => {
  let frozen = '';
  let refreshes = 0;
  let alternate = 0;

  await page.route('**/broadcast/channel.m3u8*', (route) => {
    const quality = new URL(route.request().url()).searchParams.get('q');

    frozen ||= quality ?? '';

    if (quality === frozen) {
      refreshes++;

      return send(route, playlist());
    }

    alternate++;

    return send(route, playlist(edge + Math.min(refreshes, 20)));
  });

  await start(page, qualities);
  await playing(page);
  await expect.poll(() => refreshes).toBeGreaterThan(2);
  await playing(page, edge + 0.5);
  expect(alternate).toBeGreaterThan(0);
});

const withAudio = variant.replace('42c00a"', '42c00a,mp4a.40.2",AUDIO="sound"');
const sound = '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="sound"';
const original = `${sound},NAME="Main",DEFAULT=YES,AUTOSELECT=YES,URI="audio/main.m3u8"`;

// live/refresh-active
test('refreshes selected audio without polling inactive audio', async ({ page }) => {
  const requests: string[] = [];
  const other = `${sound},NAME="Other",DEFAULT=NO,URI="audio/other.m3u8"`;

  await page.route('**/broadcast/**/*.m3u8*', (route) => {
    requests.push(new URL(route.request().url()).pathname);

    return send(route, playlist());
  });

  await start(page, [original, other, withAudio, channel]);
  await playing(page);
  const selected = () => requests.filter((path) => path.endsWith('/main.m3u8')).length;

  await expect.poll(selected).toBeGreaterThanOrEqual(3);
  expect(requests).not.toContain('/broadcast/audio/other.m3u8');
});

const steering = '#EXT-X-CONTENT-STEERING:SERVER-URI="route.json",PATHWAY-ID="home"';
const home = 'PATHWAY-ID="home",STABLE-VARIANT-ID="picture"';
const away = home.replace('home', 'away');
const priority = {
  VERSION: 1,
  TTL: 1,
  'PATHWAY-PRIORITY': ['home', 'away'],
};
const switchHost = {
  ...priority,
  'PATHWAY-PRIORITY': ['away', 'home'],
};

function alternateOrigin(page: Page) {
  const address = new URL(page.url());

  address.hostname = '127.0.0.1';

  return address.origin;
}

async function serveDelivery(page: Page) {
  const requests: URL[] = [];

  await page.route('**/broadcast/**/*.m3u8*', (route) => {
    requests.push(new URL(route.request().url()));

    return route.fulfill({
      contentType: playlistType,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: playlist(),
    });
  });

  return requests;
}

async function steer(page: Page, response: (route: Route, count: number) => Promise<void>) {
  const requests = await serveDelivery(page);
  const updates: number[] = [];

  await page.route('**/broadcast/route.json*', (route) => {
    updates.push(performance.now());

    return response(route, updates.length);
  });

  await start(page, [
    steering,
    `${variant},${home}`,
    channel,
    `${variant},${away}`,
    alternateOrigin(page) + channel,
  ]);

  return {
    requests,
    updates,
  };
}

// live/reload-address
test('uses the new steering address after the advertised interval', async ({ page }) => {
  const redirected: number[] = [];

  await page.route('**/broadcast/next.json*', (route) => {
    redirected.push(performance.now());

    return route.fulfill({ json: priority });
  });

  const { updates } = await steer(page, (route) =>
    route.fulfill({
      json: {
        ...priority,
        'RELOAD-URI': 'next.json',
      },
    }));

  await expect.poll(() => redirected.length).toBeGreaterThan(0);
  expect(updates).toHaveLength(1);
  expect(redirected[0]! - updates[0]!).toBeGreaterThanOrEqual(1000);
});

// live/steering
test('changes delivery host during playback without reopening the item', async ({ page }) => {
  const opens: string[] = [];

  page.on('request', (request) => {
    if (request.url().endsWith(master)) {
      opens.push(request.url());
    }
  });

  const { requests } = await steer(page, (route, count) =>
    route.fulfill({
      json: count === 1
        ? priority
        : switchHost,
    }));

  await playing(page);
  const before = await page.evaluate(() => window.player.time());

  expect(requests[0]!.hostname).toBe('localhost');
  await expect.poll(() => requests.at(-1)?.origin).toBe(alternateOrigin(page));
  await playing(page, before + 0.5);
  expect(opens).toHaveLength(1);
});

// live/steering-failure
test('keeps checking delivery preferences after a temporary failure', async ({ page }) => {
  const { requests, updates } = await steer(page, (route, count) => {
    if (count === 2)
      return route.fulfill({ status: 503 });

    return route.fulfill({
      json: count === 1
        ? priority
        : switchHost,
    });
  });

  await expect.poll(() => updates.length, { timeout: 10000 }).toBeGreaterThanOrEqual(3);
  await expect.poll(() => requests.at(-1)?.origin).toBe(alternateOrigin(page));
});

// live/pathway-clone
test('replaces video and audio addresses independently on a cloned pathway', async ({ page }) => {
  const requests = await serveDelivery(page);
  const host = alternateOrigin(page);
  const picture = `${host}/broadcast/picture.m3u8`;
  const voice = `${host}/broadcast/audio/voice.m3u8`;
  const clone = {
    'BASE-ID': 'home',
    ID: 'away',
    'URI-REPLACEMENT': {
      'PER-VARIANT-URIS': { picture },
      'PER-RENDITION-URIS': { voice },
    },
  };

  await page.route('**/broadcast/route.json*', (route) =>
    route.fulfill({
      json: {
        ...switchHost,
        'PATHWAY-CLONES': [clone],
      },
    }));

  await start(page, [
    steering,
    `${original},STABLE-RENDITION-ID="voice"`,
    `${withAudio},${home}`,
    channel,
  ]);

  await expect.poll(() => requests.map((url) => url.href)).toEqual(
    expect.arrayContaining([picture, voice]),
  );
});
