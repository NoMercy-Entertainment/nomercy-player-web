import { fakeEngine, mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { afterEach, expect, it, onTestFinished, vi } from 'vitest';

import { NMVideoPlayer } from '../index';
import { DesktopUiPlugin } from '../plugins';

const first = { id: 'first', url: 'https://example.com/first.mp4' };
const second = { id: 'second', url: 'https://example.com/second.mp4' };

afterEach(() => {
  NMVideoPlayer._resetRegistry();
  document.body.replaceChildren();
});

async function movie(holdMetadata = false) {
  const player = new NMVideoPlayer(mount('movie').id);
  const engine = fakeEngine(() => player.videoElement, holdMetadata);

  onTestFinished(async () => {
    await player.dispose();
    engine.remove();
  });

  player.setup({ autoAdvance: false });
  await player.ready();
  player.queueAppend(first);
  player.item(0, { autoplay: true });
  await vi.waitUntil(() => engine.opened.includes(first.url));

  if (!holdMetadata) {
    await vi.waitUntil(() => player.duration() === 100);
  }

  return {
    player,
    engine,
    video: player.backend().mediaElement(),
  };
}

// seek/fraction
it('half a second reaches the movie and its clock intact', async () => {
  const { player, video } = await movie();

  await player.time(0.5);
  expect(video.currentTime).toBe(0.5);
  expect(player.time()).toBe(0.5);
});

// seek/forward-limit
it('a forward step stops at the known end', async () => {
  const { player, video, engine } = await movie();

  engine.tell({ engine: 'time', seconds: 97 });
  await player.forward();
  expect(video.currentTime).toBe(100);
  expect(player.time()).toBe(100);
});

// seek/past-end
it('a jump past the end lands at the duration in the engine', async () => {
  const { player, video } = await movie();

  await player.time(120);
  expect(video.currentTime).toBe(100);
  expect(player.time()).toBe(100);
});

// seek/invalid-number
it('invalid numbers never reach the movie', async () => {
  const { player, video, engine } = await movie();
  const moves: number[] = [];

  engine.tell({ engine: 'time', seconds: 12 });

  const recordMove = () => moves.push(video.currentTime);

  video.addEventListener('seeking', recordMove);
  onTestFinished(() => video.removeEventListener('seeking', recordMove));

  for (const seconds of [Number.NaN, Infinity, -Infinity, Number.MAX_VALUE]) {
    await player.time(seconds);
  }

  expect(moves).toEqual([]);
  expect(video.currentTime).toBe(12);
});

// seek/no-duration
it('the forward button requests a finite step before metadata', async () => {
  const { player, video } = await movie(true);
  const targets: number[] = [];

  await player.addPlugin(DesktopUiPlugin).ready();
  await player.time(4);
  expect(player.duration()).toBe(0);

  player.on('seek', ({ time }) =>
    targets.push(time));

  player.container.querySelector<HTMLButtonElement>('#seek-forward')?.click();
  await vi.waitFor(() => expect(targets).toEqual([14]));
  expect(video.currentTime).toBe(14);
});

// seek/replaced-source
it('a seek waiting for metadata cannot move the next title', async () => {
  const { player, engine } = await movie(true);

  await player.time(65);
  player.queueAppend(second);
  player.item(1, { autoplay: true });
  await vi.waitUntil(() => engine.opened.includes(second.url));
  engine.tell({ engine: 'ready' });
  await vi.waitUntil(() => player.duration() === 100);
  expect(player.item()?.id).toBe(second.id);
  expect(player.backend().mediaElement().currentTime).toBe(0);
  expect(player.time()).toBe(0);
});

// seek/adjusted seek/correct-landing
it('the clock adopts the nearby position where the movie actually lands', async () => {
  const { player, engine } = await movie();

  await player.time(40);
  expect(player.time()).toBe(40);
  engine.tell({ engine: 'time', seconds: 39.875 });
  engine.tell({ engine: 'seeked' });
  expect(player.time()).toBe(39.875);
});

// seek/ended-reset
it('seeking back clears the ended phase before play is pressed', async () => {
  const { player, engine } = await movie();

  engine.tell({ engine: 'ended' });
  expect(player.phase()).toBe('ended');
  await player.time(20);
  expect(player.time()).toBe(20);
  expect(player.phase()).not.toBe('ended');
});
