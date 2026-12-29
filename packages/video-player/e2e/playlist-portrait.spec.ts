// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * In portrait the episode menu is a card above the button bar, like the other
 * menus, not a sheet over the whole player. Only a real browser lays this out.
 */

import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

const VIEWPORT = {
  width: 375,
  height: 812,
} as const;
const EDGE = 16;
const BAR_CLEARANCE = 52;
const CARD_SHARE = 0.6;
const SEASONS_SHARE = 0.4;
const EPISODES_PER_SEASON = 4;
const VIEWER_SCROLL = 40;

test.use({ viewport: VIEWPORT });

interface Box {
  top: number;
  bottom: number;
  left: number;
  right: number;
  height: number;
}

interface PaneMeasure {
  box: Box;
  overflows: boolean;
}

interface MenuMeasure {
  player: Box;
  card: Box;
  radius: string;
  seasons: PaneMeasure;
  episodes: PaneMeasure;
}

interface Setup {
  playingSeason?: number;
  orientation?: 'portrait' | 'landscape';
}

async function openEpisodeMenu(page: Page, seasonCount: number, setup: Setup = {}): Promise<void> {
  const { playingSeason = 1, orientation = 'portrait' } = setup;

  await page.goto('/e2e/fixture-full.html');
  await page.waitForFunction(() => Reflect.get(window, '__playerReady') === true);

  await page.addStyleTag({
    content: 'body{margin:0}#player{width:100vw;height:100vh}',
  });

  await page.evaluate(async ({ count, episodes }) => {
    const player = Reflect.get(window, 'player');

    const playlist = Array.from({ length: count }, (_season, seasonIndex) => {
      return Array.from({ length: episodes }, (_episode, episodeIndex) => {
        return {
          id: `s${seasonIndex + 1}e${episodeIndex + 1}`,
          file: '/e2e/media/sample.mp4',
          title: `Episode ${episodeIndex + 1}`,
          season: seasonIndex + 1,
          episode: episodeIndex + 1,
          playlist_type: 'tv',
        };
      });
    }).flat();

    player.setup({
      playlist,
      muted: true,
      autoPlay: false,
    });
  }, {
    count: seasonCount,
    episodes: EPISODES_PER_SEASON,
  });

  await page.evaluate((index) => {
    const player = Reflect.get(window, 'player');

    player.item(index);

    // The menu under test is one with its list in place.
    return player.ready();
  }, (playingSeason - 1) * EPISODES_PER_SEASON);

  await expect(page.locator('#player')).toHaveAttribute('data-orientation', orientation);
  await page.locator('[id="settings"]').dispatchEvent('click');
  await page.locator('[id="menu-button-playlist"]').dispatchEvent('click');
  await expect(page.locator('.playlist-menu.is-open')).toBeVisible();
}

async function measure(page: Page): Promise<MenuMeasure> {
  // The menu slides and fades in; measure it once it stands still.
  await page.waitForFunction(() => {
    return document.querySelector('.menu-frame.open')?.getAnimations({ subtree: true }).length === 0;
  });

  return page.evaluate(() => {
    const find = (selector: string): HTMLElement => {
      const element = document.querySelector<HTMLElement>(selector);

      if (!element)
        throw new Error(`missing ${selector}`);

      return element;
    };

    const boxOf = (element: HTMLElement): Box => {
      const {
        top,
        bottom,
        left,
        right,
        height,
      } = element.getBoundingClientRect();

      return {
        top,
        bottom,
        left,
        right,
        height,
      };
    };

    const pane = (selector: string): PaneMeasure => {
      const element = find(selector);

      return {
        box: boxOf(element),
        overflows: element.scrollHeight > element.clientHeight,
      };
    };

    return {
      player: boxOf(find('#player')),
      card: boxOf(find('.menu-frame.open')),
      radius: getComputedStyle(find('.menu-frame.open')).borderTopLeftRadius,
      seasons: pane('.playlist-seasons-scroll-container'),
      episodes: pane('.playlist-scroll-container'),
    };
  });
}

function expectCard({ player, card, radius }: MenuMeasure): void {
  expect.soft(card.left - player.left).toBeCloseTo(EDGE, 0);
  expect.soft(player.right - card.right).toBeCloseTo(EDGE, 0);
  expect.soft(player.bottom - card.bottom).toBeCloseTo(BAR_CLEARANCE, 0);
  expect.soft(card.height).toBeLessThanOrEqual((player.height * CARD_SHARE) + 1);
  expect.soft(radius).toBe('8px');
}

/** How far the playing season sits outside the season list, and where the list stands. */
async function playingSeasonRow(page: Page): Promise<{ outside: number; scrollTop: number }> {
  return page.evaluate(() => {
    const list = document.querySelector<HTMLElement>('.playlist-seasons-scroll-container');
    const row = list?.querySelector<HTMLElement>('.is-active');

    if (!list || !row)
      throw new Error('no playing season row');

    const listBox = list.getBoundingClientRect();
    const rowBox = row.getBoundingClientRect();

    return {
      outside: Math.max(0, listBox.top - rowBox.top, rowBox.bottom - listBox.bottom),
      scrollTop: list.scrollTop,
    };
  });
}

async function expectOpensAtPlayingSeason(page: Page): Promise<void> {
  await measure(page);
  const opened = await playingSeasonRow(page);

  expect(opened.outside).toBeLessThanOrEqual(1);

  // A viewer who scrolls away stays there, also when the pane repaints.
  await page.evaluate((viewerScroll) => {
    const list = document.querySelector<HTMLElement>('.playlist-seasons-scroll-container');

    if (list) {
      list.scrollTop = viewerScroll;
    }

    Reflect.get(window, 'player').emit('language', {});
  }, VIEWER_SCROLL);

  await page.waitForTimeout(300);

  expect((await playingSeasonRow(page)).scrollTop).toBe(VIEWER_SCROLL);
}

test('portrait season list opens at the season that is playing', async ({ page }) => {
  await openEpisodeMenu(page, 20, { playingSeason: 15 });
  await expectOpensAtPlayingSeason(page);
});

test('an episode menu opened before the list arrives fills when it does', async ({ page }) => {
  let release = (): void => {};

  const held = new Promise<void>((resolve) => {
    release = resolve;
  });

  await page.route('**/held-list.json', async (route) => {
    await held;

    await route.fulfill({
      json: Array.from({ length: 20 }, (_season, seasonIndex) => ({
        id: `s${seasonIndex + 1}e1`,
        file: '/e2e/media/sample.mp4',
        title: 'Episode 1',
        season: seasonIndex + 1,
        episode: 1,
        playlist_type: 'tv',
      })),
    });
  });

  await page.goto('/e2e/fixture-full.html');
  await page.waitForFunction(() => Reflect.get(window, '__playerReady') === true);

  await page.addStyleTag({
    content: 'body{margin:0}#player{width:100vw;height:100vh}',
  });

  await page.evaluate(() => {
    const player = Reflect.get(window, 'player');

    player.setup({
      playlist: '/e2e/held-list.json',
      muted: true,
      autoPlay: false,
    });

    player.item('s15e1');
  });

  await page.locator('[id="settings"]').dispatchEvent('click');
  await page.locator('[id="menu-button-playlist"]').dispatchEvent('click');
  await expect(page.locator('.playlist-menu.is-open')).toBeVisible();
  release();

  await expect(page.locator('.playlist-seasons-scroll-container .is-active')).toHaveText('Season 15');
  await measure(page);
  expect((await playingSeasonRow(page)).outside).toBeLessThanOrEqual(1);
});

test.describe('landscape', () => {
  test.use({
    viewport: {
      width: VIEWPORT.height,
      height: VIEWPORT.width,
    },
  });

  test('season list opens at the season that is playing', async ({ page }) => {
    await openEpisodeMenu(page, 20, {
      playingSeason: 15,
      orientation: 'landscape',
    });

    await expectOpensAtPlayingSeason(page);
  });
});

test('portrait episode menu with one season is a card above the bar', async ({ page }) => {
  await openEpisodeMenu(page, 1);
  const menu = await measure(page);

  expectCard(menu);
  expect(menu.seasons.box.height).toBe(0);
});

test('portrait episode menu with 20 seasons scrolls seasons and episodes apart', async ({ page }) => {
  await openEpisodeMenu(page, 20);
  const menu = await measure(page);
  const { card, seasons, episodes } = menu;

  expectCard(menu);
  expect.soft(seasons.box.bottom - card.top).toBeGreaterThan(0);
  expect.soft(seasons.box.height).toBeLessThanOrEqual(card.height * SEASONS_SHARE);
  expect.soft(seasons.overflows).toBe(true);
  expect.soft(episodes.overflows).toBe(true);
  expect.soft(episodes.box.height).toBeGreaterThan(seasons.box.height);
  expect(episodes.box.bottom).toBeLessThanOrEqual(card.bottom + 1);
});
