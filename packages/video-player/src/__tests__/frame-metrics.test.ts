// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NMVideoPlayer } from '../index';

let player: NMVideoPlayer;
let video: HTMLVideoElement;

function play(totalVideoFrames: number, droppedVideoFrames: number): void {
  Object.defineProperty(video, 'getVideoPlaybackQuality', {
    configurable: true,
    value: () => ({
      totalVideoFrames,
      droppedVideoFrames,
    }),
  });

  video.dispatchEvent(new Event('timeupdate'));
}

function frames(): Array<number | null> {
  const { presentedFrames, droppedFrames } = player.metrics();

  return [presentedFrames, droppedFrames];
}

describe('metrics() counts the frames of the item that plays', () => {
  beforeEach(async () => {
    const container = document.body.appendChild(document.createElement('div'));

    container.id = 'frames';
    player = new NMVideoPlayer('frames').setup({});
    await player.ready();
    const element = player.backend()?.mediaElement();

    if (!(element instanceof HTMLVideoElement))
      throw new TypeError('the player has no video element');

    video = element;
  });

  afterEach(() => {
    player.dispose();
    document.body.innerHTML = '';
  });

  it('reports shown and dropped frames', () => {
    play(100, 4);

    expect(frames()).toEqual([96, 4]);
  });

  it('is null in a browser that does not count frames', () => {
    Object.defineProperty(video, 'getVideoPlaybackQuality', {
      configurable: true,
      value: undefined,
    });

    video.dispatchEvent(new Event('timeupdate'));

    expect(frames()).toEqual([null, null]);
  });

  it('is zero again for a new item, before its first frame', () => {
    play(100, 4);

    player.emit('item', {
      item: undefined,
      index: 1,
    });

    expect(frames()).toEqual([0, 0]);
  });

  it('counts on when the browser starts at zero in the middle of an item', () => {
    play(100, 4);
    play(10, 1);

    expect(frames()).toEqual([105, 5]);
  });

  it('counts a frame once when the browser first calls it shown and then dropped', () => {
    play(100, 4);
    play(100, 6);

    expect(frames()).toEqual([94, 6]);
  });
});
