import {
  mount,
  openingCases,
  runOpening,
} from '@nomercy-entertainment/test-support/scenarios/player';
import { MockAudioContext } from '@nomercy-entertainment/test-support/web-audio';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { NMMusicPlayer } from '../index';

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe.each(['audio-element', 'webaudio'] as const)('%s', (backend) => {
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
