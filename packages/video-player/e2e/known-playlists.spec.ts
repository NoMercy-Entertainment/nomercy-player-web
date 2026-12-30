import type { Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';

const manifest = '/film.m3u8';
const playlistType = 'application/vnd.apple.mpegurl';
const folder = '/e2e/media/ep1/v0';
const header = ['#EXTM3U', '#EXT-X-VERSION:7', '#EXT-X-TARGETDURATION:4'];
const end = '#EXT-X-ENDLIST';
const segment = (index: number) => `${folder}/seg_00${index}.ts`;
const piece = (index: number) => `#EXTINF:4,\n${segment(index)}`;
const movie = [...header, piece(0), piece(1), piece(2), end];
const variant = '#EXT-X-STREAM-INF:BANDWIDTH=400000,RESOLUTION=320x180';

declare global {
  interface Window {
    problems: string[];
    rejected: string[];
    streamFailures: string[];
    tracks: SourceBuffer[];
    writes: number[];
    appended: number[][];
    releaseTracks: (() => void)[];
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto('/e2e/fixture.html?defer');

  await page.evaluate(() => {
    window.problems = [];
    window.rejected = [];
    window.streamFailures = [];

    window.player.on('error', ({ error }) =>
      window.problems.push(error.code));

    window.player.on('fatal', ({ error }) =>
      window.problems.push(error.code));

    window.player.on('itemFailed', ({ error }) =>
      window.rejected.push(String(error.reason)));

    window.player.setup({
      muted: true,
      baseUrl: location.origin,
      recoveryLimits: {
        silentPieceSeconds: 4,
        noLineSeconds: 7,
      },
    });

    return window.player.ready();
  });

  await page.evaluate(() => {
    window.player.backend().on('stream:error', (event) => {
      if (event) {
        window.streamFailures.push(event.details);
      }
    });
  });
});

async function play(page: Page, url = manifest) {
  await page.evaluate((path) => {
    window.player.playNow([{
      id: path,
      url: path,
    }]);
  }, url);
}

async function serve(page: Page, lines: string[], path = manifest) {
  await page.route(new URL(path, page.url()).href, (route) =>
    route.fulfill({
      contentType: playlistType,
      body: lines.join('\n'),
    }));
}

async function start(page: Page, lines = movie) {
  await serve(page, lines);
  await play(page);
}

async function reaches(page: Page, seconds = 0.2) {
  const position = () => page.evaluate(() => window.player.time());

  await expect.poll(position, { timeout: 12_000 }).toBeGreaterThan(seconds);
  const errors = await page.evaluate(() => [...window.problems, ...window.rejected]);

  expect(errors).toEqual([]);
}

function requestsTo(page: Page, path: string) {
  const sent: string[] = [];

  page.on('request', (request) => {
    const url = request.url().split('?')[0];

    if (url === new URL(path, page.url()).href) {
      sent.push(request.headers()['range'] ?? 'full');
    }
  });

  return sent;
}

async function failure(page: Page) {
  const reasons = () => page.evaluate(() => window.rejected);

  await expect.poll(reasons, { timeout: 10_000 }).toHaveLength(1);

  return (await reasons())[0];
}

// line/playlist-duration
test('a nonzero sequence counts only the twelve recorded seconds', async ({ page }) => {
  await start(page, [...header, '#EXT-X-MEDIA-SEQUENCE:93', piece(0), piece(1), piece(2), end]);
  await reaches(page);
  const duration = await page.evaluate(() => window.player.duration());

  await serve(page, movie, '/control.m3u8');
  const loaded = page.waitForResponse('**/control.m3u8');

  await play(page, '/control.m3u8');
  await loaded;
  await page.waitForFunction(() => window.player.time() > 0.5);
  const reference = await page.evaluate(() => window.player.duration());

  // The encoder puts two frames of decode lead before the first picture at 15 fps.
  expect(reference - 2 / 15).toBeCloseTo(12, 2);
  expect(duration).toBeCloseTo(reference, 2);
});

// line/temporary-busy
test('a busy playlist opens on retry without a terminal error', async ({ page }) => {
  const sent = requestsTo(page, manifest);

  await serve(page, movie);
  await page.route('**/film.m3u8', (route) => route.fulfill({ status: 503 }), { times: 1 });
  await play(page);
  await reaches(page);
  expect(sent).toHaveLength(2);
});

// errors/broken-playlist
test('an unreadable playlist ends loading after one request', async ({ page }) => {
  const sent = requestsTo(page, manifest);

  await start(page, ['not a playlist', 'broken data']);

  await expect.poll(async () => {
    const errors = await page.evaluate(() => window.rejected);

    return sent.length > 1 || errors.length > 0;
  }, { timeout: 12_000 }).toBe(true);

  expect(sent).toEqual(['full']);
  await failure(page);
  const state = await page.evaluate(() => window.player.playState());

  expect(state).not.toBe('loading');
});

// errors/no-variants
test('a master with no playable codec reports a terminal failure', async ({ page }) => {
  const sent = requestsTo(page, '/invalid.m3u8');

  await start(page, ['#EXTM3U', `${variant},CODECS="invalid.00"`, '/invalid.m3u8']);
  await failure(page);
  expect(sent).toEqual([]);
  const state = await page.evaluate(() => window.player.playState());

  expect(state).not.toBe('playing');
});

// errors/bad-variant
test('a broken variant playlist leaves the other rendition playable', async ({ page }) => {
  const broken = '/broken.m3u8';
  const sent = requestsTo(page, broken);

  await serve(page, ['invalid playlist'], broken);
  await serve(page, movie, '/good.m3u8');

  await start(page, [
    '#EXTM3U',
    variant,
    '/good.m3u8',
    '#EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=640x360',
    broken,
  ]);

  await reaches(page);
  expect(sent.length).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.player.videoElement?.videoHeight)).toBe(180);
});

// errors/steering-clone
test('an invalid alternate host leaves the original delivery path working', async ({ page }) => {
  const steering = requestsTo(page, '/steering.json');
  const primary = requestsTo(page, segment(0));

  await page.route('**/steering.json*', (route) =>
    route.fulfill({
      json: {
        VERSION: 1,
        TTL: 120,
        'PATHWAY-PRIORITY': ['alternate', 'primary'],
        'PATHWAY-CLONES': [{
          'BASE-ID': 'primary',
          ID: 'alternate',
          'URI-REPLACEMENT': { HOST: 'localhost:invalid' },
        }],
      },
    }));

  await serve(page, movie, '/good.m3u8');

  await start(page, [
    '#EXTM3U',
    '#EXT-X-CONTENT-STEERING:SERVER-URI="/steering.json",PATHWAY-ID="primary"',
    `${variant},PATHWAY-ID="primary",STABLE-VARIANT-ID="low"`,
    '/good.m3u8',
  ]);

  await reaches(page);
  expect(steering).toHaveLength(1);
  expect(primary).toHaveLength(1);
});

// line/declared-gap
test('a segment declared missing is skipped without repeated requests', async ({ page }) => {
  const missing = requestsTo(page, segment(1));

  await start(page, [...header, piece(0), '#EXT-X-GAP', piece(1), piece(2), end]);
  await reaches(page, 8.2);
  expect(missing).toEqual([]);
});

// line/initial-gap
test('playback starts on the first frame after a leading gap', async ({ page }) => {
  await start(page, [...header, '#EXT-X-GAP', piece(0), piece(1), piece(2), end]);
  await reaches(page, 4.1);
  const first = await page.evaluate(() => window.player.videoElement?.buffered.start(0));

  // The first frame is presented two frames after its decode time at 15 fps.
  const firstPresentation = 4 + 2 / 15;

  expect(first).toBeCloseTo(firstPresentation, 3);
});

// line/end-reserve
test('a fully buffered film plays its last half second without waiting', async ({ page }) => {
  await start(page);
  await reaches(page);
  await page.waitForFunction(() => window.player.buffered() >= 11.95);
  const waits = await page.evaluate(async () => {
    const { player } = window;
    const reports: number[] = [];

    await player.time(11);

    player.on('waiting', () =>
      reports.push(player.time()));

    await new Promise<void>((resolve) => player.once('ended', () =>
      resolve()));

    return reports.filter((time) => time >= 11.5);
  });

  expect(waits).toEqual([]);
});

// errors/abort-silent
test('abandoning a segment on a movie change leaves playback healthy', async ({ page }) => {
  const abandoned = segment(1);
  const pending = page.waitForRequest(`**${abandoned}`);
  const stopped = page.waitForEvent('requestfailed', {
    predicate: (request) => request.url().endsWith(abandoned),
  });

  await page.route(`**${abandoned}`, () => {});
  await start(page);
  await pending;
  await serve(page, [...header, piece(0), end], '/next.m3u8');
  await play(page, '/next.m3u8');
  expect((await stopped).failure()?.errorText).toContain('ABORTED');
  await reaches(page);
});

async function bytes(page: Page, path: string) {
  const response = await page.request.get(path);

  expect(response.status()).toBe(200);

  return response.body();
}

async function sharedFile(page: Page, ignoreRange: boolean) {
  const path = '/shared.ts';
  const first = await bytes(page, '/e2e/media/ep1/v1/seg_000.ts');
  const second = await bytes(page, segment(1));
  const file = Buffer.concat([first, second]);
  const split = first.length;
  const ranges = [`bytes=0-${split - 1}`, `bytes=${split}-${file.length - 1}`];

  await page.route(`**${path}`, (route) => {
    const range = route.request().headers()['range'];
    const body = range === ranges[0]
      ? first
      : second;

    if (ignoreRange) {
      return route.fulfill({
        contentType: 'video/mp2t',
        body: file,
      });
    }

    return route.fulfill({
      status: 206,
      contentType: 'video/mp2t',
      headers: { 'Content-Range': `bytes ${range?.slice(6)}/${file.length}` },
      body,
    });
  });

  return {
    sent: requestsTo(page, path),
    ranges,
    parts: [
      `#EXTINF:4,\n#EXT-X-BYTERANGE:${split}@0\n${path}`,
      '#EXT-X-DISCONTINUITY',
      `#EXTINF:4,\n#EXT-X-BYTERANGE:${second.length}@${split}\n${path}`,
    ],
  };
}

// line/shared-file
test('successive byte ranges in one file play in order without repetition', async ({ page }) => {
  const { sent, ranges, parts } = await sharedFile(page, false);

  await start(page, [...header, ...parts, end]);
  await reaches(page);
  expect(await page.evaluate(() => window.player.videoElement?.videoHeight)).toBe(360);
  await reaches(page, 5);
  expect(await page.evaluate(() => window.player.videoElement?.videoHeight)).toBe(180);
  expect(sent).toEqual(ranges);
  const played = await page.evaluate(() => window.player.videoElement?.played.length);

  expect(played).toBe(1);
});

// line/range-ignored
test('a whole file response starts at the requested offset', async ({ page }) => {
  const { sent, ranges, parts } = await sharedFile(page, true);

  await start(page, [...header, ...parts.slice(-1), end]);
  await reaches(page);
  expect(sent).toEqual(ranges.slice(1));
  expect(await page.evaluate(() => window.player.videoElement?.videoHeight)).toBe(180);
  const buffered = await page.evaluate(() => window.player.buffered());

  expect(buffered - 2 / 15).toBeCloseTo(4, 1);
});

type Transfer = 'gzip' | 'chunked' | 'retry' | 'cut' | 'corrupt';

function filmServer(data: Buffer, mode: Transfer) {
  const sent: number[] = [];
  const server = createServer((_request, response) => {
    sent.push(data.length);
    response.setHeader('Access-Control-Allow-Origin', '*');
    response.setHeader('Content-Type', 'video/mp2t');
    const half = data.subarray(0, Math.floor(data.length / 2));

    if (mode === 'gzip') {
      response.setHeader('Content-Encoding', 'gzip');
      response.end(gzipSync(data));
    } else if (mode === 'cut' || (mode === 'retry' && sent.length === 1)) {
      response.setHeader('Content-Length', data.length);
      response.setHeader('Connection', 'close');
      response.end(half);
    } else if (mode === 'corrupt') {
      response.end(Buffer.alloc(data.length));
    } else {
      response.write(half);
      response.end(data.subarray(half.length));
    }
  });

  return {
    sent,
    server,
  };
}

async function transfer(page: Page, mode: Transfer) {
  const data = await bytes(page, segment(0));
  const { sent, server } = filmServer(data, mode);

  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();

  if (!address || typeof address === 'string')
    throw new Error('Missing local server address');

  page.once('close', () => {
    server.close();
    server.closeAllConnections();
  });

  await start(page, [...header, '#EXTINF:4,', `http://127.0.0.1:${address.port}/film.ts`, end]);

  return sent;
}

// line/gzip
test('compressed media plays beyond its compressed byte count', async ({ page }) => {
  const sent = await transfer(page, 'gzip');

  await reaches(page, 3.8);
  expect(sent).toHaveLength(1);
});

// line/unknown-length
test('a response without a length plays through the final frame', async ({ page }) => {
  const sent = await transfer(page, 'chunked');

  await reaches(page, 3.8);
  await page.waitForFunction(() => window.player.videoElement?.ended);
  expect(sent).toHaveLength(1);
});

function recordMedia() {
  const append = SourceBuffer.prototype.appendBuffer;

  window.appended = [];

  SourceBuffer.prototype.appendBuffer = function (data) {
    const bytes = ArrayBuffer.isView(data)
      ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
      : new Uint8Array(data);

    window.appended.push(Array.from(bytes));
    append.call(this, data);
  };
}

// Compare the encoded samples independently of track order and fragment metadata.
async function samples(page: Page, mode: 'chunked' | 'retry') {
  const sent = await transfer(page, mode);

  await reaches(page, 3.8);
  await page.waitForFunction(() => window.player.videoElement?.ended);
  const chunks = await page.evaluate(() => window.appended.splice(0));
  const result: string[] = [];

  for (const chunk of chunks) {
    const data = Buffer.from(chunk);

    for (let offset = 0; offset < data.length;) {
      const size = data.readUInt32BE(offset);

      if (size < 8 || offset + size > data.length)
        throw new Error('Invalid media box size');

      if (data.toString('ascii', offset + 4, offset + 8) === 'mdat') {
        result.push(data.toString('base64', offset + 8, offset + size));
      }

      offset += size;
    }
  }

  expect(sent).toHaveLength(mode === 'retry'
    ? 2
    : 1);

  return result.sort();
}

// line/retry-bytes
test('retrying a partial segment feeds each audio and video sample only once', async ({ page }) => {
  await page.evaluate(recordMedia);
  const control = await samples(page, 'chunked');

  expect(control).toHaveLength(2);
  await page.evaluate(() => window.player.stop());
  const retried = await samples(page, 'retry');

  expect(retried).toEqual(control);
});

// line/truncated-segment
test('a cut transfer and a complete corrupt segment give different reasons', async ({ page }) => {
  const details = () => page.evaluate(() => window.streamFailures);

  await transfer(page, 'cut');
  await expect.poll(details).toContain('fragLoadError');

  await page.evaluate(() => {
    window.player.stop();
    window.streamFailures = [];
  });

  await transfer(page, 'corrupt');
  await expect.poll(details).toContain('fragParsingError');
  expect(await details()).not.toContain('fragLoadError');
});

// errors/dns
test('a failed host lookup reaches the app as a network failure', async ({ page }) => {
  const requests = requestsTo(page, manifest);

  await page.route('**/film.m3u8', (route) =>
    route.abort('namenotresolved'));

  await play(page);
  expect(await failure(page)).toBe('network_unreachable');
  expect(requests.length).toBeGreaterThan(0);
});

// errors/invalid-aac
test('a reserved AAC sampling frequency reaches the app as a media error', async ({ page }) => {
  // ADTS with reserved frequency index 13, stereo and an eight-byte frame.
  const frame = Buffer.from([0xFF, 0xF1, 0x74, 0x80, 0x01, 0x1F, 0xFC, 0]);
  const body = Buffer.concat(Array.from<Buffer>({ length: 64 }).fill(frame));

  await page.route('**/sound.aac', (route) =>
    route.fulfill({
      contentType: 'audio/aac',
      body,
    }));

  await start(page, [...header, '#EXTINF:4,', '/sound.aac', end]);
  const reason = await failure(page);

  expect(['source_corrupt', 'measured_decode_error']).toContain(reason);
});

async function observeBuffers(page: Page) {
  await page.evaluate(() => {
    window.tracks = [];
    const add = MediaSource.prototype.addSourceBuffer;

    MediaSource.prototype.addSourceBuffer = function (type) {
      const buffer = add.call(this, type);

      window.tracks.push(buffer);

      return buffer;
    };
  });
}

async function withHole(page: Page, boundary = 4) {
  await observeBuffers(page);
  await start(page);
  await reaches(page);
  await page.waitForFunction(() => window.player.buffered() > 11.9);
  const ranges = await page.evaluate(async (edge) => {
    const { player, tracks } = window;

    player.pause();
    await player.time(3.5);

    await Promise.all(tracks.map((buffer) => new Promise<void>((resolve) => {
      buffer.addEventListener('updateend', () => resolve(), { once: true });
      buffer.remove(edge - 0.2, edge);
    })));

    const buffered = player.videoElement?.buffered;

    return buffered && buffered.length > 1
      ? [buffered.end(0), buffered.start(1)]
      : [];
  }, boundary);

  expect(ranges).toHaveLength(2);
  const gap = Number(ranges[1]) - Number(ranges[0]);

  expect(gap).toBeGreaterThan(0);
  expect(gap).toBeLessThan(0.5);
}

// line/buffer-hole
test('playback crosses a short buffer gap without a manual seek', async ({ page }) => {
  await withHole(page);
  await page.evaluate(() => window.player.play());
  await reaches(page, 5);
});

// line/paused-hole
test('a short gap after the paused frame leaves the playhead alone', async ({ page }) => {
  await page.clock.install();
  await withHole(page);
  const position = await page.evaluate(() => window.player.videoElement?.currentTime);

  await page.clock.runFor(12_000);
  const after = await page.evaluate(() => window.player.videoElement?.currentTime);

  expect(after).toBe(position);
});

// line/append-timeout
test('an unfinished media append ends in a bounded failure', async ({ page }) => {
  await page.evaluate(() => {
    window.writes = [];

    SourceBuffer.prototype.appendBuffer = function (data) {
      window.writes.push(data.byteLength);

      Object.defineProperty(this, 'updating', {
        value: true,
        configurable: true,
      });
    };
  });

  await start(page);
  await page.waitForFunction(() => window.writes.length > 0);
  await failure(page);
  expect(await page.evaluate(() => window.player.playState())).not.toBe('loading');
});

async function limitBuffer(page: Page) {
  await page.evaluate(() => {
    const append = SourceBuffer.prototype.appendBuffer;
    let full: SourceBuffer | undefined;

    window.writes = [];

    SourceBuffer.prototype.appendBuffer = function (data) {
      if (!full && this.buffered.length && window.player.time() > 5) {
        full = this;
      }

      if (this === full) {
        window.writes.push(this.buffered.start(0));

        if (window.writes.length === 1)
          throw new DOMException('Full', 'QuotaExceededError');
      }

      append.call(this, data);
    };
  });
}

// line/quota
test('a full buffer retries with less old media before playback fails', async ({ page }) => {
  await limitBuffer(page);

  await page.route(`**${segment(2)}`, async (route) => {
    await page.waitForFunction(() => window.player.time() > 5);
    await route.continue();
  });

  await start(page);
  await reaches(page, 9);
  const starts = await page.evaluate(() => window.writes);

  expect(starts.length).toBeGreaterThanOrEqual(2);
  expect(starts[1]).toBeGreaterThan(Number(starts[0]));
});

async function holdTracks(page: Page) {
  await observeBuffers(page);

  await page.evaluate(() => {
    const append = SourceBuffer.prototype.appendBuffer;
    const held = new Set<SourceBuffer>();

    window.releaseTracks = [];

    SourceBuffer.prototype.appendBuffer = function (data) {
      if (this.buffered.length && !held.has(this)) {
        held.add(this);
        window.releaseTracks.push(() => append.call(this, data));

        return;
      }

      append.call(this, data);
    };
  });
}

// line/multiple-waits
test('playback waits for both audio and video before resuming', async ({ page }) => {
  await holdTracks(page);
  await start(page);
  await reaches(page);

  await page.waitForFunction(() =>
    window.releaseTracks.length === 2 && window.player.videoElement?.readyState === 2);

  const state = await page.evaluate(async () => {
    window.releaseTracks.shift()?.();

    await new Promise<void>((resolve) => {
      for (const track of window.tracks) {
        track.addEventListener('updateend', () => resolve(), { once: true });
      }
    });

    return window.player.videoElement?.readyState;
  });

  expect(state).toBeLessThan(3);
  await page.evaluate(() => window.releaseTracks.shift()?.());
  await reaches(page, 5);
});

async function freeze(page: Page, recoverable: boolean) {
  await page.clock.install();

  if (recoverable) {
    await start(page);
    await reaches(page, 0.5);
    await page.waitForFunction(() => window.player.buffered() > 10);
  } else {
    // The automatic seek limit applies when there is a second range ahead.
    await withHole(page, 8);
    await page.evaluate(() => window.player.play());
  }

  return page.evaluate(stopClock, recoverable);
}

function stopClock(canRecover: boolean) {
  const video = window.player.videoElement;

  if (!video || video.paused)
    throw new Error('Expected a playing video');

  const stopped = video.currentTime;

  // Stop Chromium's clock while the element still reports normal playback.
  video.playbackRate = 0;

  Object.defineProperty(video, 'playbackRate', {
    configurable: true,
    value: 1,
  });

  window.writes = [];

  Object.defineProperty(video, 'currentTime', {
    configurable: true,
    get: () => stopped,
    set: (target: number) => {
      window.writes.push(target);

      if (!canRecover) return;

      Reflect.deleteProperty(video, 'currentTime');
      Reflect.deleteProperty(video, 'playbackRate');
      video.currentTime = target;
      video.playbackRate = 1;
    },
  });

  return stopped;
}

// line/stuck-buffered
test('a frozen playhead inside buffered video recovers without a viewer seek', async ({ page }) => {
  const stopped = await freeze(page, true);

  await page.clock.runFor(4_000);
  await reaches(page, stopped + 1);
  const attempts = await page.evaluate(() => window.writes);

  expect(attempts[0]).toBeGreaterThan(stopped);
});

// line/stuck-limit
test('a frozen clock stops receiving recovery seeks until it moves again', async ({ page }) => {
  const stopped = await freeze(page, false);

  await page.clock.runFor(15_000);
  const attempts = await page.evaluate(() => window.writes);

  expect(attempts.length).toBeGreaterThan(0);
  expect(attempts.length).toBeLessThanOrEqual(3);
  await page.clock.runFor(15_000);
  expect(await page.evaluate(() => window.writes)).toEqual(attempts);
  expect(await page.evaluate(() => window.player.videoElement?.currentTime)).toBe(stopped);
});
