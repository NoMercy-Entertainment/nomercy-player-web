// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * The fullscreen and PiP buttons follow the browser's real state: the
 * controller's `subscribe()` drives the player event, and the button reads the
 * event payload rather than `document`.
 */

import type { IPlatform } from '@nomercy-entertainment/nomercy-player-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NMVideoPlayer } from '../../index';
import { desktopUiPlugin } from '../../plugins/desktop-ui';
import { fluentIcons } from '../../plugins/desktop-ui/data/icons';

type Listener = (active: boolean) => void;

function buildPlatform(): {
  platform: IPlatform;
  finishEnter: () => void;
  change: (active: boolean) => void;
  unsubscribed: () => boolean;
} {
  let listener: Listener | undefined;
  let release: (() => void) | undefined;
  let unsubscribed = false;
  let pipActive = false;

  const platform: IPlatform = {
    wakeLock: {
      acquire: async () => {},
      release: async () => {},
      isHeld: () => false,
    },
    network: {
      isOnline: () => true,
      type: () => 'wifi',
      downlinkMbps: () => undefined,
      rttMs: () => undefined,
      subscribe: () => () => {},
    },
    visibility: { isVisible: () => true, subscribe: () => () => {} },
    capabilities: { canDecode: async () => ({
      supported: true,
      smooth: true,
      powerEfficient: true,
    }) },
    fullscreen: {
      enter: () => new Promise<void>((resolve) => { release = resolve; }),
      exit: () => Promise.resolve(),
      isActive: () => false,
      isSupported: () => true,
      subscribe: (fn) => {
        listener = fn;

        return () => { unsubscribed = true; };
      },
    },
    pip: {
      enter: async () => { pipActive = true; },
      exit: async () => { pipActive = false; },
      isActive: () => pipActive,
      isSupported: () => true,
      subscribe: () => () => {},
    },
  };

  return {
    platform,
    finishEnter: () => release?.(),
    change: (active) => listener?.(active),
    unsubscribed: () => unsubscribed,
  };
}

const fsIcon = (): string => document.querySelector<HTMLButtonElement>('#fullscreen')?.innerHTML ?? '';

describe('DesktopUiPlugin — fullscreen button follows the browser', () => {
  beforeEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    const container = document.createElement('div');

    container.id = 'test';
    container.className = 'nomercyplayer';
    document.body.appendChild(container);
    Object.defineProperty(document, 'pictureInPictureEnabled', { value: true, configurable: true });

    vi.stubGlobal('ResizeObserver', vi.fn(function () {
      return {
        observe: vi.fn(),
        disconnect: vi.fn(),
        unobserve: vi.fn(),
      };
    }));
  });

  afterEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    document.body.innerHTML = '';
    Reflect.deleteProperty(document, 'pictureInPictureEnabled');
    vi.unstubAllGlobals();
  });

  it('shows the exit icon after automatic fullscreen and exits on one press', async () => {
    const fake = buildPlatform();
    const player = new NMVideoPlayer('test').setup({ platform: fake.platform });

    await player.addPlugin(desktopUiPlugin, {}).ready();
    const enterIcon = fsIcon();

    player.fullscreen(true);
    fake.change(true);
    fake.finishEnter();

    expect(player.fullscreen()).toBe('on');
    const button = document.querySelector<HTMLButtonElement>('#fullscreen');

    expect(button?.querySelector('.icon-normal')?.getAttribute('d')).toBe(fluentIcons.exitFullscreen.normal);
    button?.click();
    await vi.waitFor(() => expect(player.fullscreen()).toBe('off'));
    expect(fsIcon()).toBe(enterIcon);
  });

  it('shows the enter icon again when the browser leaves fullscreen on its own', async () => {
    const fake = buildPlatform();
    const player = new NMVideoPlayer('test').setup({ platform: fake.platform });

    await player.addPlugin(desktopUiPlugin, {}).ready();
    const enterIcon = fsIcon();

    fake.change(true);
    expect(fsIcon()).not.toBe(enterIcon);

    fake.change(false);
    expect(fsIcon()).toBe(enterIcon);
    expect(player.fullscreen()).toBe('off');
  });

  it('stops listening to the browser when the player is disposed', async () => {
    const fake = buildPlatform();
    const player = new NMVideoPlayer('test').setup({ platform: fake.platform });

    await player.ready();
    await player.dispose();

    expect(fake.unsubscribed()).toBe(true);
  });

  it.each(['theater', 'pip'] as const)('leaves %s and restores its icon on the second press', async (mode) => {
    const fake = buildPlatform();
    const player = new NMVideoPlayer('test').setup({ platform: fake.platform });

    await player.addPlugin(desktopUiPlugin, { buttons: { theater: true, pip: true } }).ready();
    const button = document.querySelector<HTMLButtonElement>(`#${mode}`);
    const icon = button?.querySelector('.btn-icon');
    const inactiveIcon = icon?.innerHTML;

    expect(button?.hidden).toBe(false);
    button?.click();
    expect(player[mode]()).toBe('on');
    expect(icon?.innerHTML).not.toBe(inactiveIcon);

    button?.click();
    expect(player[mode]()).toBe('off');
    expect(icon?.innerHTML).toBe(inactiveIcon);
  });
});
