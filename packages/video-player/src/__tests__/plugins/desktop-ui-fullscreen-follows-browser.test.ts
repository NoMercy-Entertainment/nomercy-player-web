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
    vi.unstubAllGlobals();
  });

  it('shows the exit icon after fullscreen(true) once the browser has switched', async () => {
    const fake = buildPlatform();
    const player = new NMVideoPlayer('test').setup({ platform: fake.platform });

    await player.addPlugin(desktopUiPlugin, {}).ready();
    const enterIcon = fsIcon();

    player.fullscreen(true);
    fake.change(true);
    fake.finishEnter();

    expect(player.fullscreen()).toBe('on');
    expect(fsIcon()).not.toBe(enterIcon);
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
});
