// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** Mounts the cast sender on a stub player, against the fake Cast SDK. */

import type { CastSenderOptions } from '../../plugins/cast-sender';
import type { BasePlaylistItem, CastConfig } from '../../types';
import { vi } from 'vitest';
import { LifecycleRegistry } from '../../adapters/lifecycle-registry/default';
import { castMethods } from '../../core/mixins/cast';
import { CastSenderPlugin } from '../../plugins/cast-sender';
import { StubPlayer } from '../../testing/stub-player';

export interface TestItem extends BasePlaylistItem {
  url: string;
  title?: string;
  backdrop?: string;
}

export interface Mounted {
  plugin: CastSenderPlugin;
  player: StubPlayer & { item: () => TestItem | undefined };
  lifecycle: LifecycleRegistry;
  /** Every plugin event, as `[name, payload]`. */
  events: Array<[string, unknown]>;
  /** The item the player plays; `undefined` is an empty queue. */
  play: (item: TestItem | undefined) => void;
}

export const FIRST: TestItem = {
  id: 1,
  url: 'https://media.example.com/first.mp4',
  title: 'First',
};

export const SECOND: TestItem = {
  id: 2,
  url: 'https://media.example.com/second.mp4',
  title: 'Second',
};

/** Lets every pending promise run without moving the clock. */
export async function settle(): Promise<void> {
  await vi.advanceTimersByTimeAsync(0);
}

export async function mount(
  opts: CastSenderOptions = {},
  cast?: CastConfig,
  plugin: CastSenderPlugin = new CastSenderPlugin(),
): Promise<Mounted> {
  let item: TestItem | undefined = FIRST;
  const player = Object.assign(new StubPlayer(), { item: () => item });

  Reflect.set(player, 'options', { cast });

  const lifecycle = new LifecycleRegistry();
  const events: Array<[string, unknown]> = [];
  const names = ['cast:error', 'cast:connected', 'cast:disconnected', 'cast:media-changed'];

  for (const name of names) {
    player.on(`plugin:cast-sender:${name}`, (payload) => { events.push([name, payload]); });
  }

  plugin.initialize(player, opts, lifecycle);
  plugin.use();
  await settle();

  return {
    plugin,
    player,
    lifecycle,
    events,
    play: (next) => {
      item = next;
      player.emit('item', {});
    },
  };
}

/** `player.transferTo('cast')` with this config, without a whole player. */
export function transferToCast(cast?: CastConfig): Promise<void> {
  const self = {
    options: { cast },
    _dispatchBefore: (_event: string, data: unknown) => Promise.resolve({
      prevented: false,
      data,
    }),
    emit: () => {},
  };

  return Reflect.apply(castMethods.transferTo, self, ['cast']);
}

/** Text of everything the console was given. */
export function captureConsole(): () => string {
  const lines: unknown[][] = [];
  const methods = ['debug', 'info', 'log', 'warn', 'error'] as const;

  for (const method of methods) {
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => { lines.push(args); });
  }

  return () => lines.flat().map(printable).join(' ');
}

export function printable(value: unknown): string {
  if (value instanceof Error)
    return `${value.message} ${value.stack ?? ''}`;

  return typeof value === 'string'
    ? value
    : JSON.stringify(value, (_key, inner: unknown) =>
      inner instanceof Error
        ? inner.message
        : inner) ?? '';
}
