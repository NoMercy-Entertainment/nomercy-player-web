import type { Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import { createCipheriv, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    initialStream: MediaSource;
    previousState?: ReadyState;
    broadcast: {
      ends: number;
      items: string[];
      seeks: number[];
      starts: number;
      failures: string[];
    };
  }
}

const initialEdge = 8;
const target = 3;
const playlist = '/broadcast/index.m3u8';
const encoder = process.env['NOMERCY_FFMPEG'] ?? 'ffmpeg';

function encode(output: string[], duration = 24, destination = 'pipe:1', codec = 'libx264') {
  return execFileSync(encoder, [
    '-loglevel',
    'error',
    '-f',
    'lavfi',
    '-i',
    'testsrc2=size=128x72:rate=10',
    '-t',
    String(duration),
    '-c:v',
    codec,
    '-threads',
    '1',
    '-g',
    '10',
    '-bf',
    '0',
    '-sc_threshold',
    '0',
    ...output,
    destination,
  ], {
    windowsHide: true,
    timeout: 10000,
    maxBuffer: 4000000,
  });
}

// One program table per keyframe gives independently playable one-second segments.
function transport(offset = 0) {
  const stream = encode([
    '-muxdelay',
    '0',
    '-output_ts_offset',
    String(offset),
    '-pat_period',
    '1',
    '-f',
    'mpegts',
  ]);
  const boundaries: number[] = [];
  const packet = 188;

  for (let i = 0; i < stream.length; i += packet) {
    if ((stream.readUInt16BE(i + 1) & 0x1FFF) === 0) {
      boundaries.push(i);
    }
  }

  return boundaries.map((start, index) => stream.subarray(start, boundaries[index + 1]));
}

function protect(bytes: Buffer, key: Buffer) {
  const cipher = createCipheriv('aes-128-cbc', key, Buffer.alloc(16));

  return Buffer.concat([cipher.update(bytes), cipher.final()]);
}

function keyTag(name: string) {
  return `#EXT-X-KEY:METHOD=AES-128,URI="${name}",IV=0x00000000000000000000000000000000`;
}

function broadcast(offset = 0) {
  return {
    segments: transport(offset),
    first: 0,
    edge: initialEdge,
    closed: false,
    encryptFrom: Infinity,
    key: randomBytes(16),
    requests: 0,
    started: 0,
    published: 0,
    publishedAt: 0,
    moving: false,
  };
}

type Broadcast = ReturnType<typeof broadcast>;

function manifest(stream: Broadcast) {
  stream.started ||= Date.now();
  const elapsed = stream.moving
    ? Math.round((Date.now() - stream.started) / 1000)
    : 0;

  if (stream.published !== stream.edge + elapsed) {
    stream.published = stream.edge + elapsed;
    stream.publishedAt = Date.now();
  }

  const lines = [
    '#EXTM3U',
    '#EXT-X-VERSION:3',
    '#EXT-X-TARGETDURATION:1',
    `#EXT-X-MEDIA-SEQUENCE:${stream.first}`,
  ];

  for (let i = stream.first; i < stream.edge + elapsed; i++) {
    if (i === stream.encryptFrom) {
      lines.push(keyTag('media.key'));
    }

    lines.push('#EXTINF:1,', `${i}.ts`);
  }

  if (stream.closed) {
    lines.push('#EXT-X-ENDLIST');
  }

  return lines.join('\n');
}

async function serve(page: Page, stream: Broadcast) {
  await page.route('**/broadcast/*', async (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop();

    if (name === 'index.m3u8') {
      return route.fulfill({
        contentType: 'application/vnd.apple.mpegurl',
        body: manifest(stream),
      });
    }

    if (name === 'media.key') {
      stream.requests++;

      return route.fulfill({ body: stream.key });
    }

    const index = Number.parseInt(name ?? '', 10);
    const segment = stream.segments[index];

    if (!segment)
      throw new Error(`Unexpected segment ${name}`);

    const body = index >= stream.encryptFrom
      ? protect(segment, stream.key)
      : segment;

    return route.fulfill({
      contentType: 'video/mp2t',
      body,
    });
  });
}

async function prepare(page: Page, protectedTitle: boolean) {
  await page.evaluate(async ({ target, protectedTitle }) => {
    const { player } = window;
    const drm = { keySystem: 'org.w3.clearkey' };

    if (protectedTitle) {
      const path = '/src/plugins/drm/index.ts';
      const module: typeof import('../src/plugins/drm') = await import(path);

      player.addPlugin(module.DrmPlugin, {
        ...drm,
        licenseUrl: new URL('/license', location.href).href,
      });
    }

    player.setup({
      muted: true,
      liveSync: {
        targetLatency: target,
        maxCatchUpRate: 1.5,
      },
    });

    await player.ready();
    player.backend();
  }, {
    target,
    protectedTitle,
  });
}

async function start(page: Page, url = playlist, protectedTitle = false) {
  await page.goto('/e2e/fixture.html?defer');
  await prepare(page, protectedTitle);

  await page.evaluate(({ url, protectedTitle }) => {
    const { player } = window;
    const video = player.videoElement;

    if (!video)
      throw new Error('Missing video');

    window.broadcast = {
      ends: 0,
      items: [],
      seeks: [],
      starts: 0,
      failures: [],
    };

    player.on('itemFailed', ({ error }) =>
      window.broadcast.failures.push(error.reason ?? error.code));

    player.on('ended', () =>
      window.broadcast.ends++);

    player.on('item', ({ item }) =>
      window.broadcast.items.push(String(item?.id)));

    video.onseeked = () => window.broadcast.seeks.push(video.currentTime);
    video.onloadstart = () => window.broadcast.starts++;
    const item = {
      id: 'show',
      url,
    };
    const title = protectedTitle
      ? {
          ...item,
          drm: {},
        }
      : item;

    player.playNow([title]);
  }, {
    url,
    protectedTitle,
  });
}

async function watch(page: Page, stream = broadcast()) {
  await serve(page, stream);
  await start(page);

  await page.waitForFunction(() => {
    const video = window.player.videoElement;

    return window.player.live() && video && video.currentTime > 0 && !video.paused;
  }, undefined, { timeout: 8000 });

  return stream;
}

function position(page: Page) {
  return page.evaluate(() => window.player.time());
}

function rate(page: Page) {
  return page.evaluate(() => window.player.videoElement?.playbackRate);
}

async function delayed(page: Page) {
  const stream = broadcast();

  stream.moving = true;
  await watch(page, stream);
  stream.edge += 2;

  await page.waitForFunction((initialEdge) => {
    const video = window.player.videoElement;

    return video && video.playbackRate > 1 && video.buffered.end(0) > initialEdge;
  }, initialEdge, { timeout: 5000 });

  return stream;
}

async function latency(page: Page, stream: Broadcast) {
  const time = await position(page);

  return stream.published + (Date.now() - stream.publishedAt) / 1000 - time;
}

// live/catch-up
test('a delayed viewer speeds up and returns to normal near the target', async ({ page }) => {
  const stream = await delayed(page);
  const behind = await latency(page, stream);

  expect(behind).toBeGreaterThan(target);
  await expect.poll(() => rate(page), { timeout: 12000 }).toBe(1);
  expect(await latency(page, stream)).toBeCloseTo(target, 0);
});

// live/target
test('playback stays at the requested distance as the live edge moves', async ({ page }) => {
  const stream = broadcast();

  stream.moving = true;
  await watch(page, stream);

  for (const second of [7, 9]) {
    await expect.poll(() => position(page)).toBeGreaterThan(second);
    expect(await latency(page, stream)).toBeCloseTo(target, 0);
  }
});

// live/restore-rate
test('turning off catch-up restores normal speed during a correction', async ({ page }) => {
  await delayed(page);
  const restored = await page.evaluate(() => {
    window.player.backend().setLiveSync?.({ maxCatchUpRate: 1 });

    return window.player.videoElement?.playbackRate;
  });

  expect(restored).toBe(1);
});

// live/starved
test('the active stream stops speeding up when its buffer runs dry', async ({ page }) => {
  const stream = await delayed(page);

  stream.moving = false;
  stream.edge = stream.published;

  await page.waitForFunction(() => {
    const video = window.player.videoElement;

    return video && !video.paused && video.readyState < 3;
  }, undefined, { timeout: 8000 });

  expect(await rate(page)).toBe(1);
});

// live/growth
test('new media plays without restarting the live item', async ({ page }) => {
  const stream = await watch(page);

  stream.edge += 3;
  await expect.poll(() => position(page)).toBeGreaterThan(initialEdge + 0.2);

  expect(await page.evaluate(() => window.broadcast)).toMatchObject({
    items: ['show'],
    starts: 1,
  });
});

// live/clear-to-encrypted
test('a live update requests the key and plays the newly protected frames', async ({ page }) => {
  const stream = await watch(page);

  expect(stream.requests).toBe(0);
  stream.encryptFrom = initialEdge;
  stream.edge += 3;
  expect(await rendered(page, initialEdge + 0.5)).toBeGreaterThan(initialEdge + 0.5);
  expect(stream.requests).toBe(1);
});

const fragmented = ['-movflags', 'frag_keyframe+empty_moov+default_base_moof', '-f', 'mp4'];

function fragments(movie = encode(fragmented, 6)) {
  const starts: number[] = [];
  let end = movie.length;

  for (let i = 0; i < movie.length; i += movie.readUInt32BE(i)) {
    const kind = movie.toString('ascii', i + 4, i + 8);

    if (kind === 'moof') {
      starts.push(i);
    }

    if (kind === 'mfra') {
      end = i;
    }
  }

  return {
    init: movie.subarray(0, starts[0]),
    media: starts.map((start, index) => movie.subarray(start, starts[index + 1] ?? end)),
  };
}

async function serveMovie(page: Page, lines: string[], files: Map<string, Buffer>, drm = false) {
  await page.route('**/broadcast/*', (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop();

    if (name === 'index.m3u8') {
      return route.fulfill({
        contentType: 'application/vnd.apple.mpegurl',
        body: lines.join('\n'),
      });
    }

    const body = files.get(name ?? '');

    if (!body)
      throw new Error(`Unexpected file ${name}`);

    return route.fulfill({ body });
  });

  await start(page, playlist, drm);
}

async function rendered(page: Page, after: number) {
  await page.waitForFunction((after) => {
    const video = window.player.videoElement;

    return video && video.currentTime > after && video.videoWidth === 128;
  }, after, { timeout: 8000 });

  return page.evaluate((after) => {
    const video = window.player.videoElement;

    if (!video)
      throw new Error('Missing video');

    return new Promise<number>((resolve) => {
      const presented: VideoFrameRequestCallback = (time, frame) => {
        if (frame.mediaTime > after) {
          resolve(frame.mediaTime);
        } else {
          video.requestVideoFrameCallback(presented);
        }
      };

      video.requestVideoFrameCallback(presented);
    });
  }, after);
}

// protection/separate-init-key
test('different keys open the initialization data and the picture', async ({ page }) => {
  const { init, media } = fragments();
  const header = randomBytes(16);
  const picture = randomBytes(16);
  const files = new Map([
    ['header.key', header],
    ['picture.key', picture],
    ['init.mp4', protect(init, header)],
    ['movie.m4s', protect(Buffer.concat(media), picture)],
  ]);

  await serveMovie(page, [
    '#EXTM3U',
    '#EXT-X-VERSION:7',
    '#EXT-X-TARGETDURATION:6',
    keyTag('header.key'),
    '#EXT-X-MAP:URI="init.mp4"',
    keyTag('picture.key'),
    '#EXTINF:6,',
    'movie.m4s',
    '#EXT-X-ENDLIST',
  ], files);

  expect(await rendered(page, 1)).toBeGreaterThan(1);
});

// protection/part-key
test('an encrypted part plays with its own key before the full segment exists', async ({ page }) => {
  const { init, media } = fragments();
  const first = randomBytes(16);
  const part = randomBytes(16);
  const files = new Map([
    ['init.mp4', init],
    ['first.key', first],
    ['part.key', part],
    ['first.m4s', protect(Buffer.concat(media.slice(0, 4)), first)],
    ['begin.m4s', protect(Buffer.concat(media.slice(0, 2)), first)],
    ['middle.m4s', protect(Buffer.concat(media.slice(2, 4)), first)],
    ['part.m4s', protect(Buffer.concat(media.slice(4)), part)],
  ]);

  await serveMovie(page, [
    '#EXTM3U',
    '#EXT-X-VERSION:9',
    '#EXT-X-TARGETDURATION:4',
    '#EXT-X-PART-INF:PART-TARGET=2',
    '#EXT-X-SERVER-CONTROL:PART-HOLD-BACK=6',
    '#EXT-X-MAP:URI="init.mp4"',
    keyTag('first.key'),
    '#EXT-X-PART:DURATION=2,URI="begin.m4s",INDEPENDENT=YES',
    '#EXT-X-PART:DURATION=2,URI="middle.m4s",INDEPENDENT=YES',
    '#EXTINF:4,',
    'first.m4s',
    keyTag('part.key'),
    '#EXT-X-PART:DURATION=2,URI="part.m4s",INDEPENDENT=YES',
  ], files);

  expect(await rendered(page, 4.2)).toBeGreaterThan(4.2);
});

function growBox(bytes: Buffer, name: string, extra: number) {
  const offset = bytes.indexOf(name) - 4;

  bytes.writeUInt32BE(bytes.readUInt32BE(offset) + extra, offset);
}

// FFmpeg writes sample encryption records for a regular MP4 only. Group them
// with the same samples in the fragmented timeline for Media Source playback.
function protectedGroups(movie: Buffer, groups: Buffer[]) {
  const records = movie.indexOf('senc') + 12;
  let record = records;
  let sample = movie.indexOf('mdat') + 4;

  return groups.map((group) => {
    const run = group.indexOf('trun');
    const count = group.readUInt32BE(run + 8);
    const first = record;

    for (let i = 0; i < count; i++) {
      const pairs = movie.readUInt16BE(record + 8);

      record += 10 + pairs * 6;
    }

    const encryption = Buffer.concat([
      movie.subarray(records - 16, records),
      movie.subarray(first, record),
    ]);

    encryption.writeUInt32BE(encryption.length);
    encryption.writeUInt32BE(count, 12);
    const payload = group.indexOf('mdat') + 4;
    const size = group.length - payload;

    growBox(group, 'moof', encryption.length);
    growBox(group, 'traf', encryption.length);
    group.writeUInt32BE(payload + encryption.length, run + 12);
    const bytes = movie.subarray(sample, sample + size);

    sample += size;

    return Buffer.concat([
      group.subarray(0, payload - 8),
      encryption,
      group.subarray(payload - 8, payload),
      bytes,
    ]);
  });
}

function encryptedMovie(key: Buffer, identifier: Buffer) {
  const file = test.info().outputPath('protected.mp4');

  const encryption = [
    '-encryption_scheme',
    'cenc-aes-ctr',
    '-encryption_key',
    key.toString('hex'),
    '-encryption_kid',
    identifier.toString('hex'),
  ];

  encode([...encryption, '-f', 'mp4'], 5, file);

  const movie = readFileSync(file);
  const { init, media } = fragments(encode([...fragmented, ...encryption], 5));

  for (const name of ['senc', 'saio', 'saiz']) {
    init.write('free', init.indexOf(name));
  }

  const protection = Buffer.concat([
    Buffer.from('0000003470737368010000001077efecc0b24d02ace33c1e52e2fb4b00000001', 'hex'),
    identifier,
    Buffer.alloc(4),
  ]);

  growBox(init, 'moov', protection.length);

  return {
    init: Buffer.concat([init, protection]),
    media: protectedGroups(movie, media),
  };
}

async function licensed(page: Page) {
  const key = randomBytes(16);
  const identifier = randomBytes(16);
  const kid = identifier.toString('base64url');
  const { init, media } = encryptedMovie(key, identifier);
  const requests: string[] = [];
  const files = new Map<string, Buffer>([['init.mp4', init]]);
  const lines = [
    '#EXTM3U',
    '#EXT-X-VERSION:7',
    '#EXT-X-TARGETDURATION:1',
    '#EXT-X-MAP:URI="init.mp4"',
  ];

  for (const [index, segment] of media.entries()) {
    files.set(`${index}.m4s`, segment);
    lines.push('#EXTINF:1,', `${index}.m4s`);
  }

  await page.route('**/license', (route) => {
    requests.push(route.request().postData() ?? '');

    return route.fulfill({
      json: {
        keys: [{
          kty: 'oct',
          k: key.toString('base64url'),
          kid,
        }],
        type: 'temporary',
      },
    });
  });

  await serveMovie(page, [...lines, '#EXT-X-ENDLIST'], files, true);
  await expect.poll(() => requests).toHaveLength(1);
  expect(JSON.parse(requests[0] ?? '')).toMatchObject({ kids: [kid] });
}

// protection/clear-key
test('valid Clear Key credentials produce a visible picture', async ({ page }) => {
  await licensed(page);
  expect(await rendered(page, 0.2)).toBeGreaterThan(0.2);
});

// protection/decrypt
test('the license keeps the picture moving past the first protected group', async ({ page }) => {
  await licensed(page);
  const first = await rendered(page, 0.1);

  expect(first).toBeLessThan(1);
  expect(await rendered(page, 2)).toBeGreaterThan(2);
});

// errors/bad-vp9
test('invalid VP9 pictures report a decoder failure to the app', async ({ page }) => {
  const body = encode(['-f', 'webm'], 5, 'pipe:1', 'libvpx-vp9');
  const sync = Buffer.from([0x49, 0x83, 0x42]);
  const second = body.indexOf(sync, body.indexOf(sync) + 3);

  expect(second).toBeGreaterThan(0);
  body.writeUInt8(0, second);

  await page.route('**/broken.webm', (route) =>
    route.fulfill({
      body,
      contentType: 'video/webm',
    }));

  await start(page, '/broken.webm');

  await expect.poll(() => page.evaluate(() => window.broadcast.failures), {
    timeout: 12000,
  }).toContain('measured_decode_error');
});

async function closeBroadcast(page: Page) {
  const stream = await watch(page);

  stream.edge += 2;
  stream.closed = true;
  await page.waitForFunction(() => !window.player.live(), undefined, { timeout: 5000 });

  return stream.edge;
}

// live/finish
test('the closed broadcast becomes finite and ends once', async ({ page }) => {
  const end = await closeBroadcast(page);

  await expect.poll(() => page.evaluate(() => window.broadcast.ends), {
    timeout: 8000,
  }).toBe(1);

  expect(await page.evaluate(() => window.player.videoElement?.duration)).toBeCloseTo(end, 1);
});

// live/final-window
test('a viewer behind live can seek past the old buffer after closing', async ({ page }) => {
  const end = await closeBroadcast(page);

  await page.evaluate((time) => window.player.time(time), end - 1);
  await expect.poll(() => position(page)).toBeGreaterThan(end - 0.7);
  expect(await page.evaluate(() => window.broadcast.seeks.at(-1))).toBeCloseTo(end - 1, 0);
});

// live/excess-drift
test('falling outside the live window seeks toward the edge once', async ({ page }) => {
  const stream = await watch(page);

  await page.evaluate(() => {
    window.broadcast.seeks = [];
  });

  stream.first = 10;
  stream.edge = 18;
  await expect.poll(() => position(page), { timeout: 8000 }).toBeGreaterThan(15.3);
  const seeks = await page.evaluate(() => window.broadcast.seeks);

  expect(seeks).toHaveLength(1);
  expect(seeks[0]).toBeGreaterThanOrEqual(stream.edge - target);
  expect(seeks[0]).toBeLessThan(stream.edge);
});

// live/clock-wrap
test('video stays in step across the transport clock rollover', async ({ page }) => {
  const wrap = 2 ** 33 / 90000;
  const stream = await watch(page, broadcast(wrap - 7));
  const before = await rendered(page, 5);

  expect(before).toBeLessThan(7);
  stream.edge += 4;
  await expect.poll(() => position(page)).toBeGreaterThan(8);
  const picture = await page.evaluate(() => {
    const video = window.player.videoElement;

    if (!video)
      throw new Error('Missing video');

    return new Promise<number>((resolve) => {
      video.requestVideoFrameCallback((time, frame) => resolve(frame.mediaTime - video.currentTime));
    });
  });

  expect(Math.abs(picture)).toBeLessThan(0.2);
  expect(await position(page)).toBeLessThan(stream.edge);
});

// protection/encrypted-media
test('a valid AES-128 key renders the encrypted segment', async ({ page }) => {
  const stream = broadcast();

  stream.encryptFrom = 0;
  stream.closed = true;
  await serve(page, stream);
  await start(page);
  expect(await rendered(page, 0.5)).toBeGreaterThan(0.5);
  expect(stream.requests).toBe(1);
});

// lifetime/stale-view
test('a late detach from the old video leaves the replacement visible', async ({ page }) => {
  await watch(page);
  const old = await page.evaluateHandle(() => window.player.videoElement);

  await page.evaluate(async (url) => {
    const { player } = window;

    await player.backend('html5');
    await player.mute();

    player.playNow([{
      id: 'replacement',
      url,
    }]);
  }, playlist);

  const before = await rendered(page, 0.1);

  await old.evaluate((video) => {
    if (!video || video.isConnected)
      throw new Error('The previous view was not replaced');

    video.removeAttribute('src');
    video.load();
    video.dispatchEvent(new Event('emptied'));
  });

  await expect(page.locator('#player video')).toBeVisible();
  expect(await rendered(page, before)).toBeGreaterThan(before);
});

// lifetime/blocked-release
test('closing finishes while the playback engine has not answered play', async ({ page }) => {
  await watch(page);
  const result = await page.evaluate(async () => {
    const { player } = window;
    const video = player.videoElement;

    if (!video)
      throw new Error('Missing video');

    await player.pause();
    let unblock = () => {};
    const blocked = new Promise<void>((resolve) => {
      unblock = resolve;
    });
    const pending = new Promise<void>((resolve) => {
      video.play = () => {
        resolve();

        return blocked;
      };
    });
    const playing = Promise.allSettled([player.play()]);

    await pending;
    await player.dispose();
    const state = {
      phase: player.phase(),
      attached: video.isConnected,
    };

    unblock();
    await playing;

    return state;
  });

  expect(result).toEqual({
    phase: 'disposed',
    attached: false,
  });
});

// lifetime/detach-buffer
test('reloading closes the old stream before the next buffer accepts data', async ({ page }) => {
  await page.addInitScript(() => {
    const createUrl = URL.createObjectURL;
    let first: MediaSource | undefined;

    URL.createObjectURL = (source) => {
      if (source instanceof MediaSource) {
        first ??= source;
        window.initialStream = first;
      }

      return createUrl(source);
    };
  });

  await watch(page);
  const initial = await page.evaluate(() => {
    const first = window.initialStream;
    const append = SourceBuffer.prototype.appendBuffer;
    const state = first.readyState;

    SourceBuffer.prototype.appendBuffer = function (data) {
      if (!Array.from(first.sourceBuffers).includes(this)) {
        window.previousState ??= first.readyState;
      }

      append.call(this, data);
    };

    window.player.playItem('show', { startAt: 1 });

    return state;
  });

  expect(initial).toBe('open');
  await expect.poll(() => page.evaluate(() => window.previousState)).toBe('closed');
  expect(await rendered(page, 1)).toBeGreaterThan(1);
});
