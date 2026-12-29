// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Html5VideoBackend } from '../adapters/video-backend/html5';
import { NMVideoPlayer } from '../index';

const PLAYER_ID = 'late-duration';

let player: NMVideoPlayer;
let element: HTMLVideoElement;
let length: number;

function reportLength(seconds: number): void {
  length = seconds;
  element.dispatchEvent(new Event('durationchange'));
}

beforeEach(async () => {
  // Media Source gives no length until the first pieces are in the buffer.
  length = Number.POSITIVE_INFINITY;
  vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('probably');

  document.body.innerHTML = `<div id="${PLAYER_ID}"></div>`;
  const backend = new Html5VideoBackend(document.body);

  element = backend.mediaElement();

  Object.defineProperties(element, {
    readyState: {
      configurable: true,
      get: () => 1,
    },
    duration: {
      configurable: true,
      get: () => length,
    },
  });

  player = new NMVideoPlayer(PLAYER_ID).setup({ backendFactory: () => backend });
  await player.ready();

  player.queue([{
    id: 'film',
    title: 'Film',
    url: 'https://media.example.com/film.mp4',
  }]);

  await player.load(player.queue()[0]!);
});

afterEach(() => {
  player.dispose();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('a length that is known after the title opened', () => {
  it('is 0 while the browser has no length', () => {
    expect(player.duration()).toBe(0);
  });

  it('is told and kept when it comes', () => {
    const told: number[] = [];

    player.on('duration', ({ duration }) =>
      told.push(duration));

    reportLength(8.1);
    reportLength(8.066);

    expect(player.duration()).toBe(8.066);
    expect(told).toEqual([8.1, 8.066]);
  });
});
