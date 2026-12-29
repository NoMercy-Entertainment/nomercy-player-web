// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { BasePlayerConfig, MinimalBackendEventPayload, PlayerErrorEvent } from '../index';

import { describe, expect, it } from 'vitest';
import { bridgeBackendPlayState, browserPlatform } from '../index';

interface Payload extends MinimalBackendEventPayload {
  pause: Event | undefined;
}

interface Rig {
  pause: (data?: Event) => void;
  told: string[];
}

function rig(isVisible: boolean, config: BasePlayerConfig = {}): Rig {
  const listeners: Array<(data?: Event) => void> = [];
  const told: string[] = [];
  let isPlaying = true;

  bridgeBackendPlayState<Payload>({
    on: (event, fn) => {
      if (event === 'pause') {
        listeners.push(fn as (data?: Event) => void);
      }
    },
  }, {
    isPlaying: () => isPlaying,
    setPlaying: (playing) => {
      isPlaying = playing;
    },
    onPlay: () => {},
    onPlaying: () => {},
    onPause: () => {},
    onReset: () => {},
    hidden: {
      config: {
        ...config,
        platform: {
          ...browserPlatform,
          visibility: {
            isVisible: () => isVisible,
            subscribe: () => () => {},
          },
        },
      },
      warn: (event: PlayerErrorEvent) => told.push(event.error.code),
    },
  });

  return {
    pause: (data) => listeners.forEach((listener) => listener(data)),
    told,
  };
}

/** The DOM event a real media element hands its backend when it pauses. */
function elementPause(state: { ended?: boolean } = {}): Event {
  const element = document.createElement('video');

  Object.defineProperty(element, 'ended', { get: () => state.ended === true });
  const event = new Event('pause');

  element.dispatchEvent(event);

  return event;
}

const STOPPED = 'core:policy/pausedWhileHidden';

describe('playing on in the background', () => {
  it('tells that the browser paused a hidden page', () => {
    const { pause, told } = rig(false);

    pause(elementPause());

    expect(told).toEqual([STOPPED]);
  });

  it('says nothing for a page that is shown', () => {
    const { pause, told } = rig(true);

    pause(elementPause());

    expect(told).toEqual([]);
  });

  it('says nothing at the natural end of a track', () => {
    const { pause, told } = rig(false);

    pause(elementPause({ ended: true }));

    expect(told).toEqual([]);
  });

  it('says nothing when a cast backend reports the pause of the other screen', () => {
    const { pause, told } = rig(false);

    pause();

    expect(told).toEqual([]);
  });

  it('says nothing when the app asked to pause hidden pages', () => {
    const { pause, told } = rig(false, { pauseWhenHidden: true });

    pause(elementPause());

    expect(told).toEqual([]);
  });
});
