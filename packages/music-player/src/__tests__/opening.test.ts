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
import { MockAudioContext } from '@nomercy-entertainment/test-support/web-audio';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { NMMusicPlayer } from '../index';
import { autoAdvancePlugin } from '../plugins/auto-advance';

it.each(endings)('%s', async (_name, scenario, expected) => {
  const container = mount('music');
  const player = new NMMusicPlayer(container.id);

  player.setup({});
  player.addPlugin(autoAdvancePlugin);
  const result = await playThroughEnd({
    player,
    element: () => player.backend().mediaElement(),
    append: (title) => player.queueAppend({ ...title, name: title.title }),
    pickOnEnd: (pick) => player.once('ended', pick),
    onNext: (record) => player.on('next', record),
  }, scenario);

  expect(result).toEqual(expected);
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe.each(['audio-element', 'webaudio'] as const)('%s', (backend) => {
  it.each(starts)('first frame for %s, resume and next', async (start) => {
    vi.stubGlobal('AudioContext', MockAudioContext);
    const container = mount('music');
    const player = new NMMusicPlayer(container.id);

    player.setup({ backend });
    const result = await firstFrames({
      player,
      listen: (name, record) => player.on(name, record),
      element: () => player.backend().mediaElement(),
      append: (title) => player.queueAppend({ ...title, name: title.title }),
    }, start);

    expect(result.observed).toEqual(result.expected);
  });

  it.each(earlyCases)('%s autoplay=%s presses=%s', async (moment, autoplay, presses) => {
    vi.stubGlobal('AudioContext', MockAudioContext);
    const container = mount('music');
    const player = new NMMusicPlayer(container.id);
    const events: string[] = [];
    let pending = false;

    player.on('all', (name) =>
      events.push(name));

    player.on('playPending', (value) => { pending = value; });

    const result = await earlyOpening({
      player,
      events,
      pending: () => pending,
      setup: (playlist, autoPlay) => {
        player.setup({ backend, playlist: playlist.map((title) => ({ ...title, name: title.title })) });

        if (playlist.length) {
          player.item(0, { autoplay: autoPlay });
        }
      },
      listen: (name, press) => player.on(name, press),
      delay: (name, wait) => player.on(name, (event) =>
        event.delay(wait)),
      element: () => player.backend().mediaElement(),
      append: (title) => player.queueAppend({ ...title, name: title.title }),
    }, moment, autoplay, presses);

    expect(result.observed).toEqual(result.expected);
  });

  it.each(openingCases)('%s %s', async (action, stage) => {
    vi.stubGlobal('AudioContext', MockAudioContext);
    const container = mount('music');
    const player = new NMMusicPlayer(container.id);
    const events: string[] = [];

    player.setup({ backend });

    player.on('all', (name) =>
      events.push(name));

    expect(player.backend().kind).toBe(backend);

    const result = await runOpening({
      player,
      events,
      element: () => player.backend().mediaElement(),
      append: (title) => player.queueAppend({ ...title, name: title.title }),
    }, action, stage);

    expect(result.observed).toEqual(result.expected);
  });
});
