// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import './hls-line';

const root = '/e2e/media/ep1/v0/';
const master = `${root}shore.m3u8`;
const playlist = 'application/vnd.apple.mpegurl';
const segments = 32;

function mediaList(captions: boolean) {
  const lines = ['#EXTM3U', '#EXT-X-VERSION:3', '#EXT-X-TARGETDURATION:4'];

  for (let i = 0; i < segments; i++) {
    if (i > 0) {
      lines.push('#EXT-X-DISCONTINUITY');
    }

    const file = captions
      ? `words-${i}.vtt`
      : 'seg_000.ts';

    lines.push('#EXTINF:4,', file);
  }

  return [...lines, '#EXT-X-ENDLIST'].join('\n');
}

async function serveManifests(page: Page) {
  const main = [
    '#EXTM3U',
    '#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="cc",NAME="Dutch",LANGUAGE="nl",URI="words.m3u8"',
    '#EXT-X-STREAM-INF:BANDWIDTH=400000,RESOLUTION=320x180,SUBTITLES="cc"',
    'picture.m3u8',
  ];

  await page.route(`**${master}`, (route) =>
    route.fulfill({
      contentType: playlist,
      body: main.join('\n'),
    }));

  await page.route('**/picture.m3u8', (route) =>
    route.fulfill({
      contentType: playlist,
      body: mediaList(false),
    }));

  await page.route('**/words.m3u8', (route) =>
    route.fulfill({
      contentType: playlist,
      body: mediaList(true),
    }));
}

async function start(page: Page) {
  await serveManifests(page);
  await page.goto('/e2e/fixture.html?defer');
  await page.waitForFunction(() => Boolean(window.player));

  await page.evaluate((url) => {
    const { player } = window;

    player.setup({
      baseUrl: window.location.origin,
      muted: true,
      autoPlay: true,
      playlist: [{
        id: 'shore',
        url,
      }],
    });
  }, master);

  await page.waitForFunction(() => {
    const { player } = window;

    return player.time() > 0 && player.subtitles().length > 0;
  });

  await page.evaluate(async () => {
    await window.player.pause();
    await window.player.subtitle(0);
  });
}

function trackCues(page: Page) {
  return page.evaluate(() => {
    const tracks = Array.from(window.player.videoElement?.textTracks ?? []);
    const track = tracks.find((row) => row.language === 'nl');

    return Array.from(track?.cues ?? [], (cue) => ({
      text: cue instanceof VTTCue
        ? cue.text
        : '',
      start: cue.startTime,
      end: cue.endTime,
    }));
  });
}

// The repeated four-second segment starts at DTS 1.400. Map one second into
// each scene from either side of the 33-bit transport clock rollover.
function segment(index: number, rollover: boolean) {
  const first = index === 0;
  const local = first
    ? '00:00:00.000'
    : '00:00:10.000';
  const ticks = rollover
    ? 2 ** 33 - 90_000
    : 90_000;
  const timing = first
    ? '00:01.400 --> 00:02.400'
    : '00:11.400 --> 00:12.400';
  const shifted = '00:03.400 --> 00:04.400';
  const interval = rollover
    ? shifted
    : timing;

  return [
    'WEBVTT',
    `X-TIMESTAMP-MAP=LOCAL:${local},MPEGTS:${ticks}`,
    '',
    interval,
    `Line ${index}`,
    '',
  ].join('\n');
}

async function serveWords(page: Page, rollover = false) {
  const requested: number[] = [];

  await page.route('**/words-*.vtt', (route) => {
    const index = Number(route.request().url()
      .match(/words-(\d+)/u)?.[1]);

    requested.push(index);

    return route.fulfill({
      contentType: 'text/vtt',
      body: segment(index, rollover && index === 0),
    });
  });

  return requested;
}

function expectedCue(index: number) {
  const start = index * 4 + 1;

  return {
    text: `Line ${index}`,
    start: expect.closeTo(start, 1),
    end: expect.closeTo(start + 1, 1),
  };
}

// subtitles/large-clock
test('places a caption near the transport clock rollover in the first scene', async ({ page }) => {
  await serveWords(page, true);
  await start(page);

  await expect.poll(async () => (await trackCues(page))[0]).toEqual(expectedCue(0));
});

// subtitles/timestamp-map
test('maps caption times across a discontinuity and a changed local clock', async ({ page }) => {
  await serveWords(page);
  await start(page);

  await expect.poll(async () => (await trackCues(page)).slice(0, 2)).toEqual([
    expectedCue(0),
    expectedCue(1),
  ]);
});

// subtitles/unload
test('stops asking for caption segments after turning captions off', async ({ page }) => {
  const requested = await serveWords(page);

  // The sixth segment never answers, so loading ahead cannot reach the end of the film first.
  await page.route('**/words-5.vtt', () => {});
  await start(page);
  await expect.poll(async () => (await trackCues(page)).length).toBeGreaterThan(0);
  await page.evaluate(() => window.player.subtitle(null));
  const before = [...requested];

  expect(before).not.toContain(25);

  await page.evaluate(async () => {
    await window.player.time(100);
    await window.player.play();
  });

  await page.waitForFunction(() => window.player.time() > 101);
  expect(requested).toEqual(before);
  await page.evaluate(() => window.player.subtitle(0));
  await expect.poll(() => requested).toContain(25);
});

// subtitles/cancel-download
test('cancels the outstanding caption segment when captions turn off', async ({ page }) => {
  const path = '**/words-0.vtt';
  const pending = page.waitForRequest(path);

  await page.route(path, () => {});
  await start(page);
  const request = await pending;
  const canceled = page.waitForEvent('requestfailed', {
    predicate: (failed) => failed === request,
    timeout: 5000,
  });

  await page.evaluate(() => window.player.subtitle(null));
  expect((await canceled).failure()?.errorText).toContain('ABORTED');
});
