// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlayerErrorEvent } from '../index';

import { describe, expect, it } from 'vitest';
import {
  composeMixins,
  NetworkError,
  playerCoreMethods,
} from '../index';
import { MockPlayerBase } from './helpers/mock-player-base';

class MockPlayer extends MockPlayerBase {}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

function makePlayer(id: string): MockPlayer {
  const div = document.createElement('div');

  div.id = id;
  document.body.appendChild(div);

  return new MockPlayer(div.id);
}

function toldFor(id: string, error: unknown): PlayerErrorEvent[] {
  const player = makePlayer(id);
  const told: PlayerErrorEvent[] = [];

  player.on('warning', (event: PlayerErrorEvent) =>
    told.push(event));

  player.emit('preloadError', { item: { id: 7 }, error });

  return told;
}

describe('a next item that could not be fetched ahead', () => {
  it('is told as a warning with the reason of the server answer', () => {
    const [event] = toldFor('preload-status', new NetworkError({
      code: 'core:network/failed',
      scope: { kind: 'network' },
      context: { httpStatus: 503 },
    }));

    expect(event?.error.code).toBe('core:media/preload-failed');
    expect(event?.severity).toBe('warning');
    expect(event?.error.reason).toBe('server_error');
    expect(event?.error.context).toEqual({ id: 7, cause: 'NetworkError' });
  });

  it('says the reason is not known when nothing proves one', () => {
    const [event] = toldFor('preload-unknown', new Error('no luck'));

    expect(event?.error.reason).toBe('unexplained_error');
  });
});
