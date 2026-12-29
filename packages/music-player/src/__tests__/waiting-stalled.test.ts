// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** The app and the lock screen both hear that the music player waits for data. */

import { PlayerError } from '@nomercy-entertainment/nomercy-player-core';
import { MediaSessionPlugin } from '@nomercy-entertainment/nomercy-player-core/plugins/media-session';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { NMMusicPlayer } from '../index';
import { makeFakeBackend } from './helpers/fakeTransitionBackend';

const reset = (): void => (NMMusicPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();

describe('music waiting and stalled', () => {
  const positions: MediaPositionState[] = [];
  const original = Object.getOwnPropertyDescriptor(navigator, 'mediaSession');

  beforeEach(() => {
    reset();
    positions.length = 0;

    Object.defineProperty(navigator, 'mediaSession', {
      configurable: true,
      value: {
        metadata: null,
        playbackState: 'none',
        setActionHandler: (): void => {},
        // The browser throws on a zero rate, so the stand-in does too.
        setPositionState: (state: MediaPositionState): void => {
          if (state.playbackRate === 0)
            throw new TypeError('playbackRate cannot be equal to zero');

          positions.push(state);
        },
      },
    });
  });

  afterEach(() => {
    reset();
    document.body.innerHTML = '';

    if (original) {
      Object.defineProperty(navigator, 'mediaSession', original);
    } else {
      delete (navigator as unknown as { mediaSession?: unknown }).mediaSession;
    }
  });

  it('explains a stalled track in the listener’s language', async () => {
    document.body.innerHTML = '<div id="stalled"></div>';
    const player = new NMMusicPlayer('stalled');

    player.setup({ backendFactory: makeFakeBackend, language: 'nl' });
    await player.ready();

    const error = new PlayerError({
      code: 'core:media/stalled',
      scope: { kind: 'core' },
    });

    expect(player.errorText(error)).toBe('De server reageert niet op tijd.');
    await player.dispose();
  });

  it('sends both to the app and holds the lock-screen position until playing', async () => {
    const div = document.createElement('div');

    div.id = 'waiting';
    document.body.appendChild(div);

    const backend = makeFakeBackend();

    backend.length = 180;

    const player = new NMMusicPlayer(div.id);

    player.setup({ backendFactory: () => backend });
    player.addPlugin(MediaSessionPlugin);
    await player.ready();
    player.backend();

    const heard: Array<[string, unknown]> = [];

    player.on('waiting', (data) =>
      heard.push(['waiting', data]));

    player.on('stalled', (data) =>
      heard.push(['stalled', data]));

    backend.position = 30;
    backend.fire('loadedmetadata');
    backend.fire('timeupdate');
    backend.fire('waiting');

    expect(positions.at(-1)?.position).toBe(30);
    expect(positions.at(-1)?.playbackRate).toBeLessThan(0.001);

    backend.fire('playing');
    expect(positions.at(-1)).toMatchObject({ position: 30, playbackRate: 1 });

    backend.fire('stalled');
    expect(positions.at(-1)?.playbackRate).toBeLessThan(0.001);
    expect(heard).toEqual([['waiting', undefined], ['stalled', undefined]]);
  });
});
