import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

const playlist = '/e2e/media/ep1/v0/index.m3u8';
const stream = '/e2e/media/stream.m3u8';
const file = '/e2e/media/sample.mp4';
const manifestType = 'application/vnd.apple.mpegurl';

async function open(page: Page, url: string, startAt?: number) {
  await page.evaluate(({ url, startAt }) => {
    window.player.queue([{
      id: 'movie',
      url,
    }]);

    window.player.item('movie', {
      autoplay: startAt === undefined,
      ...(startAt === undefined
        ? {}
        : { startAt }),
    });
  }, {
    url,
    startAt,
  });
}

async function picture(page: Page) {
  await page.waitForFunction(() => {
    const video = window.player.videoElement;

    return video && video.readyState >= 2 && !video.seeking && video.videoWidth > 0;
  });

  return page.evaluate(() => ({
    time: window.player.time(),
    paused: window.player.videoElement?.paused,
  }));
}

async function playFrom(page: Page, url: string) {
  await open(page, url);
  await page.waitForFunction(() => window.player.time() > 0.1);

  return picture(page);
}

async function hint(page: Page, seconds?: number, live = false) {
  await page.route('**/v0/index.m3u8*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();

    if (live) {
      body = body.replace('#EXT-X-ENDLIST', '');
    }

    if (seconds !== undefined) {
      body = body.replace('#EXTM3U', `#EXTM3U\n#EXT-X-START:TIME-OFFSET=${seconds}.0`);
    }

    await route.fulfill({
      response,
      body,
    });
  });
}

test.beforeEach(async ({ page }) => {
  await page.goto('/e2e/fixture.html?defer');

  await page.evaluate(async () => {
    window.player.setup({
      muted: true,
      baseUrl: location.origin,
      preloadLeadSeconds: 0,
    });

    await window.player.ready();
  });
});

// start/launch-offset
test('A shared file link opens at its media fragment', async ({ page }) => {
  const first = await playFrom(page, `${file}#t=1`);

  expect(first.time).toBeGreaterThanOrEqual(1);
  expect(first.time).toBeLessThan(2);
});

async function holdMovie(page: Page) {
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });

  await page.route('**/sample.mp4', async (route) => {
    await pending;
    await route.continue();
  });

  return {
    request: page.waitForRequest('**/sample.mp4'),
    release,
  };
}

// start/first-ready
test('Play during opening completes when the first media arrives', async ({ page }) => {
  const { request, release } = await holdMovie(page);

  await open(page, file, 0);
  await request;

  await page.evaluate(() => {
    const root = document.documentElement;

    root.dataset['start'] = 'pending';
    void window.player.play().then(() => { root.dataset['start'] = 'complete'; });
  });

  try {
    expect(await page.evaluate(() => window.player.videoElement?.readyState)).toBe(0);
    expect(await page.locator('html').getAttribute('data-start')).toBe('pending');
  } finally {
    release();
  }

  await expect(page.locator('html')).toHaveAttribute('data-start', 'complete');
  await page.waitForFunction(() => window.player.time() > 0);
  expect((await picture(page)).paused).toBe(false);
});

// start/negative
test('A negative initial position opens at zero', async ({ page }) => {
  await open(page, playlist, -5);
  const first = await picture(page);

  expect(first.time).toBe(0);
});

// start/deferred-position
test('A file opens paused at the requested position after metadata arrives', async ({ page }) => {
  await open(page, file, 1);
  const first = await picture(page);

  expect(first.paused).toBe(true);
  expect(first.time).toBeCloseTo(1, 1);
});

// start/playlist-offset
test('The playlist sets the opening position unless the app sets one', async ({ page }) => {
  await hint(page, 8);
  const first = await playFrom(page, playlist);

  await open(page, `${playlist}?second=1`, 12);
  await page.waitForFunction(() => window.player.videoElement?.paused);
  const second = await picture(page);

  // The first video sample in this segment is 0.133333 s after the segment boundary.
  expect(second.time).toBeCloseTo(12.133333, 1);
  expect(first.time).toBeGreaterThanOrEqual(7.9);
  expect(first.time).toBeLessThan(9);
});

// start/live-edge
test('Autoplay joins the live window near the six second target latency', async ({ page }) => {
  await hint(page, undefined, true);
  const first = await playFrom(page, playlist);

  expect(first.time).toBeGreaterThanOrEqual(16);
  expect(first.time).toBeLessThan(21);
});

// start/negative-offset
test('A negative playlist offset counts back from the live edge', async ({ page }) => {
  await hint(page, -16, true);
  const first = await playFrom(page, playlist);

  expect(first.time).toBeCloseTo(8, 0);
});

// start/query-variables
test('The playlist uses the request variable to find the media segment', async ({ page }) => {
  await page.route('**/variables.m3u8*', (route) =>
    route.fulfill({
      contentType: manifestType,
      body: [
        '#EXTM3U',
        '#EXT-X-DEFINE:QUERYPARAM="part"',
        '#EXT-X-TARGETDURATION:3',
        '#EXTINF:3,',
        '{$part}.ts',
        '#EXT-X-ENDLIST',
      ].join('\n'),
    }));

  const segment = page.waitForResponse('**/media/seg_000.ts');

  await open(page, '/e2e/media/variables.m3u8?part=seg_000');
  expect((await segment).ok()).toBe(true);
  expect((await picture(page)).paused).toBe(false);
});

// start/redirect-base
test('Child playlists load beside the redirected master', async ({ page }) => {
  await page.route('**/old/master.m3u8', (route) =>
    route.fulfill({
      status: 302,
      headers: { location: '/e2e/media/ep1/master.m3u8' },
    }));

  const child = page.waitForResponse('**/ep1/*/index.m3u8');

  await open(page, '/old/master.m3u8');
  expect((await child).ok()).toBe(true);
  expect((await picture(page)).paused).toBe(false);
});

async function failedOpen(page: Page, url: string) {
  return page.evaluate((url) => new Promise<string>((resolve) => {
    const { player } = window;

    player.once('fatal', ({ error }) =>
      resolve(`${error.code} ${error.reason}`));

    player.once('itemFailed', ({ error }) =>
      resolve(`${error.code} ${error.reason}`));

    player.once('playing', () =>
      resolve('playing'));

    player.queue([{
      id: 'movie',
      url,
    }]);

    player.item('movie');
  }), url);
}

// start/empty-recording
test('A finished playlist with no segments reports an empty recording', async ({ page }) => {
  await page.route('**/stream.m3u8', (route) =>
    route.fulfill({
      contentType: manifestType,
      body: '#EXTM3U\n#EXT-X-TARGETDURATION:4\n#EXT-X-ENDLIST\n',
    }));

  expect(await failedOpen(page, stream)).toBe('core:media/empty-playlist source_corrupt');
});

// start/bad-type
test('Unsupported media reports a format error before the first picture', async ({ page }) => {
  await page.route('**/movie.xyz', (route) =>
    route.fulfill({
      contentType: 'video/x-example',
      body: 'example video',
    }));

  expect(await failedOpen(page, '/movie.xyz')).toBe('core:media/load-failed container_unsupported');
});

async function finish(page: Page) {
  await playFrom(page, stream);
  await page.waitForFunction(() => window.player.videoElement?.ended);
}

// queue/end-paused
test('The final pause holds the last frame until replay', async ({ page }) => {
  await finish(page);

  expect(await page.evaluate(() => window.player.playState())).toBe('paused');
  const duration = await page.evaluate(() => window.player.videoElement?.duration);

  expect(duration).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.player.time())).toBe(duration);
});

// start/replay, queue/replay
test('Play after the final frame restarts the same movie at zero', async ({ page }) => {
  await finish(page);
  await page.evaluate(() => window.player.play());
  await page.waitForFunction(() => !window.player.videoElement?.paused && window.player.time() > 0);
  const replay = await picture(page);

  expect(await page.evaluate(() => window.player.item()?.id)).toBe('movie');
  expect(replay.time).toBeLessThan(1);
});

// queue/pause-boundary
test('An app can open the next movie paused across a slow boundary', async ({ page }) => {
  const { request, release } = await holdMovie(page);

  await page.evaluate(({ stream, file }) => {
    const { player } = window;

    player.queue([{
      id: 'one',
      url: stream,
    }, {
      id: 'two',
      url: file,
    }]);

    player.on('beforeNext', (event) => {
      event.preventDefault();
      player.item('two', { autoplay: false });
    });

    player.item('one');
  }, {
    stream,
    file,
  });

  try {
    await request;
    expect(await page.evaluate(() => window.player.videoElement?.paused)).toBe(true);
  } finally {
    release();
  }

  const second = await picture(page);

  expect(await page.evaluate(() => window.player.item()?.id)).toBe('two');
  expect(second.paused).toBe(true);
  expect(second.time).toBe(0);
});

// queue/source-switch
test('Switching from stream to file and back plays each selected source', async ({ page }) => {
  await page.evaluate((urls) => {
    window.player.queue(urls.map((url) => ({
      id: url,
      url,
    })));
  }, [stream, file]);

  for (const url of [stream, file, stream]) {
    await page.evaluate(async (url) => {
      const { player } = window;

      await player.load({
        id: url,
        url,
      });

      await player.play();
    }, url);

    await page.waitForFunction(() => window.player.time() > 0);
    const current = await page.evaluate(() => ({
      id: window.player.item()?.id,
      source: window.player.videoElement?.currentSrc,
      playing: !window.player.videoElement?.paused,
    }));

    expect(current.id).toBe(url);
    expect(current.playing).toBe(true);
    expect(current.source?.endsWith(file)).toBe(url === file);
  }
});
