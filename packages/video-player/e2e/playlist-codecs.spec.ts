// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * playlist-codecs.spec.ts
 *
 * One playlist with several codecs and ranges in a real hls.js. Only the answers
 * of the device are faked: which codec has a chip, and whether the screen shows HDR.
 */

import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import {
  jumpPastLoaded,
  limitLine,
  openLine,
  servePlaylists,
  SLOW_BITS_PER_SECOND,
} from './hls-line';

declare global {
  interface Window {
    turnScreenToHdr: () => void;
  }
}

const PLAYLIST = '/e2e/media/ep1/codecs.m3u8';
const MEDIA_PLAYLISTS = '**/ep1/v*/{h264,av1}-*.m3u8';
const PHONE = 'Mozilla/5.0 (Linux; Android 14) Chrome/146 Mobile';

const H264_SMALL = 'avc1.64000c,mp4a.40.2';
const H264 = 'avc1.64001e,mp4a.40.2';
const AV1 = 'av01.0.01M.08,mp4a.40.2';
const AV1_HDR = 'av01.0.01M.10.0.110.09.16.09.0,mp4a.40.2';

/** The folders of ep1 hold the segments: v0 is 180 lines high and v1 is 360. */
const SMALL = 'BANDWIDTH=400000,FRAME-RATE=15,RESOLUTION=320x180';
const LARGE = 'BANDWIDTH=700000,FRAME-RATE=15,RESOLUTION=640x360';

/** Answers as measured in Chrome on a phone: everything is smooth, with or without a chip. */
async function answerForDevice(page: Page, hasAv1Chip: boolean): Promise<void> {
  await page.addInitScript((hasChip) => {
    navigator.mediaCapabilities.decodingInfo = async ({ video }) => ({
      supported: true,
      smooth: true,
      powerEfficient: hasChip || !video?.contentType.includes('av01'),
      keySystemAccess: null,
    });
  }, hasAv1Chip);
}

async function useScreenThatTurnsHdr(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const askBrowser = window.matchMedia.bind(window);
    const questions: MediaQueryList[] = [];
    let isHdr = false;

    window.matchMedia = (query) => {
      const question = askBrowser(query);

      if (query.includes('dynamic-range')) {
        Object.defineProperty(question, 'matches', { get: () => isHdr });
        questions.push(question);
      }

      return question;
    };

    window.turnScreenToHdr = () => {
      isHdr = true;
      questions.forEach((question) => question.dispatchEvent(new Event('change')));
    };
  });
}

/** Plays the playlist, and gives the names of the media playlists in the order of fetching. */
async function play(page: Page, main: ReadonlyArray<string>): Promise<string[]> {
  const fetched: string[] = [];

  page.on('request', (request) => {
    const [name] = /v\d\/\w+-\w+(?=\.m3u8)/.exec(request.url()) ?? [];

    if (name) {
      fetched.push(name);
    }
  });

  await servePlaylists(page, PLAYLIST, main, MEDIA_PLAYLISTS);
  await page.goto('/e2e/fixture.html');
  await page.waitForFunction(() => window.__playerReady);

  await page.evaluate((url) => {
    window.player.setup({
      muted: true,
      autoPlay: true,
      playlist: [{
        id: 'film',
        title: 'Film',
        url,
      }],
    });
  }, PLAYLIST);

  return fetched;
}

function pictureHeight(page: Page): Promise<number> {
  return page.evaluate(() => window.player.videoElement.videoHeight);
}

test.describe('on a phone', () => {
  const EVERY_CODEC = [
    '#EXTM3U',
    `#EXT-X-STREAM-INF:${LARGE},CODECS="${AV1}"`,
    'v1/av1-sdr.m3u8',
    `#EXT-X-STREAM-INF:${LARGE},CODECS="${H264}"`,
    'v1/h264-sdr.m3u8',
  ] as const satisfies string[];

  test.use({ userAgent: PHONE });

  test('a playlist with AV1 starts in H.264 when AV1 has no chip', async ({ page }) => {
    await answerForDevice(page, false);
    const fetched = await play(page, EVERY_CODEC);

    await expect.poll(() => pictureHeight(page)).toBe(360);
    expect([...new Set(fetched)]).toEqual(['v1/h264-sdr']);
  });

  test('a playlist with AV1 starts in AV1 when it has a chip', async ({ page }) => {
    await answerForDevice(page, true);
    const fetched = await play(page, EVERY_CODEC);

    await expect.poll(() => fetched[0]).toBe('v1/av1-sdr');
  });
});

test('after the move to HDR a slow line steps down in the same codec', async ({ page }) => {
  test.setTimeout(120_000);

  await answerForDevice(page, true);
  await useScreenThatTurnsHdr(page);
  const line = await openLine(page);

  const fetched = await play(page, [
    '#EXTM3U',
    `#EXT-X-STREAM-INF:${SMALL},VIDEO-RANGE=SDR,CODECS="${H264_SMALL}"`,
    'v0/h264-sdr.m3u8',
    `#EXT-X-STREAM-INF:${LARGE},VIDEO-RANGE=SDR,CODECS="${H264}"`,
    'v1/h264-sdr.m3u8',
    `#EXT-X-STREAM-INF:${SMALL},VIDEO-RANGE=PQ,CODECS="${H264_SMALL}"`,
    'v0/h264-hdr.m3u8',
    `#EXT-X-STREAM-INF:${LARGE},VIDEO-RANGE=PQ,CODECS="${H264}"`,
    'v1/h264-hdr.m3u8',
    `#EXT-X-STREAM-INF:${LARGE},VIDEO-RANGE=PQ,CODECS="${AV1_HDR}"`,
    'v1/av1-hdr.m3u8',
  ]);

  await expect.poll(() => pictureHeight(page)).toBe(360);
  await page.evaluate(() => window.turnScreenToHdr());
  await expect.poll(() => fetched.at(-1)).toBe('v1/h264-hdr');

  await limitLine(line, SLOW_BITS_PER_SECOND);

  await expect.poll(async () => {
    await jumpPastLoaded(page);

    return pictureHeight(page);
  }, {
    timeout: 45_000,
    intervals: [2_000],
  }).toBe(180);

  expect(fetched.at(-1)).toBe('v0/h264-hdr');
  expect(fetched.filter((name) => name.includes('av1'))).toEqual([]);
  expect(await page.evaluate(() => window.player.quality())).toBe('auto');
});
