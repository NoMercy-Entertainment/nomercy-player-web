import {
  mount,
  openingCases,
  runOpening,
} from '@nomercy-entertainment/test-support/scenarios/player';
import { afterEach, describe, expect, it } from 'vitest';

import { NMVideoPlayer } from '../index';

afterEach(() => {
  document.body.replaceChildren();
});

describe.each(['native', 'hls.js'] as const)('%s', (backend) => {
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
