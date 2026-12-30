import {
  earlyCases,
  earlyOpening,
  endings,
  firstFrames,
  mount,
  openingCases,
  playThroughEnd,
  runOpening,
  starts,
} from '@nomercy-entertainment/test-support/scenarios/player';
import { afterEach, describe, expect, it } from 'vitest';

import { NMVideoPlayer } from '../index';

it.each(endings)('%s', async (_name, scenario, expected) => {
  const container = mount('video');
  const player = new NMVideoPlayer(container.id);

  player.setup({});
  const result = await playThroughEnd({
    player,
    element: () => player.videoElement,
    append: (title) => player.queueAppend(title),
    pickOnEnd: (pick) => player.once('ended', pick),
    onNext: (record) => player.on('next', record),
  }, scenario);

  expect(result).toEqual(expected);
});

afterEach(() => {
  document.body.replaceChildren();
});

describe.each(['native', 'hls.js'] as const)('%s', (backend) => {
  it.each(starts)('first frame for %s, resume and next', async (start) => {
    const container = mount('video');
    const player = new NMVideoPlayer(container.id);

    player.setup({});
    const result = await firstFrames({
      player,
      listen: (name, record) => player.on(name, record),
      element: () => player.videoElement,
      append: (title) => player.queueAppend(title),
    }, start, backend === 'hls.js');

    expect(result.observed).toEqual(result.expected);
  });

  it.each(earlyCases)('%s autoplay=%s presses=%s', async (moment, autoplay, presses) => {
    const container = mount('video');
    const player = new NMVideoPlayer(container.id);
    const events: string[] = [];
    let pending = false;

    player.on('all', (name) =>
      events.push(name));

    player.on('playPending', (value) => { pending = value; });

    const result = await earlyOpening({
      stream: backend === 'hls.js',
      player,
      events,
      pending: () => pending,
      setup: (playlist, autoPlay) => {
        player.setup({ playlist, autoPlay });
      },
      listen: (name, press) => player.on(name, press),
      delay: (name, wait) => player.on(name, (event) =>
        event.delay(wait)),
      element: () => player.videoElement,
      append: (title) => player.queueAppend(title),
    }, moment, autoplay, presses);

    expect(result.observed).toEqual(result.expected);
  });

  it.each(openingCases)('%s %s', async (action, stage) => {
    const container = mount('video');
    const player = new NMVideoPlayer(container.id);
    const events: string[] = [];

    player.setup({});

    player.on('all', (name) =>
      events.push(name));

    const result = await runOpening({
      player,
      events,
      element: () => player.videoElement,
      append: (title) => player.queueAppend(title),
    }, action, stage, backend === 'hls.js');

    expect(result.observed).toEqual(result.expected);
  });
});
