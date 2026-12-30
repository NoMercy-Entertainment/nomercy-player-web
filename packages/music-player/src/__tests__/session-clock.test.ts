// Copyright (c) NoMercy Entertainment
// SPDX-License-Identifier: Apache-2.0

import { FakeCastSender } from '@nomercy-entertainment/test-support/cast-sender';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NMMusicPlayer } from '../index';
import { CastSenderPlugin } from '../plugins/cast-sender';

const first = {
  id: 'first',
  name: 'First',
  url: 'https://example.com/first.mp3',
  duration: '4:51',
};
const second = {
  id: 'second',
  name: 'Second',
  url: 'https://example.com/second.mp3',
};

let player: NMMusicPlayer;
let receiver: FakeCastSender;

beforeEach(async () => {
  vi.useFakeTimers();
  receiver = new FakeCastSender();
  receiver.install();

  vi.stubGlobal('fetch', async () =>
    new Response(''));

  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(function (this: HTMLMediaElement) {
    this.dispatchEvent(new Event('loadedmetadata'));
    this.dispatchEvent(new Event('canplay'));
  });

  const mount = document.createElement('div');

  mount.id = 'clock';
  document.body.appendChild(mount);
  player = new NMMusicPlayer(mount.id);
  player.setup({ backend: 'audio-element' });
  player.addPlugin(CastSenderPlugin);
  await player.ready();
});

afterEach(async () => {
  await player.dispose();
  receiver.uninstall();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.replaceChildren();
});

async function resume(duration: number): Promise<void> {
  receiver.resumeSession({
    mediaInfo: { contentId: first.url },
    isMediaLoaded: true,
    isPaused: false,
    currentTime: 37,
    duration,
  });

  receiver.context('sessionstatechanged', { sessionState: 'SESSION_RESUMED' });
  await vi.advanceTimersByTimeAsync(0);
  receiver.report('currentTimeChanged', { currentTime: 39 });
}

async function loadFirst(): Promise<void> {
  player.queue([first, second]);
  await player.load(first);
  expect(player.item()?.id).toBe(first.id);
}

// sound-queue/passive-draws-own-engine
it('shows receiver playback even when the local decoder is idle', async () => {
  await loadFirst();
  await resume(315);
  player.backend().mediaElement().dispatchEvent(new Event('timeupdate'));

  expect(player.playState()).toBe('playing');
  expect(player.timeData()).toMatchObject({ time: 39, duration: 315 });
  receiver.report('isPausedChanged', { isPaused: true });
  expect(player.playState()).toBe('paused');
});

// sound-queue/passive-cursor-not-following
it('moves the queue cursor when the receiver changes tracks', async () => {
  await loadFirst();
  await resume(315);
  expect(player.time()).toBe(39);
  receiver.report('mediaInfoChanged', { mediaInfo: { contentId: second.url } });
  await vi.advanceTimersByTimeAsync(0);

  expect(player.item()?.id).toBe(second.id);
  expect(receiver.loads).toEqual([]);
});

// sound-queue/position-duration-string-parsed
it('shows 4:51 as 291 seconds before the receiver knows the length', async () => {
  await loadFirst();
  await resume(0);

  expect(player.time()).toBe(39);
  expect(player.duration()).toBe(291);
});

// system-setup/empty-device-takes-frame
it('shows receiver progress with an empty local queue', async () => {
  expect(player.queue()).toHaveLength(0);
  await resume(315);

  expect(player.timeData()).toMatchObject({ time: 39, duration: 315 });
  expect(receiver.loads).toEqual([]);
});

// system-setup/wall-clock-backwards
it('keeps elapsed session time nonnegative when the clock moves back', async () => {
  await vi.advanceTimersByTimeAsync(500);
  expect(player.metrics().sessionDurationMs).toBeGreaterThanOrEqual(500);
  vi.setSystemTime(Date.now() - 1500);

  expect(player.metrics().sessionDurationMs).toBeGreaterThanOrEqual(0);
});
