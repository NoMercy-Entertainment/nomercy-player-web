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
import { expect, test } from '@playwright/test';
import {
  FAST_BITS_PER_SECOND,
  jumpPastLoaded,
  limitLine,
  openLine,
  openPlayer,
  playToHeight,
  servePlaylists,
  SLOW_BITS_PER_SECOND,
} from './hls-line';

const PLAYLIST = '/e2e/media/ep1/offer.m3u8';

declare global {
  interface Window {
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
] as const satisfies string[];

async function openOffer(page: Page, line: CDPSession): Promise<void> {
  await openPlayer(page, line);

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

/** Compares all that was told, so a failure shows each change and not only the last. */
async function playTo(page: Page, change: string): Promise<void> {
  const told = (): Promise<string[]> =>
    page.evaluate(() => window.told);

  await page.evaluate(() => {
    window.told = [];
  });

  await expect.poll(async () => {
    if (!(await told()).includes(change)) {
      await jumpPastLoaded(page);
    }

    return told();
  }, {
    timeout: 45_000,
    intervals: [2_000],
  }).toContain(change);
}

test('a playlist of an offer steps down and up with the line', async ({ page }) => {
  test.setTimeout(120_000);

  const fetched: string[] = [];
  const line = await openLine(page);

  page.on('request', (request) =>
    fetched.push(new URL(request.url()).pathname));

  await servePlaylists(page, PLAYLIST, MASTER, '**/ep1/*/offer.m3u8');

  await openOffer(page, line);
  await playToHeight(page, 360);
  expect(await page.evaluate(() => window.told[0])).toMatch(/^chosen /);

  await limitLine(line, SLOW_BITS_PER_SECOND);
  await playTo(page, 'switched h264-360 h264-180');

  await limitLine(line, FAST_BITS_PER_SECOND);
  await playTo(page, 'switched h264-180 h264-360');

  expect(fetched.filter((path) => path === PLAYLIST)).toHaveLength(1);
  expect(fetched.filter((path) => path.includes('/closed/'))).toEqual([]);
});
