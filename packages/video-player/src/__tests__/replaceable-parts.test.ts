// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SubtitleCueChange } from '@nomercy-entertainment/nomercy-player-core';
import { browserPlatform, MemoryStorageBackend } from '@nomercy-entertainment/nomercy-player-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NMVideoPlayer, VideoPreferencesPlugin } from '../index';
import { desktopUiPlugin } from '../plugins/desktop-ui';
import * as spriteModule from '../plugins/desktop-ui/helpers/sprite';
import { subtitleOverlayPlugin } from '../plugins/subtitle-overlay';

function reset(): void {
  (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
}

function mount(): void {
  reset();
  const div = document.createElement('div');

  div.id = 'parts';
  document.body.appendChild(div);

  vi.stubGlobal('ResizeObserver', vi.fn(function () {
    return {
      observe: vi.fn(),
      disconnect: vi.fn(),
      unobserve: vi.fn(),
    };
  }));
}

function emitCue(player: NMVideoPlayer, text: string): void {
  const change: SubtitleCueChange = {
    language: 'en',
    cues: [{
      text,
      plainText: text,
      align: 'center',
      size: 100,
    }],
  };

  (player as unknown as { emit: (event: string, data: unknown) => void }).emit('subtitleCue', change);
}

describe('replaceable video parts', () => {
  beforeEach(mount);
  afterEach(reset);

  it('keeps skipPromptMs available to the host without changing messageMs', async () => {
    const player = new NMVideoPlayer('parts').setup({ skipPromptMs: 1250, messageMs: 250 });

    await player.ready();

    expect(player.options.skipPromptMs).toBe(1250);
    expect(player.options.messageMs).toBe(250);
  });

  it('draws subtitle text with the given subtitleRenderer', async () => {
    const player = new NMVideoPlayer('parts').setup({
      subtitleRenderer: {
        render: (markup: string) => {
          const element = document.createElement('mark');

          element.textContent = `own:${markup}`;

          return element;
        },
      },
    });

    await player.addPlugin(subtitleOverlayPlugin).ready();
    emitCue(player, 'hello');

    expect(player.container.querySelector('mark')?.textContent).toBe('own:hello');
  });

  it('keeps the built-in subtitle markup without a renderer', async () => {
    const player = new NMVideoPlayer('parts').setup({});

    await player.addPlugin(subtitleOverlayPlugin).ready();
    emitCue(player, '<i>hello</i>');

    expect(player.container.querySelector('mark')).toBeNull();
    expect(player.container.querySelector('i')?.textContent).toBe('hello');
  });

  it('reads chapters from the given chapterSource', async () => {
    const chapters = [{
      index: 0,
      start: 0,
      end: 10,
      title: 'Own',
    }];
    const load = vi.fn(async () => chapters);
    const unload = vi.fn();
    const player = new NMVideoPlayer('parts').setup({
      chapterSource: () => ({
        load,
        unload,
        current: () => null,
        all: () => chapters,
      }),
    });

    await player.ready();
    player.queue([{ id: 'a', url: 'http://example.test/a.mp4' }]);
    player.item(0);
    await vi.waitFor(() => expect(player.chapters()).toEqual(chapters));
    await player.dispose();

    expect(load).toHaveBeenCalled();
    expect(unload).toHaveBeenCalled();
  });

  it('loads plain chapters without browser-only constructors or navigator', async () => {
    vi.stubGlobal('ChapterInformation', undefined);
    vi.stubGlobal('ResizeObserver', undefined);
    vi.stubGlobal('navigator', undefined);

    const chapters = [{
      index: 0,
      start: 0,
      end: 10,
      title: 'Opening',
    }];
    const player = new NMVideoPlayer('parts').setup({
      platform: {
        ...browserPlatform,
        network: { ...browserPlatform.network, subscribe: () => () => {} },
      },
    });

    await player.ready();
    const backend = player.backend();

    player.queue([{
      id: 'film',
      url: '/film.mp4',
      chapters,
    }]);

    player.item(0);

    await vi.waitFor(() => expect(player.chapters()).toEqual(chapters));
    expect(Object.getPrototypeOf(player.chapters()[0])).toBe(Object.prototype);
    expect(backend.mediaElement()).toBe(player.videoElement);
    await player.dispose();
  });

  it('writes the time display preference to the supplied storage', async () => {
    const storage = new MemoryStorageBackend();
    const key = 'nmplayer-desktop-ui-showRemaining';
    const previousDefault = localStorage.getItem(key);
    const player = new NMVideoPlayer('parts').setup({ storage });

    await player.addPlugin(desktopUiPlugin).ready();
    player.container.querySelector<HTMLElement>('.remaining-time')?.click();

    expect(await storage.getJSON(key)).toBe(false);
    expect(localStorage.getItem(key)).toBe(previousDefault);
    await player.dispose();
  });

  it('paints scrub previews from the given thumbnailSource', async () => {
    const loadSprites = vi.spyOn(spriteModule, 'loadSpriteSet').mockResolvedValue(null);
    const load = vi.fn(async () => true);
    const lookup = vi.fn(() => ({
      spriteUrl: 'http://example.test/own.webp',
      x: 4,
      y: 8,
      w: 16,
      h: 9,
      start: 0,
      end: 10,
    }));
    const player = new NMVideoPlayer('parts').setup({
      thumbnailSource: () => ({
        load,
        lookup,
        unload: () => {},
      }),
    });

    await player.addPlugin(desktopUiPlugin).ready();
    player.emit('item', { item: { id: 'a', url: 'http://example.test/a.mp4' }, index: 0 });
    await vi.waitFor(() => expect(load).toHaveBeenCalledOnce());

    const bar = player.container.querySelector<HTMLDivElement>('.slider-bar');

    const image = player.container.querySelector<HTMLDivElement>('.slider-pop-image');

    // The source's load resolves after the call, so hover until it is ready.
    await vi.waitFor(() => {
      bar?.dispatchEvent(new MouseEvent('mousemove', { clientX: 1, bubbles: true }));
      expect(image?.style.backgroundImage).toContain('own.webp');
    });

    expect(loadSprites).not.toHaveBeenCalled();
    expect(image?.style.width).toBe('16px');

    expect(player.thumbnailAt(4)).toMatchObject({
      url: 'http://example.test/own.webp',
      width: 16,
      height: 9,
      start: 0,
    });
  });

  it.each([true, false])('restores volume and quality by height only when enabled %s', async (enabled) => {
    const storage = new MemoryStorageBackend();

    storage.setJSON('nmplayer-video-preferences-volume', 32);
    storage.setJSON('nmplayer-video-preferences-quality', { height: 720 });
    const player = new NMVideoPlayer('parts').setup({ storage, defaultVolume: 76 });
    const levels = [{
      index: 2,
      label: '720p',
      height: 720,
      bitrate: 2500000,
    }];

    vi.spyOn(player, 'qualityLevels').mockReturnValue(levels);
    const selected: Array<number | 'auto'> = [];

    player.on('quality:requested', ({ level }) =>
      selected.push(level));

    await player.addPlugin(VideoPreferencesPlugin, {
      restoreVolume: enabled,
      restoreQuality: enabled,
    }).ready();

    player.emit('levels', { levels });

    expect(player.volume()).toBe(enabled
      ? 32
      : 76);

    expect(selected).toEqual(enabled
      ? [2]
      : []);

    await player.volume(63);
    expect(storage.getJSON('nmplayer-video-preferences-volume')).toBe(63);
    player.quality('auto');
    expect(storage.getJSON('nmplayer-video-preferences-quality')).toEqual({ auto: true });
  });

  it('leaves the current style alone when subtitle style restore is off', async () => {
    const saved: number[] = [];
    const player = new NMVideoPlayer('parts').setup({
      subtitleStyleStore: {
        load: async () => ({ fontSize: 150 }),
        save: async (style) => { saved.push(style.fontSize); },
        clear: async () => {},
      },
    });

    await player.addPlugin(VideoPreferencesPlugin, { restoreSubtitleStyle: false }).ready();
    player.subtitleStyle({ fontSize: 90 });
    expect(saved).toEqual([90]);
  });

  it('applies the stored subtitle style and saves a change', async () => {
    const save = vi.fn(async () => {});
    const player = new NMVideoPlayer('parts').setup({
      subtitleStyleStore: {
        load: async () => ({ fontSize: 150 }),
        save,
        clear: async () => {},
      },
    });

    await player.ready();
    await vi.waitFor(() => expect(player.subtitleStyle().fontSize).toBe(150));
    player.subtitleStyle({ fontSize: 80 });

    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ fontSize: 80 }));
  });

  it('asks the given displayRangeProbe when the video backend starts', async () => {
    const matches = vi.fn(() => true);
    const player = new NMVideoPlayer('parts').setup({ displayRangeProbe: { matches } });

    await player.ready();
    player.backend();

    expect(matches).toHaveBeenCalledWith('(video-dynamic-range: high)');
    expect(player.device().hdrDisplay).toBe(true);
  });
});
