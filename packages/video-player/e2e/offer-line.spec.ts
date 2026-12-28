// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * offer-line.spec.ts
 *
 * A playlist of an offer in a real hls.js: the picture steps down on a slow
 * line and up again on a fast one, without a new load, and a version that the
 * offer leaves out is never fetched.
 */

import type { CDPSession, Page } from '@playwright/test';
import type { NMVideoPlayer } from '../src/index';
import { expect, test } from '@playwright/test';

const PLAYLIST = '/e2e/media/ep1/offer.m3u8';
const SEGMENT_SECONDS = 4;
const SEGMENTS = 2_000;
const SLOW_BITS_PER_SECOND = 550_000;
const FAST_BITS_PER_SECOND = 20_000_000;

declare global {
  interface Window {
    player: NMVideoPlayer;
    __playerReady: boolean;
    told: string[];
  }
}

/** The closed version has the best picture, so hls.js would take it when it could. */
const MASTER = [
  '#EXTM3U',
  '#EXT-X-STREAM-INF:BANDWIDTH=400000,RESOLUTION=320x180,CODECS="avc1.64000c,mp4a.40.2"',
  'v0/offer.m3u8',
  '#EXT-X-STREAM-INF:BANDWIDTH=700000,RESOLUTION=640x360,CODECS="avc1.64001e,mp4a.40.2"',
  'v1/offer.m3u8',
  '#EXT-X-STREAM-INF:BANDWIDTH=900000,RESOLUTION=960x540,CODECS="avc1.64001f,mp4a.40.2"',
  'closed/offer.m3u8',
].join('\n');

/** One segment again and again, so the line can change more than once before the end. */
const LONG_MEDIA_PLAYLIST = [
  '#EXTM3U',
  '#EXT-X-VERSION:3',
  `#EXT-X-TARGETDURATION:${SEGMENT_SECONDS}`,
  '#EXT-X-PLAYLIST-TYPE:VOD',
  ...Array.from({ length: SEGMENTS }, () => [
    '#EXT-X-DISCONTINUITY',
    `#EXTINF:${SEGMENT_SECONDS},`,
    'seg_000.ts',
  ]).flat(),
  '#EXT-X-ENDLIST',
].join('\n');

async function limitLine(line: CDPSession, bitsPerSecond: number): Promise<void> {
  await line.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 20,
    downloadThroughput: bitsPerSecond / 8,
    uploadThroughput: bitsPerSecond / 8,
  });
}

async function openOffer(page: Page): Promise<void> {
  await page.goto('/e2e/fixture.html');
  await page.waitForFunction(() => window.__playerReady);

  await page.evaluate(async (url) => {
    const { player } = window;

    window.told = [];

    player.on('source:chosen', ({ id }) =>
      window.told.push(`chosen ${id}`));

    player.on('source:switched', ({ from, to }) =>
      window.told.push(`switched ${from} ${to}`));

    player.setup({
      muted: true,
      autoPlay: true,
      playlist: [{
        id: 'film',
        title: 'Film',
        offer: {
          id: 'offer-1',
          targets: [],
          versions: [180, 360].map((height, index) => ({
            id: `h264-${height}`,
            url,
            variantUri: `v${index}/offer.m3u8`,
            container: 'hls_ts',
            bitrate: index === 0
              ? 400_000
              : 700_000,
            video: {
              codec: 'H264',
              width: height * 16 / 9,
              height,
              frameRate: 15,
              bitDepth: 8,
              range: 'sdr',
            },
            sound: [{
              codec: 'Aac',
              channels: 1,
            }],
          })),
        },
      }],
    });
  }, PLAYLIST);
}

/** Jumps past what is loaded: these small segments fill ten minutes of buffer at once. */
async function playTo(page: Page, change: string): Promise<void> {
  await expect.poll(() => page.evaluate(async (wanted) => {
    const { player, told } = window;
    const { buffered } = player.videoElement;

    if (told.at(-1) !== wanted && buffered.length > 0) {
      await player.time(buffered.end(buffered.length - 1) + 20);
    }

    return told.at(-1);
  }, change), {
    timeout: 45_000,
    intervals: [2_000],
  }).toBe(change);
}

test('a playlist of an offer steps down and up with the line', async ({ page, context }) => {
  test.setTimeout(120_000);

  const fetched: string[] = [];
  const line = await context.newCDPSession(page);

  // A segment from the cache says nothing about the line.
  await line.send('Network.enable');
  await line.send('Network.setCacheDisabled', { cacheDisabled: true });

  page.on('request', (request) =>
    fetched.push(new URL(request.url()).pathname));

  await page.route(`**${PLAYLIST}`, (route) =>
    route.fulfill({
      contentType: 'application/vnd.apple.mpegurl',
      body: MASTER,
    }));

  await page.route('**/ep1/*/offer.m3u8', (route) =>
    route.fulfill({
      contentType: 'application/vnd.apple.mpegurl',
      body: LONG_MEDIA_PLAYLIST,
    }));

  await openOffer(page);
  await expect.poll(() => page.evaluate(() => window.told.length)).toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(() => window.player.videoElement.videoHeight)).toBe(360);

  await limitLine(line, SLOW_BITS_PER_SECOND);
  await playTo(page, 'switched h264-360 h264-180');

  await limitLine(line, FAST_BITS_PER_SECOND);
  await playTo(page, 'switched h264-180 h264-360');

  expect(fetched.filter((path) => path === PLAYLIST)).toHaveLength(1);
  expect(fetched.filter((path) => path.includes('/closed/'))).toEqual([]);
});
