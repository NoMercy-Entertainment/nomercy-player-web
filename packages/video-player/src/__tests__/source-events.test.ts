// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  SourceChosen,
  SourceRefused,
  SourceSwitched,
} from '@nomercy-entertainment/nomercy-player-core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Html5VideoBackend } from '../adapters/video-backend/html5';
import { NMVideoPlayer } from '../index';

const PLAYER_ID = 'source-events';

const FITS = {
  answer: 'plays_well',
  reason: 'line_fits',
  proof: { kind: 'not_known' },
} as const satisfies SourceSwitched['because'];

const EVENTS = {
  'source:refused': {
    id: '3',
    part: 'line',
    verdict: FITS,
  },
  'source:chosen': {
    id: '0',
    kind: 'version',
    verdicts: { line: FITS },
    atSeconds: 0,
  },
  'source:switched': {
    from: '0',
    to: '1',
    because: FITS,
    atSeconds: 8,
  },
} as const satisfies {
  'source:refused': SourceRefused;
  'source:chosen': SourceChosen;
  'source:switched': SourceSwitched;
};

class TellingBackend extends Html5VideoBackend {
  tell(): void {
    this.emit('source:refused', EVENTS['source:refused']);
    this.emit('source:chosen', EVENTS['source:chosen']);
    this.emit('source:switched', EVENTS['source:switched']);
  }
}

describe('NMVideoPlayer passes on what its backend chose', () => {
  beforeEach(() => {
    document.body.innerHTML = `<div id="${PLAYER_ID}"></div>`;
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it.each([
    'source:refused',
    'source:chosen',
    'source:switched',
  ] as const)('%s', async (event) => {
    const backend = new TellingBackend(document.createElement('div'));
    const player = new NMVideoPlayer(PLAYER_ID).setup({ backendFactory: () => backend });
    const heard: Array<SourceRefused | SourceChosen | SourceSwitched> = [];

    await player.backend('html5');

    player.on(event, (data) =>
      heard.push(data));

    backend.tell();
    await player.dispose();

    expect(heard).toEqual([EVENTS[event]]);
  });
});
