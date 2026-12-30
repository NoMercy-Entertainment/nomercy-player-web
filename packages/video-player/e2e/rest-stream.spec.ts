import type { Page, Route } from '@playwright/test';
import type { Buffer } from 'node:buffer';
import type { NMVideoPlayer } from '../src/index';
import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    player: NMVideoPlayer;
    __playerReady: boolean;
    failures: string[];
    buffers: SourceBuffer[];
  }
}

const film = '/film.m3u8';
const seconds = 2;
const colors = ['red', 'green', 'blue', 'yellow'];

function segment(index: number, audioSeconds = seconds, track = 'both') {
  const color = colors[index % colors.length];
  const finalFrame = index === 3 && track !== 'audio'
    ? ['-vf', 'drawbox=color=white:t=fill:enable=eq(n\\,39)']
    : [];
  const options = new Map([['video', ['-an']], ['audio', ['-vn']]]);

  return execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    `color=${color}:s=160x90:r=20:d=${seconds}`,
    '-f',
    'lavfi',
    '-i',
    `sine=frequency=440:duration=${audioSeconds}`,
    ...finalFrame,
    '-c:v',
    'libx264',
    '-preset',
    'ultrafast',
    '-g',
    '20',
    '-c:a',
    'aac',
    '-output_ts_offset',
    String(index * seconds + 1),
    ...options.get(track) ?? [],
    '-muxdelay',
    '0',
    '-f',
    'mpegts',
    'pipe:1',
  ], { timeout: 5000 });
}

interface Stream {
  length?: number;
  live?: boolean;
  delay?: number;
  pressure?: boolean;
  short?: boolean;
  preview?: boolean;
  separate?: boolean;
  holdAudio?: (index: number) => Promise<void>;
  hold?: (index: number) => Promise<void>;
}

function manifest(length: number, live = false) {
  const lines = Array.from({ length }, (_, index) =>
    `#EXTINF:${seconds},\n/${index}.ts`);

  return [
    '#EXTM3U',
    '#EXT-X-VERSION:3',
    `#EXT-X-TARGETDURATION:${seconds}`,
    ...lines,
    live
      ? ''
      : '#EXT-X-ENDLIST',
  ].join('\n');
}

async function serve(page: Page, stream: Stream = {}) {
  const length = stream.length ?? 4;
  const body = manifest(length, stream.live);

  await page.route('**/film.m3u8', (route) =>
    route.fulfill({
      contentType: 'application/vnd.apple.mpegurl',
      body,
    }));

  if (stream.separate) {
    await alternateAudio(page, body, stream);
  }

  const pieces = new Map<number, Buffer>();

  await page.route(/\/\d+\.ts$/, async (route: Route) => {
    const index = Number.parseInt(new URL(route.request().url()).pathname.slice(1));

    await stream.hold?.(index);

    const short = stream.short && index === length - 1;
    const track = stream.separate
      ? 'video'
      : 'both';
    const data = pieces.get(index) ?? segment(index, short
      ? 0.5
      : seconds, track);

    pieces.set(index, data);

    await route.fulfill({
      contentType: 'video/mp2t',
      body: data,
    });
  });
}

async function open(page: Page, full = false) {
  await page.goto(full
    ? '/e2e/fixture-full.html'
    : '/e2e/fixture.html?defer');

  await page.waitForFunction(() => window.__playerReady || !!window.player);
}

function playbackOptions(stream: Stream) {
  const url = stream.separate
    ? '/master.m3u8'
    : film;

  return {
    muted: true,
    autoPlay: true,
    liveSync: {
      targetLatency: stream.delay ?? 6,
      forwardBuffer: 4,
    },
    ...(stream.pressure && {
      recoveryLimits: {
        noLineSeconds: 3,
        silentPieceSeconds: 3,
      },
    }),
    playlist: [{
      id: 'film',
      url,
    }],
  };
}

async function configure(page: Page, stream: Stream) {
  await page.evaluate(({ options, preview }) => {
    window.failures = [];

    window.player.on('itemFailed', ({ error }) =>
      window.failures.push(error.code));

    window.player.on('error', ({ error }) =>
      window.failures.push(error.code));

    window.player.setup({
      ...options,
      ...(preview && {
        thumbnailSource: () => ({
          load: async () => true,
          unload() {},
          lookup: () => preview,
        }),
      }),
    });
  }, {
    options: playbackOptions(stream),
    preview: stream.preview
      ? previewFrame
      : null,
  });
}

const previewFrame = {
  spriteUrl: '/preview.png',
  x: 0,
  y: 0,
  w: 960,
  h: 540,
  start: 0,
  end: 8,
};

async function start(page: Page, stream: Stream = {}, full = false) {
  await serve(page, stream);
  await open(page, full);
  await configure(page, stream);
  await page.waitForFunction(() => window.player.time() > 0.05, null, { timeout: 8000 });
}

async function seek(page: Page, target: number) {
  await page.evaluate((time) => {
    void window.player.time(time, { source: 'user' });
  }, target);
}

async function advances(page: Page, target: number) {
  await expect.poll(() => page.evaluate(() => window.player.time())).toBeGreaterThan(target + 0.2);
  const position = await page.evaluate(() => window.player.time());

  expect(position).toBeLessThan(target + 1.5);
}

async function pixel(page: Page) {
  return page.evaluate(() => {
    const video = window.player.videoElement;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');

    if (!video || !context)
      throw new Error('No picture');

    context.drawImage(video, 0, 0);

    return Array.from(context.getImageData(20, 20, 1, 1).data).slice(0, 3);
  });
}

// start/inline
test('playing video stays inline in the page', async ({ page }) => {
  await start(page);

  expect(await page.evaluate(() => window.player.videoElement?.playsInline)).toBe(true);
  expect(await page.evaluate(() => document.fullscreenElement)).toBeNull();
});

// start/multiple-segments
test('every segment displays its picture and the movie finishes', async ({ page }) => {
  await start(page);

  for (const [index, color] of colors.entries()) {
    await advances(page, index * seconds);
    const channels = await pixel(page);

    expect(channels.map((value) => value > 90)).toEqual([
      color === 'red' || color === 'yellow',
      color === 'green' || color === 'yellow',
      color === 'blue',
    ]);
  }

  await expect.poll(() => page.evaluate(() => window.player.videoElement?.ended)).toBe(true);
});

// seek/paused-back
test('a paused seek into retained video resumes without loading again', async ({ page }) => {
  await start(page);
  await advances(page, 2);
  await page.evaluate(() => window.player.pause());

  const before = await page.evaluate(() => {
    const video = window.player.videoElement;

    video?.addEventListener('loadstart', () =>
      window.failures.push('reload'));

    return video?.buffered.start(0);
  });

  expect(before).toBeLessThan(1);
  await seek(page, 1);
  await page.evaluate(() => window.player.play());
  await advances(page, 1);
  expect(await page.evaluate(() => window.failures)).toEqual([]);
});

// seek/stale-frame
test('a paused seek replaces the old picture on the same decoder', async ({ page }) => {
  await start(page);
  await page.evaluate(() => window.player.pause());

  const element = await page.evaluateHandle(() => window.player.videoElement);

  expect((await pixel(page))[0]).toBeGreaterThan(220);
  await seek(page, 4.5);
  await expect.poll(() => pixel(page).then(([,, blue]) => blue)).toBeGreaterThan(220);
  expect(await page.evaluate((video) => video === window.player.videoElement, element)).toBe(true);
});

// seek/clipped-video
test('a seek inside a clip keeps the picture within its bounds', async ({ page }) => {
  await start(page);

  await page.evaluate(() => {
    window.player.playSegment({
      startSec: 4.2,
      endSec: 5.99,
      onEnd: 'hold',
    });
  });

  await advances(page, 4.2);
  await seek(page, 5.94);
  await page.waitForFunction(() => window.player.videoElement?.paused);

  const stopped = await page.evaluate(() => window.player.time());

  expect(stopped).toBeGreaterThanOrEqual(5.94);
  expect.soft(stopped).toBeLessThanOrEqual(5.99);
  expect((await pixel(page))[2]).toBeGreaterThan(220);
});

// seek/transport-stream
test('a seek into the last transport segment displays its final picture', async ({ page }) => {
  await start(page);
  await seek(page, 7.7);
  await expect.poll(() => page.evaluate(() => window.player.videoElement?.ended)).toBe(true);

  expect(await page.evaluate(() => window.player.time())).toBeGreaterThanOrEqual(7.95);
  await expectLastFrame(page);
});

async function expectLastFrame(page: Page) {
  await expect.poll(async () => {
    const channels = await pixel(page);

    return channels.map((value) => value > 220);
  }).toEqual([true, true, true]);
}

async function stalled(page: Page) {
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const held = new Set<number>();

  await start(page, {
    hold: async (index) => {
      if (!index) return;

      held.add(index);
      await pending;
    },
  });

  await page.evaluate(() => window.player.pause());

  const end = await page.evaluate(() => window.player.videoElement?.buffered.end(0));

  expect(end).toBeLessThan(2.5);

  return {
    release,
    held,
  };
}

async function pendingSeek(page: Page) {
  const { release, held } = await stalled(page);

  await seek(page, 6.5);
  await expect.poll(() => held.has(3)).toBe(true);

  return release;
}

// seek/unbuffered
test('a seek stays pending until the missing segment arrives', async ({ page }) => {
  const release = await pendingSeek(page);
  const seeking = () => page.evaluate(() => window.player.videoElement?.seeking);

  expect(await seeking()).toBe(true);
  release();
  await expect.poll(seeking).toBe(false);
  expect(await page.evaluate(() => window.player.time())).toBeCloseTo(6.5);
});

// seek/play-pending
test('play during a seek waits for the missing segment', async ({ page }) => {
  const release = await pendingSeek(page);

  await page.evaluate(() => {
    window.player.once('playing', () =>
      window.failures.push('playing'));

    void window.player.play();
  });

  await page.waitForFunction(() => window.player.videoElement?.paused === false);

  expect(await page.evaluate(() => window.failures)).toEqual([]);
  release();
  await advances(page, 6.5);
  expect(await page.evaluate(() => window.failures)).toEqual(['playing']);
});

// seek/paused-target
test('the paused picture changes to yellow only when the target arrives', async ({ page }) => {
  const release = await pendingSeek(page);

  expect((await pixel(page))[1]).toBeLessThan(80);
  release();
  await expect.poll(async () => (await pixel(page))[1]).toBeGreaterThan(220);
  expect((await pixel(page))[0]).toBeGreaterThan(220);
  expect(await page.evaluate(() => window.player.videoElement?.paused)).toBe(true);
});

// seek/rapid
test('only the final unbuffered seek determines where playback resumes', async ({ page }) => {
  const { release } = await stalled(page);

  for (const target of [6.5, 2.5, 4.5]) {
    await seek(page, target);
  }

  release();
  await page.evaluate(() => window.player.play());
  await advances(page, 4.5);
  expect((await pixel(page))[2]).toBeGreaterThan(220);
});

// seek/evicted
test('a paused jump beyond the retained range resumes at its target', async ({ page }) => {
  const release = await pendingSeek(page);

  release();
  await page.evaluate(() => window.player.play());
  await advances(page, 6.5);
  expect((await pixel(page))[1]).toBeGreaterThan(220);
});

async function observeBuffers(page: Page) {
  await page.addInitScript(() => {
    window.buffers = [];
    const create = MediaSource.prototype.addSourceBuffer;

    MediaSource.prototype.addSourceBuffer = function (type) {
      const buffer = create.call(this, type);

      window.buffers.push(buffer);

      return buffer;
    };
  });
}

async function removeRange(page: Page, start: number, end: number) {
  await page.waitForFunction(() => {
    const buffers = window.buffers;

    return buffers.length > 0 && buffers.every((buffer) =>
      !buffer.updating && buffer.buffered.length && buffer.buffered.end(0) > 7);
  });

  await page.evaluate(([left, right]) => {
    for (const buffer of window.buffers) {
      buffer.remove(left, right);
    }
  }, [start, end] as const);

  await page.waitForFunction(() => window.buffers.every((buffer) => !buffer.updating));
}

async function hole(page: Page) {
  await observeBuffers(page);
  await start(page);
  await removeRange(page, 2.8, 3);

  return page.evaluate(() => {
    const ranges = window.player.videoElement?.buffered;

    if (!ranges)
      throw new Error('Missing ranges');

    return {
      left: ranges.end(0),
      right: ranges.start(1),
    };
  });
}

// line/cross-hole
test('playback crosses a timestamp gap on its own', async ({ page }) => {
  const { left, right } = await hole(page);

  expect(await page.evaluate(() => window.player.time())).toBeLessThan(left);
  await advances(page, right);
  expect((await pixel(page))[1]).toBeGreaterThan(90);
});

// seek/inside-hole
test('a seek into a timestamp gap continues in the next range', async ({ page }) => {
  const { left, right } = await hole(page);

  await seek(page, (left + right) / 2);
  await advances(page, right);
  expect((await pixel(page))[1]).toBeGreaterThan(90);
});

// seek/live-window
test('a seek past live lands inside the playable window', async ({ page }) => {
  await start(page, {
    live: true,
    length: 8,
  });

  const range = await page.evaluate(() => {
    const windowRange = window.player.seekable();

    return {
      start: windowRange.start(0),
      end: windowRange.end(0),
    };
  });

  await seek(page, range.end + 30);
  await expect.poll(() => page.evaluate(() => window.player.videoElement?.seeking)).toBe(false);

  const landed = await page.evaluate(() => window.player.time());

  expect(landed).toBeGreaterThanOrEqual(range.start);
  expect(landed).toBeLessThanOrEqual(range.end);
});

// start/first-buffer
test('live starts at the requested delay when enough media exists', async ({ page }) => {
  await start(page, {
    live: true,
    length: 8,
  });

  const delay = await page.evaluate(() => window.player.seekable().end(0) - window.player.time());

  expect(delay).toBeGreaterThan(5);
  expect(delay).toBeLessThanOrEqual(6.2);
});

// line/forward-limit
test('steady live playback keeps the configured four seconds ahead', async ({ page }) => {
  await start(page, {
    live: true,
    length: 8,
    delay: 12,
  });

  for (const second of [5, 7]) {
    await advances(page, second);

    const ahead = await page.evaluate(() => window.player.buffered() - window.player.time());

    expect.soft(ahead).toBeGreaterThanOrEqual(3);
    expect.soft(ahead).toBeLessThanOrEqual(4 + seconds);
  }
});

// line/unequal-end
test('when sound ends early the final video frames still play', async ({ page }) => {
  await start(page, { short: true });
  await seek(page, 6.25);
  await advances(page, 7);
  expect((await pixel(page))[1]).toBeGreaterThan(220);
  await expect.poll(() => page.evaluate(() => window.player.videoElement?.ended)).toBe(true);
  expect(await page.evaluate(() => window.player.time())).toBeGreaterThanOrEqual(7.95);
});

// line/eviction-clock
test('removing old media never moves the playing clock backward', async ({ page }) => {
  await observeBuffers(page);
  await start(page);
  await seek(page, 4.25);
  await advances(page, 4.25);

  const before = await page.evaluate(() => {
    const clock = window.player.time();

    window.player.on('time', ({ time }) => {
      if (time < clock) {
        window.failures.push('clock reversed');
      }
    });

    return clock;
  });

  await removeRange(page, 0, 2);
  expect(await bufferStart(page)).toBeGreaterThan(1.9);
  await advances(page, before);
  expect(await page.evaluate(() => window.failures)).toEqual([]);
});

async function drag(page: Page, fraction: number) {
  const bar = page.locator('.slider-bar');
  const box = await bar.boundingBox();

  if (!box)
    throw new Error('No progress bar');

  const y = box.y + box.height / 2;

  await page.mouse.move(box.x + 5, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * fraction, y);
  await expect(bar).toHaveClass(/slider-scrubbing/);
}

// seek/final-frame
test('scrubbing to the end leaves the last frame on screen', async ({ page }) => {
  await start(page, {}, true);
  await page.evaluate(() => window.player.pause());
  await drag(page, 1);
  await page.mouse.up();
  await expect.poll(() => page.evaluate(() => window.player.time())).toBeGreaterThan(7.95);

  await expectLastFrame(page);
});

async function servePreview(page: Page) {
  const body = execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    `color=blue:s=${previewFrame.w}x${previewFrame.h}`,
    '-frames:v',
    '1',
    '-f',
    'image2pipe',
    '-c:v',
    'png',
    'pipe:1',
  ], { timeout: 5000 });

  await page.route('**/preview.png', (route) =>
    route.fulfill({
      contentType: 'image/png',
      body,
    }));
}

// seek/preview-size
test('a wide preview fits inside the player and keeps its proportions', async ({ page }) => {
  await servePreview(page);
  await start(page, { preview: true }, true);
  await drag(page, 0.5);

  const preview = page.locator('.slider-pop-image');

  await expect(preview).toHaveCSS('background-image', /preview.png/);

  const image = await preview.boundingBox();
  const container = await page.locator('#player').boundingBox();

  if (!image || !container)
    throw new Error('Preview or player hidden');

  expect(image.width / image.height).toBeCloseTo(previewFrame.w / previewFrame.h, 2);
  expect(image.x).toBeGreaterThanOrEqual(container.x);
  expect(image.y).toBeGreaterThanOrEqual(container.y);
  expect(image.x + image.width).toBeLessThanOrEqual(container.x + container.width);
  expect(image.y + image.height).toBeLessThanOrEqual(container.y + container.height);
  await page.mouse.up();
});

// system-media/ended-toggle
test('a media toggle after the end restarts the movie', async ({ page }) => {
  await start(page, {}, true);
  await seek(page, 7.7);
  await page.waitForFunction(() => window.player.videoElement?.ended);
  await page.keyboard.press('MediaPlayPause');
  await page.waitForFunction(() => !window.player.videoElement?.paused && window.player.time() < 1);
  await advances(page, 0);
  expect((await pixel(page))[0]).toBeGreaterThan(220);
});

// start/preload-override
test('autoplay loads video even with preloading off', async ({ page }) => {
  const body = execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'color=blue:s=160x90:d=3',
    '-c:v',
    'libx264',
    '-movflags',
    'frag_keyframe+empty_moov',
    '-f',
    'mp4',
    'pipe:1',
  ], { timeout: 5000 });

  await page.route('**/film.mp4', (route) =>
    route.fulfill({
      contentType: 'video/mp4',
      body,
    }));

  await open(page);

  await page.evaluate(() => {
    window.player.setup({
      muted: true,
      autoPlay: true,
      preload: 'none',
      playlist: [{
        id: 'film',
        url: '/film.mp4',
      }],
    });
  });

  await advances(page, 0);
  expect((await pixel(page))[2]).toBeGreaterThan(220);
});

async function sound(page: Page) {
  const meter = await page.evaluateHandle(async () => {
    const video = window.player.videoElement;

    if (!video)
      throw new Error('No video to listen to');

    const context = new AudioContext();
    const input = context.createMediaElementSource(video);
    const analyzer = context.createAnalyser();
    const output = context.createGain();

    output.gain.value = 0;

    input.connect(analyzer).connect(output)
      .connect(context.destination);

    await context.resume();
    video.muted = false;
    video.volume = 1;

    return analyzer;
  });

  return () => meter.evaluate((analyzer) => {
    const samples = new Float32Array(analyzer.fftSize);

    analyzer.getFloatTimeDomainData(samples);

    return Math.max(...samples);
  });
}

// line/short-track-return
test('seeking back from a silent tail restores sound', async ({ page }) => {
  await start(page, { short: true });

  const peak = await sound(page);

  await expect.poll(peak).toBeGreaterThan(0.05);
  await seek(page, 7);
  await advances(page, 7);
  expect(await peak()).toBeLessThan(0.001);
  await seek(page, 2.5);
  await advances(page, 2.5);
  await expect.poll(peak).toBeGreaterThan(0.05);
});

// line/seek-refresh
test('sound and picture return together after a partially loaded seek', async ({ page }) => {
  const release = await pendingSeek(page);
  const peak = await sound(page);

  release();
  await page.evaluate(() => window.player.play());
  await advances(page, 6.5);

  expect(await peak()).toBeGreaterThan(0.05);
  expect((await pixel(page))[1]).toBeGreaterThan(220);
});

async function fillBuffer(page: Page, permanent: boolean) {
  await page.addInitScript((always) => {
    const append = SourceBuffer.prototype.appendBuffer;
    let refused = false;

    SourceBuffer.prototype.appendBuffer = function (data) {
      const loaded = this.buffered;

      if (loaded.length && loaded.end(0) > 5 && (!refused || always)) {
        refused = true;
        window.failures.push('full');
        throw new DOMException('Media buffer full', 'QuotaExceededError');
      }

      append.call(this, data);
    };
  }, permanent);

  await start(page, {
    pressure: permanent,
    hold: async (index) => {
      if (index === 3) {
        await page.waitForFunction(() => window.player.time() > 4);
      }
    },
  });

  await page.waitForFunction(() => window.failures.includes('full'));
}

function bufferStart(page: Page) {
  return page.evaluate(() => window.player.videoElement?.buffered.start(0));
}

// line/buffer-full
test('a full buffer frees old media and loads the last segment', async ({ page }) => {
  await fillBuffer(page, false);
  await advances(page, 6.5);
  expect(await bufferStart(page)).toBeGreaterThan(0);
  expect((await pixel(page))[1]).toBeGreaterThan(220);
});

// line/quota
test('persistent buffer pressure ends in progress or a reported failure', async ({ page }) => {
  await fillBuffer(page, true);

  await expect.poll(() => page.evaluate(() => {
    const failed = window.failures.some((message) => message !== 'full');

    return failed || window.player.time() > 6.5;
  }), { timeout: 8000 }).toBe(true);
});

async function alternateAudio(page: Page, playlist: string, stream: Stream) {
  const contentType = 'application/vnd.apple.mpegurl';
  const soundTrack = '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="sound",NAME="Tone",DEFAULT=YES';
  const body = [
    '#EXTM3U',
    `${soundTrack},AUTOSELECT=YES,URI="/audio.m3u8"`,
    '#EXT-X-STREAM-INF:BANDWIDTH=200000,CODECS="avc1.42c00b,mp4a.40.2",AUDIO="sound"',
    film,
  ].join('\n');

  await page.route('**/master.m3u8', (route) =>
    route.fulfill({
      contentType,
      body,
    }));

  await page.route('**/audio.m3u8', (route) =>
    route.fulfill({
      contentType,
      body: playlist.replaceAll('\n/', '\n/tone-'),
    }));

  await page.route('**/tone-*.ts', async (route) => {
    const index = Number.parseInt(new URL(route.request().url()).pathname.slice(6));

    await stream.holdAudio?.(index);

    await route.fulfill({
      contentType: 'video/mp2t',
      body: segment(index, seconds, 'audio'),
    });
  });
}

// line/audio-late
test('video advances with sound after late audio arrives', async ({ page }) => {
  await observeBuffers(page);

  await start(page, {
    separate: true,
    holdAudio: async (index) => {
      if (index === 1) {
        await page.waitForFunction(() => window.buffers.some((buffer) =>
          buffer.buffered.length && buffer.buffered.end(0) > 4));

        await page.waitForFunction(() => window.player.time() > 1.8);
      }
    },
  });

  const peak = await sound(page);

  await advances(page, 2.5);
  expect((await pixel(page))[1]).toBeGreaterThan(90);
  expect(await peak()).toBeGreaterThan(0.05);
});

// seek/silent-scrub
test('dragging silences the selected audio track and release restores it', async ({ page }) => {
  await start(page, { separate: true }, true);

  const peak = await sound(page);
  const selection = () => page.evaluate(() => window.player.audioTrack()?.index);

  await expect.poll(peak).toBeGreaterThan(0.05);
  expect(await selection()).toBe(0);
  await drag(page, 0.5);
  await expect.poll(peak, { timeout: 1000 }).toBeLessThan(0.001);
  expect(await selection()).toBe(0);
  await page.mouse.up();
  await expect.poll(peak).toBeGreaterThan(0.05);
  expect(await selection()).toBe(0);
});

async function deferHiddenPlay(page: Page) {
  await page.evaluate(() => {
    const play = HTMLMediaElement.prototype.play;

    Object.defineProperty(document, 'visibilityState', {
      value: 'hidden',
      configurable: true,
    });

    Object.defineProperty(document, 'hidden', {
      value: true,
      configurable: true,
    });

    HTMLMediaElement.prototype.play = async function () {
      if (document.hidden) {
        await new Promise<void>((resolve) => {
          document.addEventListener('visibilitychange', () => resolve(), { once: true });
        });
      }

      return play.call(this);
    };
  });
}

// start/hidden
test('a deferred hidden start plays when shown without a permanent refusal', async ({ page }) => {
  await serve(page);
  await open(page);
  await deferHiddenPlay(page);
  await configure(page, {});

  await page.waitForFunction(() => (window.player.videoElement?.readyState ?? 0) >= 2);
  expect(await page.evaluate(() => window.player.time())).toBe(0);

  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'visible' });
    Object.defineProperty(document, 'hidden', { value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });

  await advances(page, 0);
  expect(await page.evaluate(() => window.failures)).toEqual([]);
});
