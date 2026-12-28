// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** A long playlist on a line that a test can make slow or fast. */

import type { CDPSession, Page } from '@playwright/test';
import type { NMVideoPlayer } from '../src/index';

declare global {
  interface Window {
    player: NMVideoPlayer;
    __playerReady: boolean;
  }
}

export const SLOW_BITS_PER_SECOND = 550_000;
export const FAST_BITS_PER_SECOND = 20_000_000;

const PLAYLIST_TYPE = 'application/vnd.apple.mpegurl';
const SEGMENT_SECONDS = 4;
const SEGMENTS = 2_000;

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

/** A line that a test can limit. A segment from the cache says nothing about it. */
export async function openLine(page: Page): Promise<CDPSession> {
  const line = await page.context().newCDPSession(page);

  await line.send('Network.enable');
  await line.send('Network.setCacheDisabled', { cacheDisabled: true });

  return line;
}

export async function limitLine(line: CDPSession, bitsPerSecond: number): Promise<void> {
  await line.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 20,
    downloadThroughput: bitsPerSecond / 8,
    uploadThroughput: bitsPerSecond / 8,
  });
}

/** Serves `main` at `path`, and the long playlist at every url of `media`. */
export async function servePlaylists(
  page: Page,
  path: string,
  main: ReadonlyArray<string>,
  media: string,
): Promise<void> {
  await page.route(media, (route) =>
    route.fulfill({
      contentType: PLAYLIST_TYPE,
      body: LONG_MEDIA_PLAYLIST,
    }));

  await page.route(`**${path}`, (route) =>
    route.fulfill({
      contentType: PLAYLIST_TYPE,
      body: main.join('\n'),
    }));
}

/**
 * These small segments fill ten minutes of buffer at once, and only a new fetch is measured.
 * It waits for the place it jumped to: leaving earlier stops the fetch that is measured.
 */
export async function jumpPastLoaded(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const { player } = window;
    const { buffered, currentTime } = player.videoElement;
    const loadedTo = buffered.length > 0
      ? buffered.end(buffered.length - 1)
      : 0;

    if (loadedTo > currentTime) {
      await player.time(loadedTo + 20);
    }
  });
}
