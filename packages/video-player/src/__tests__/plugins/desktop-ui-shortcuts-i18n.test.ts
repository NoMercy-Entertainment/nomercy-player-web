// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Regression: desktop-ui shortcuts overlay must NOT render raw i18n keys.
 *
 * Root cause: `this.t(key)` in Plugin.base.ts prepends `plugin.<id>.` to every
 * key automatically. The shortcuts call sites were passing full keys like
 * `'plugin.desktop-ui.shortcuts.title'`, producing the double-prefixed lookup
 * `plugin.desktop-ui.plugin.desktop-ui.shortcuts.title` — missing from the
 * bundle → fell through to printing the raw key string.
 *
 * Fix: all `this.t()` calls in the shortcuts overlay use short relative keys
 * (`'shortcuts.title'`, `'shortcuts.playPause'`, etc.) so the auto-namespace
 * produces the correct fully-qualified key.
 */

import { PlayState } from '@nomercy-entertainment/nomercy-player-core';
import { fakeEngine } from '@nomercy-entertainment/test-support/scenarios/player';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NMVideoPlayer } from '../../index';
import { DesktopUiPlugin, desktopUiPlugin } from '../../plugins/desktop-ui';
import enBundle from '../../plugins/desktop-ui/i18n/en';
import { KeyHandlerPlugin } from '../../plugins/key-handler';
import { MediaSessionPlugin } from '../../plugins/media-session';
import { TouchZonesPlugin } from '../../plugins/touch-zones';
import { TvKeyHandlerPlugin } from '../../plugins/tv-key-handler';

type ResizeCallback = (entries: Array<{ contentRect: { width: number } }>) => void;
const MockResizeObserver = vi.fn(function (this: unknown, _cb: ResizeCallback) {
  return {
    observe: vi.fn(),
    disconnect: vi.fn(),
    unobserve: vi.fn(),
  };
});

const SHORTCUTS_FULLY_QUALIFIED_KEYS: ReadonlyArray<string> = [
  'plugin.desktop-ui.shortcuts.title',
  'plugin.desktop-ui.shortcuts.hint',
  'plugin.desktop-ui.shortcuts.hintToast',
  'plugin.desktop-ui.shortcuts.playPause',
  'plugin.desktop-ui.shortcuts.stop',
  'plugin.desktop-ui.shortcuts.frameAdvance',
  'plugin.desktop-ui.shortcuts.speedUp',
  'plugin.desktop-ui.shortcuts.speedDown',
  'plugin.desktop-ui.shortcuts.normalSpeed',
  'plugin.desktop-ui.shortcuts.volumeUp',
  'plugin.desktop-ui.shortcuts.volumeDown',
  'plugin.desktop-ui.shortcuts.mute',
  'plugin.desktop-ui.shortcuts.seekBoth',
  'plugin.desktop-ui.shortcuts.seekAhead',
  'plugin.desktop-ui.shortcuts.next',
  'plugin.desktop-ui.shortcuts.previous',
  'plugin.desktop-ui.shortcuts.nextChapter',
  'plugin.desktop-ui.shortcuts.previousChapter',
  'plugin.desktop-ui.shortcuts.cycleSubs',
  'plugin.desktop-ui.shortcuts.cycleAudio',
  'plugin.desktop-ui.shortcuts.cycleAspect',
  'plugin.desktop-ui.shortcuts.subSizeUp',
  'plugin.desktop-ui.shortcuts.subSizeDown',
  'plugin.desktop-ui.shortcuts.fullscreen',
  'plugin.desktop-ui.shortcuts.exitFullscreen',
  'plugin.desktop-ui.shortcuts.showTime',
  'plugin.desktop-ui.shortcuts.help',
];

describe('DesktopUiPlugin — shortcuts overlay i18n', () => {
  beforeEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    const div = document.createElement('div');

    div.id = 'test';
    document.body.appendChild(div);
    vi.stubGlobal('ResizeObserver', MockResizeObserver);
  });

  afterEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('every desktop language takes seconds for all four jump labels', () => {
    const bundles = import.meta.glob<Record<string, string>>(
      ['../../plugins/desktop-ui/i18n/*.ts', '!**/token-bundle.ts'],
      { eager: true, import: 'default' },
    );
    const keys = [
      'tooltip.seekBack',
      'tooltip.seekForward',
      'shortcuts.seekBoth',
      'shortcuts.seekAhead',
    ];
    const missing = Object.entries(bundles).flatMap(([path, bundle]) =>
      keys.filter((key) => !bundle[`plugin.desktop-ui.${key}`]?.includes('{seconds}'))
        .map((key) => `${path} ${key}`));

    expect(Object.keys(bundles)).toHaveLength(79);
    expect(missing).toEqual([]);
  });

  const seekButtons = { buttons: { seekBack: true, seekForward: true } };
  const selectors = ['#seek-back', '#seek-forward'];

  it('buttons and plain arrows request the configured five-second jump', async () => {
    const player = new NMVideoPlayer('test').setup({ seekStep: 5 });
    const jumps: number[] = [];

    player.addPlugin(KeyHandlerPlugin, { cooldownMs: 0 });
    await player.time(60);
    await player.addPlugin(desktopUiPlugin, seekButtons).ready();

    player.on('beforeSeek', (event) => {
      jumps.push(event.data.time);
      event.preventDefault();
    });

    for (const selector of selectors) {
      document.querySelector(selector)?.dispatchEvent(new MouseEvent('click'));
    }

    for (const key of ['ArrowLeft', 'ArrowRight']) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    }

    expect(jumps).toEqual([55, 65, 55, 65]);
  });

  it('reads the current step when the viewer opens help', async () => {
    const player = new NMVideoPlayer('test').setup({});

    player.addPlugin(KeyHandlerPlugin);
    await player.addPlugin(desktopUiPlugin).ready();
    player.seekStep(15);

    player.container.dispatchEvent(new KeyboardEvent('keydown', {
      key: '?',
      shiftKey: true,
      bubbles: true,
    }));

    const labels = document.querySelectorAll('.keybinds-dialog-visible .keybinds-label');
    const texts = Array.from(labels, (label) => label.textContent);

    expect(texts).toContain('Seek back 15 s');
    expect(texts).toContain('Seek forward 15 s');

    player.seekStep(20);
    expect(Array.from(labels, (label) => label.textContent)).toContain('Seek forward 20 s');
  });

  function press(key: string): void {
    document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  }

  function doubleTap(column: string): void {
    const zones = document.querySelectorAll<HTMLElement>('.nm-touch-box');
    const zone = Array.from(zones).find((box) => box.style.gridColumnStart === column);

    zone?.click();
    vi.advanceTimersByTime(50);
    zone?.click();
  }

  function lockScreen() {
    const handlers = new Map<MediaSessionAction, MediaSessionActionHandler>();

    vi.stubGlobal('navigator', {
      mediaSession: {
        setActionHandler(action: MediaSessionAction, handler: MediaSessionActionHandler | null) {
          if (handler) {
            handlers.set(action, handler);
          }
        },
      },
    });

    return handlers;
  }

  describe.each([
    { options: { seekStep: 15 }, seconds: 15 },
    { options: {}, seconds: 20 },
  ])('skip controls at $seconds seconds', ({ options, seconds }) => {
    async function start(player: NMVideoPlayer) {
      const jumps: number[] = [];

      await player.ready();
      player.backend();
      player.container.querySelector('video')?.setAttribute('src', 'film.mp4');
      await player.play();
      expect(player.playState()).toBe(PlayState.PLAYING);

      if (options.seekStep === undefined) {
        expect(player.seekStep()).toBe(10);
        player.seekStep(seconds);
      }

      player.on('beforeSeek', (event) => {
        jumps.push(event.data.time);
        event.preventDefault();
      });

      return jumps;
    }

    async function atOneMinute() {
      const player = new NMVideoPlayer('test').setup(options);

      await player.time(60);

      return player;
    }

    it('uses the player step for desktop buttons, arrows and media keys', async () => {
      const player = await atOneMinute();

      player.addPlugin(KeyHandlerPlugin, { cooldownMs: 0 });
      player.addPlugin(desktopUiPlugin, seekButtons);
      const jumps = await start(player);

      for (const selector of selectors) {
        document.querySelector(selector)?.dispatchEvent(new MouseEvent('click'));
      }

      for (const key of ['ArrowLeft', 'ArrowRight', 'MediaRewind', 'MediaFastForward']) {
        press(key);
      }

      const pair = [60 - seconds, 60 + seconds];

      expect(jumps).toEqual([...pair, ...pair, ...pair]);
    });

    it('honors touch and TV overrides while the button keeps the player step', async () => {
      const player = await atOneMinute();
      const tvOptions = { cooldownMs: 0, arrowSeekSeconds: 7 };

      player.addPlugin(TvKeyHandlerPlugin, tvOptions);
      player.addPlugin(TouchZonesPlugin, { seekSeconds: 6 });
      player.addPlugin(desktopUiPlugin, seekButtons);
      const jumps = await start(player);

      press('ArrowRight');
      vi.useFakeTimers();

      try {
        doubleTap('1');
        const button = document.querySelector('#seek-forward');

        button?.dispatchEvent(new MouseEvent('mouseenter'));
        vi.advanceTimersByTime(500);
        const tooltip = button?.querySelector('.tooltip-visible');

        expect(tooltip?.textContent).toBe(`Seek forward ${seconds} s`);
        player.seekStep(25);
        expect(tooltip?.textContent).toBe('Seek forward 25 s');
        expect(jumps).toEqual([67, 54]);
        const labels = document.querySelectorAll('.keybinds-label');

        expect(Array.from(labels, (label) => label.textContent)).toContain('Seek forward 7 s');
      } finally {
        vi.useRealTimers();
      }
    });

    it('uses the player step for TV arrows', async () => {
      const player = await atOneMinute();

      player.addPlugin(TvKeyHandlerPlugin, { cooldownMs: 0 });
      const jumps = await start(player);

      press('ArrowLeft');
      press('ArrowRight');
      expect(jumps).toEqual([60 - seconds, 60 + seconds]);
    });

    it('double taps seek and display the same step', async () => {
      const player = await atOneMinute();

      player.addPlugin(TouchZonesPlugin);
      const jumps = await start(player);

      vi.useFakeTimers();

      try {
        doubleTap('1');
        doubleTap('3');
        expect(jumps).toEqual([60 - seconds, 60 + seconds]);
        expect(document.querySelector('.nm-seek-indicator--left')?.textContent).toBe(`-${seconds}s`);
        expect(document.querySelector('.nm-seek-indicator--right')?.textContent).toBe(`+${seconds}s`);
      } finally {
        vi.useRealTimers();
      }
    });

    it('lock screen respects an explicit offset and otherwise uses the step', async () => {
      const player = await atOneMinute();
      const handlers = lockScreen();

      player.addPlugin(MediaSessionPlugin);
      const jumps = await start(player);

      handlers.get('seekbackward')?.({ action: 'seekbackward' });
      handlers.get('seekforward')?.({ action: 'seekforward' });
      handlers.get('seekforward')?.({ action: 'seekforward', seekOffset: 4 });
      expect(jumps).toEqual([60 - seconds, 60 + seconds, 64]);
    });
  });

  it.each(['button', ' ', 'MediaPlayPause', 'pause'])(
    'shows the pending pause action and stays paused after %s',
    async (control) => {
      const handlers = lockScreen();
      const player = new NMVideoPlayer('test').setup({});
      const engine = fakeEngine(() => player.videoElement, true);

      try {
        player.addPlugin(MediaSessionPlugin);
        player.addPlugin(KeyHandlerPlugin, { cooldownMs: 0 });
        await player.addPlugin(desktopUiPlugin).ready();
        player.queueAppend({ id: 'a', url: 'https://example.com/film.mp4' });
        const opening = player.play();

        await vi.waitUntil(() => engine.opened.length > 0);
        const center = player.container.querySelector('#center');

        expect(center?.classList.contains('playing')).toBe(true);
        expect(navigator.mediaSession.playbackState).toBe('playing');
        pauseOpening(control, handlers);
        await vi.waitUntil(() => player.playState() === PlayState.PAUSED);
        expect(center?.classList.contains('playing')).toBe(false);
        expect(navigator.mediaSession.playbackState).toBe('paused');
        engine.tell({ engine: 'ready' });
        await opening;
        expect(player.videoElement?.paused).toBe(true);
        expect(player.playState()).toBe(PlayState.PAUSED);
      } finally {
        await player.dispose();
        engine.remove();
      }
    },
  );

  function pauseOpening(control: string, handlers: Map<MediaSessionAction, MediaSessionActionHandler>) {
    if (control === 'button') {
      document.querySelector<HTMLButtonElement>('#playback')?.click();
    } else if (control === 'pause') {
      handlers.get('pause')?.({ action: 'pause' });
    } else {
      press(control);
    }
  }

  it.each([
    { options: { seekStep: 5 }, seconds: 5 },
    { options: {}, seconds: 10 },
  ])('shows $seconds seconds on hover and in help alongside fixed jumps', async ({ options, seconds }) => {
    const player = new NMVideoPlayer('test').setup(options);

    await player.addPlugin(desktopUiPlugin, seekButtons).ready();

    const directions = [`Seek back ${seconds} s`, `Seek forward ${seconds} s`];
    const tooltips = [];

    vi.useFakeTimers();

    try {
      for (const selector of selectors) {
        const button = document.querySelector(selector);

        button?.dispatchEvent(new MouseEvent('mouseenter'));
        vi.advanceTimersByTime(500);
        tooltips.push(button?.querySelector('.tooltip-visible')?.textContent);
        button?.dispatchEvent(new MouseEvent('mouseleave'));
      }
    } finally {
      vi.useRealTimers();
    }

    const labels = Array.from(document.querySelectorAll('.keybinds-label'), (label) => label.textContent);

    expect(tooltips).toEqual(directions);

    expect(labels.filter((label) => label?.startsWith('Seek '))).toEqual([
      ...directions,
      'Seek ±3 seconds',
      'Seek ±10 seconds',
      'Seek ±60 seconds',
      'Seek +30 seconds',
      'Seek +60 seconds',
      'Seek +90 seconds',
      'Seek +120 seconds',
    ]);
  });

  it('en locale bundle covers every fully-qualified shortcuts key the overlay uses', () => {
    for (const key of SHORTCUTS_FULLY_QUALIFIED_KEYS) {
      expect(
        Object.hasOwn(enBundle, key),
        `Missing key in en.ts: ${key}`,
      ).toBe(true);

      expect(
        (enBundle as Record<string, string>)[key],
        `Empty value for key: ${key}`,
      ).toBeTruthy();
    }
  });

  it('no locale bundle value equals its own key (all strings are human-readable)', () => {
    for (const [key, value] of Object.entries(enBundle)) {
      expect(value, `Key equals its own value (untranslated): ${key}`).not.toBe(key);
    }
  });

  it('shortcuts overlay heading renders human-readable text, not a raw key', async () => {
    const player = new NMVideoPlayer('test').setup({});

    await player.addPlugin(desktopUiPlugin).ready();

    expect(player.getPlugin(DesktopUiPlugin)).toBeDefined();

    const overlay = document.querySelector<HTMLDivElement>('#nmplayer-keybinds-dialog');

    expect(overlay).not.toBeNull();

    const heading = overlay!.querySelector('h2');

    expect(heading).not.toBeNull();

    const headingText = heading!.textContent ?? '';

    expect(headingText).not.toContain('plugin.desktop-ui.plugin.desktop-ui.');
    expect(headingText).not.toBe('plugin.desktop-ui.shortcuts.title');
    expect(headingText.trim().length).toBeGreaterThan(0);
  });

  it('shortcuts overlay hint footer renders human-readable text, not a raw key', async () => {
    const player = new NMVideoPlayer('test').setup({});

    await player.addPlugin(desktopUiPlugin).ready();

    const overlay = document.querySelector<HTMLDivElement>('#nmplayer-keybinds-dialog');

    expect(overlay).not.toBeNull();

    const hintParagraph = overlay!.querySelector('p');

    expect(hintParagraph).not.toBeNull();

    const hintText = hintParagraph!.textContent ?? '';

    expect(hintText).not.toContain('plugin.desktop-ui.plugin.desktop-ui.');
    expect(hintText).not.toBe('plugin.desktop-ui.shortcuts.hint');
    expect(hintText.trim().length).toBeGreaterThan(0);
  });

  it('shortcuts overlay is mounted inside the player container, not document.body', async () => {
    const player = new NMVideoPlayer('test').setup({});

    await player.addPlugin(desktopUiPlugin).ready();

    const overlay = document.querySelector<HTMLDivElement>('#nmplayer-keybinds-dialog');

    expect(overlay).not.toBeNull();

    const playerContainer = document.getElementById('test');

    expect(playerContainer).not.toBeNull();
    expect(playerContainer!.contains(overlay)).toBe(true);
    expect(document.body === overlay!.parentElement).toBe(false);
  });

  it('shortcuts overlay is a div, not a dialog element (no top-layer promotion in fullscreen)', async () => {
    const player = new NMVideoPlayer('test').setup({});

    await player.addPlugin(desktopUiPlugin).ready();

    const overlay = document.querySelector('#nmplayer-keybinds-dialog');

    expect(overlay).not.toBeNull();
    expect(overlay!.tagName.toLowerCase()).toBe('div');
  });
});
