// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * A `beforeLoad` delay that overruns `beforeEventTimeoutMs` ends the load with
 * `loadPrevented` (reason `delay-timeout`). Without an `itemFailed` after it
 * the viewer keeps a black screen and no error.
 */

import type { BasePlayerConfig, BasePlaylistItem, LoadOptions } from '../types';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { composeMixins, playerCoreMethods } from '../index';
import { MockPlayerBase } from './helpers/mock-player-base';

interface MockBackend {
  load?: (url: string) => Promise<void>;
}

class MockPlayer extends MockPlayerBase {
  declare setup: (config: BasePlayerConfig) => this;
  declare dispose: () => void;
  declare load: (item: BasePlaylistItem, opts?: LoadOptions) => Promise<void>;
  declare queue: (items: BasePlaylistItem[]) => ReadonlyArray<BasePlaylistItem> | void;
  declare next: () => Promise<void>;
  declare _resolveBackend: () => MockBackend | undefined;
}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

interface FailureReport {
  item: BasePlaylistItem;
  code: string;
}

function makeTimeoutPlayer(divId: string): MockPlayer {
  const div = document.createElement('div');

  div.id = divId;
  document.body.appendChild(div);

  return new MockPlayer(divId).setup({ beforeEventTimeoutMs: 20 });
}

function withMockBackend(player: MockPlayer): void {
  player._resolveBackend = (): MockBackend => ({
    load: async (): Promise<void> => {},
  });
}

function itemOf(id: string): BasePlaylistItem {
  return {
    id,
    title: `Track ${id}`,
    url: `https://example.com/${id}.mp3`,
  };
}

function neverResolves(): Promise<void> {
  return new Promise<void>(() => {});
}

describe('load delay timeout', () => {
  beforeEach(() => {
    MockPlayer._resetRegistry();
  });

  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
  });

  it('a load that times out on a beforeLoad delay reports itemFailed after loadPrevented', async () => {
    const player = makeTimeoutPlayer('load-timeout-1');
    const item = itemOf('slow');
    const order: string[] = [];
    const failures: FailureReport[] = [];

    withMockBackend(player);

    player.on('beforeLoad', (event) => {
      event.delay(neverResolves());
    });

    player.on('loadPrevented', () => {
      order.push('loadPrevented');
    });

    player.on('itemFailed', (event) => {
      order.push('itemFailed');
      failures.push({ item: event.item, code: event.error.code });
    });

    await player.load(item);

    const [firstFailure] = failures;

    expect(order).toEqual(['loadPrevented', 'itemFailed']);
    expect(firstFailure?.item.id).toBe('slow');
    expect(firstFailure?.code).toBe('core:media/load-failed');
  });

  it('a load a listener refused with preventDefault stays without itemFailed', async () => {
    const player = makeTimeoutPlayer('load-timeout-2');
    const item = itemOf('refused');
    const prevented: string[] = [];
    const failures: FailureReport[] = [];

    withMockBackend(player);

    player.on('beforeLoad', (event) => {
      event.preventDefault();
    });

    player.on('loadPrevented', (event) => {
      prevented.push(event.reason);
    });

    player.on('itemFailed', (event) => {
      failures.push({ item: event.item, code: event.error.code });
    });

    await player.load(item);

    expect(prevented).toEqual(['listener-prevented']);
    expect(failures).toHaveLength(0);
  });

  it('a timed-out load reports no itemFailed once a newer load has started', async () => {
    const player = makeTimeoutPlayer('load-timeout-3');
    const failures: FailureReport[] = [];
    let delayedOnce = false;

    withMockBackend(player);

    player.on('beforeLoad', (event) => {
      if (delayedOnce) return;

      delayedOnce = true;
      event.delay(neverResolves());
    });

    player.on('itemFailed', (event) => {
      failures.push({ item: event.item, code: event.error.code });
    });

    const older = player.load(itemOf('older'));

    await Promise.resolve();
    await Promise.resolve();

    await player.load(itemOf('newer'));
    await older;

    expect(failures).toHaveLength(0);
  });

  it('next() reports exactly one itemFailed when beforeLoad times out', async () => {
    const player = makeTimeoutPlayer('load-timeout-4');
    const failures: FailureReport[] = [];

    withMockBackend(player);

    player.on('beforeLoad', (event) => {
      event.delay(neverResolves());
    });

    player.on('itemFailed', (event) => {
      failures.push({ item: event.item, code: event.error.code });
    });

    player.queue([itemOf('first'), itemOf('second')]);
    await player.next();

    const [firstFailure] = failures;

    expect(failures).toHaveLength(1);
    expect(firstFailure?.item.id).toBe('second');
    expect(firstFailure?.code).toBe('core:media/load-failed');
  });
});
