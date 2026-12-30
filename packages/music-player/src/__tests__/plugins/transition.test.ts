/**
 * TransitionPlugin: item, a server-supplied file, then the next item from a
 * resume position, planned on the audio clock. Every cancel rule falls back
 * to normal playback.
 */

import type { TransitionRequest } from '../../plugins/transition';
import type { MusicPlaylistItem } from '../../types';
import type { FakeBackend } from '../helpers/fakeTransitionBackend';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NMMusicPlayer } from '../../index';
import { TransitionPlugin } from '../../plugins/transition';
import { RepeatState } from '../../types';
import { makeFakeBackend } from '../helpers/fakeTransitionBackend';

interface PendingFade {
  at: number | undefined;
  resolve: () => void;
}

const items: MusicPlaylistItem[] = [
  {
    id: 'a',
    name: 'item a',
    url: '/a.mp3',
    duration: 62,
  },
  {
    id: 'b',
    name: 'item b',
    url: '/b.mp3',
    duration: 200,
  },
  {
    id: 'c',
    name: 'item c',
    url: '/c.mp3',
    duration: 200,
  },
];

const FILE_URL = '/transitions/a-b.ogg';

function request(overrides: Partial<TransitionRequest> = {}): TransitionRequest {
  return {
    nextItem: items[1]!,
    url: FILE_URL,
    durationMs: 2000,
    outgoingStopMs: 60000,
    incomingResumeMs: 15000,
    data: { mime: 'application/octet-stream' },
    ...overrides,
  };
}

let counter = 0;

interface Harness {
  player: NMMusicPlayer;
  backend: FakeBackend;
  plugin: TransitionPlugin;
  fades: PendingFade[];
  events: Array<[string, any]>;
  itemEvents: string[];
}

async function setup(): Promise<Harness> {
  counter += 1;
  const div = document.createElement('div');

  div.id = `transition-${counter}`;
  document.body.appendChild(div);

  const backend = makeFakeBackend();
  const fades: PendingFade[] = [];
  const waiting: Array<() => void> = [];

  backend.crossfade = vi.fn((_ms: number, _curve?: unknown, at?: number) =>
    new Promise<void>((resolve) => {
      fades.push({ at, resolve });
      waiting.push(resolve);
    })) as any;

  // Like the real backends: a dispose wakes a waiting fade, which resolves without a promote.
  backend.disposeSecondary = vi.fn(() => {
    for (const wake of waiting.splice(0)) {
      wake();
    }
  }) as any;

  const player = new NMMusicPlayer(div.id);

  player.setup({ baseUrl: 'https://example.test', backendFactory: () => backend } as any);
  player.addPlugin(TransitionPlugin);
  await player.ready();
  player.queue(items);
  await player.item(items[0]!);

  const plugin = player.getPlugin(TransitionPlugin)!;
  const events: Array<[string, any]> = [];
  const itemEvents: string[] = [];

  for (const name of ['started', 'ended', 'canceled'] as const) {
    player.on(TransitionPlugin, name, (data: unknown) => {
      events.push([name, data]);
    });
  }

  player.on('item', ({ item }) => {
    itemEvents.push(String(item?.id));
  });

  backend.position = 50;
  backend.clock = 100;

  return {
    player,
    backend,
    plugin,
    fades,
    events,
    itemEvents,
  };
}

async function flush(): Promise<void> {
  for (let i = 0; i < 10; i++) {
    await Promise.resolve();
  }

  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
}

describe('TransitionPlugin', () => {
  beforeEach(() => {
    (NMMusicPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
  });

  afterEach(() => {
    (NMMusicPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    document.body.innerHTML = '';
  });

  it('plays item, file, next item; the cursor moves and item fires once, for the next item', async () => {
    const { plugin, backend, fades, events, itemEvents, player } = await setup();

    plugin.prepare(request());
    await flush();

    expect(backend.loadSecondary).toHaveBeenCalledWith('https://example.test/transitions/a-b.ogg');
    expect(fades[0]?.at).toBeCloseTo(110, 5);
    expect(player.item()?.id).toBe('a');

    fades[0]!.resolve();
    await flush();

    expect(events[0]).toEqual(['started', { duration: 2000 }]);
    expect(backend.primeSecondary).toHaveBeenLastCalledWith(15000);
    expect(fades[1]?.at).toBeCloseTo(111.97, 5);
    expect(itemEvents).toEqual([]);

    fades[1]!.resolve();
    await flush();

    expect(itemEvents).toEqual(['b']);
    expect(player.item()?.id).toBe('b');
    expect(events.at(-1)).toEqual(['ended', { item: items[1], position: 15000 }]);
  });

  it('reports the outgoing position running on from the stop, then the next item from half the file', async () => {
    const { plugin, backend, fades } = await setup();

    plugin.prepare(request());
    await flush();
    fades[0]!.resolve();
    await flush();

    backend.clock = 110.5;
    expect(plugin.position()).toEqual({ item: items[0], position: 60500 });

    backend.clock = 111.2;
    expect(plugin.position()).toEqual({ item: items[1], position: 14200 });
  });

  it('holds the outgoing position at its end', async () => {
    const { plugin, backend, fades } = await setup();

    backend.position = 52;
    plugin.prepare(request({ outgoingStopMs: 61800 }));
    await flush();
    fades[0]!.resolve();
    await flush();

    backend.clock = 110.7;
    expect(plugin.position()).toEqual({ item: items[0], position: 62000 });
  });

  it('emits position while the file sounds', async () => {
    const { plugin, player, backend, fades } = await setup();

    plugin.prepare(request());
    await flush();
    fades[0]!.resolve();
    await flush();
    backend.clock = 110.5;

    const first = await new Promise<unknown>((resolve) => {
      player.on(TransitionPlugin, 'position', resolve);
    });

    expect(first).toEqual({ item: items[0], position: 60500 });
  });

  it('cancels with not-ready when the file is not ready by the stop', async () => {
    const { plugin, backend, events } = await setup();

    backend.primeSecondary = vi.fn(() => {
      backend.clock = 111;

      return Promise.resolve();
    }) as any;

    plugin.prepare(request());
    await flush();

    expect(events).toEqual([['canceled', { reason: 'not-ready', position: 0 }]]);
    expect(backend.crossfade).not.toHaveBeenCalled();
  });

  it('cancels with load-failed on an undecodable file, without reading the mime', async () => {
    const { plugin, backend, events } = await setup();

    backend.loadSecondary = vi.fn(() => Promise.reject(new Error('MEDIA_ERR_SRC_NOT_SUPPORTED'))) as any;

    plugin.prepare(request());
    await flush();

    expect(backend.loadSecondary).toHaveBeenCalled();
    expect(events).toEqual([['canceled', { reason: 'load-failed', position: 0 }]]);
  });

  it('cancels on a 401/403 file and lets the normal crossfade run', async () => {
    const { plugin, backend, events, player, fades } = await setup();

    backend.loadSecondary = vi.fn((url: string) =>
      url.includes('transitions')
        ? Promise.reject(Object.assign(new Error('Forbidden'), { status: 403 }))
        : Promise.resolve()) as any;

    plugin.prepare(request());
    await flush();
    expect(events).toEqual([['canceled', { reason: 'load-failed', position: 0 }]]);

    const done = player.crossfadeTo(items[1]!, { duration: 5 });

    await flush();
    fades.at(-1)!.resolve();
    await done;
    expect(player.item()?.id).toBe('b');
  });

  it('blocks the automatic crossfade while a transition is planned', async () => {
    const { plugin, player, fades } = await setup();

    plugin.prepare(request());
    await flush();

    await player.crossfadeTo(items[1]!, { duration: 5 });

    expect(fades).toHaveLength(1);
    expect(player.item()?.id).toBe('a');
  });

  it('turns a skip during the file into a 30 ms cut to the next item at the matching position', async () => {
    const { plugin, backend, player, fades, events, itemEvents } = await setup();

    plugin.prepare(request());
    await flush();
    fades[0]!.resolve();
    await flush();

    backend.clock = 111.5;
    await player.next();
    await flush();

    expect(events.at(-1)).toEqual(['canceled', { reason: 'skip', position: 1500 }]);
    expect(backend.primeSecondary).toHaveBeenLastCalledWith(14500);
    expect(backend.crossfade).toHaveBeenLastCalledWith(30);

    fades.at(-1)!.resolve();
    await flush();

    expect(itemEvents).toEqual(['b']);
    expect(player.item()?.id).toBe('b');
  });

  it('seeks in the outgoing item during the first half of the file', async () => {
    const { plugin, backend, player, fades, events } = await setup();

    plugin.prepare(request());
    await flush();
    fades[0]!.resolve();
    await flush();

    backend.clock = 110.4;
    await player.time(30);
    await flush();

    expect(events.at(-1)).toEqual(['canceled', { reason: 'seek', position: 400 }]);
    expect(backend.primeSecondary).toHaveBeenLastCalledWith(30000);
    fades.at(-1)!.resolve();
    await flush();
    expect(player.item()?.id).toBe('a');
  });

  it('seeks in the next item during the second half of the file', async () => {
    const { plugin, backend, player, fades, events } = await setup();

    plugin.prepare(request());
    await flush();
    fades[0]!.resolve();
    await flush();

    backend.clock = 111.5;
    await player.time(30);
    await flush();

    expect(events.at(-1)).toEqual(['canceled', { reason: 'seek', position: 1500 }]);
    expect(backend.primeSecondary).toHaveBeenLastCalledWith(30000);
    fades.at(-1)!.resolve();
    await flush();
    expect(player.item()?.id).toBe('b');
  });

  it('cancels on pause during the file and leaves the listener paused on the item they hear', async () => {
    const { plugin, backend, player, fades, events } = await setup();

    plugin.prepare(request());
    await flush();
    fades[0]!.resolve();
    await flush();

    backend.clock = 111.5;
    await player.pause();
    await flush();
    fades.at(-1)!.resolve();
    await flush();

    expect(events.at(-1)).toEqual(['canceled', { reason: 'pause', position: 1500 }]);
    expect(player.item()?.id).toBe('b');
    expect(backend.pause).toHaveBeenCalled();
  });

  it('cancels when the queue changes so the next item is no longer nextItem', async () => {
    const { plugin, backend, player, events } = await setup();

    plugin.prepare(request());
    await flush();
    player.queueRemove('b');
    await flush();

    expect(events).toEqual([['canceled', { reason: 'queue-changed', position: 0 }]]);
    expect(backend.disposeSecondary).toHaveBeenCalled();
  });

  it('cancels at once when nextItem is not the following queue item', async () => {
    const { plugin, backend, events } = await setup();

    plugin.prepare(request({ nextItem: items[2]! }));
    await flush();

    expect(events).toEqual([['canceled', { reason: 'queue-changed', position: 0 }]]);
    expect(backend.loadSecondary).not.toHaveBeenCalled();
  });

  it('plays a stretch inside one item when nextItem is the playing item, whatever the queue', async () => {
    const { plugin, player, fades, events, itemEvents } = await setup();

    player.queueRemove('b');
    plugin.prepare(request({ nextItem: items[0]! }));
    await flush();
    fades[0]!.resolve();
    await flush();
    fades[1]!.resolve();
    await flush();

    expect(events.at(-1)).toEqual(['ended', { item: items[0], position: 15000 }]);
    expect(player.item()?.id).toBe('a');
    expect(itemEvents).toEqual(['a']);
  });

  it('cancels with repeat-one', async () => {
    const { plugin, player, backend, events } = await setup();

    await player.repeatState(RepeatState.ONE);
    plugin.prepare(request());
    await flush();

    expect(events).toEqual([['canceled', { reason: 'repeat-one', position: 0 }]]);
    expect(backend.loadSecondary).not.toHaveBeenCalled();
  });

  it('a newer prepare for the same outgoing item replaces the older', async () => {
    const { plugin, backend, fades, events } = await setup();

    plugin.prepare(request());
    await flush();
    plugin.prepare(request({ outgoingStopMs: 58000 }));
    await flush();

    expect(events).toEqual([['canceled', { reason: 'replaced', position: 0 }]]);
    expect(fades.at(-1)?.at).toBeCloseTo(108, 5);
    expect(backend.loadSecondary).toHaveBeenCalledTimes(2);
  });

  it('cuts back to the skip target during the transition file', async () => {
    const { plugin, backend, player, fades } = await setup();

    await player.time(50);
    plugin.prepare(request());
    await flush();
    fades[0]!.resolve();
    await flush();

    backend.clock = 110.4;
    await player.rewind(10);
    await flush();
    expect(backend.primeSecondary).toHaveBeenLastCalledWith(40000);
    fades.at(-1)!.resolve();
    await flush();
    expect(player.item()?.id).toBe('a');
  });

  // queue/cancel-advance
  it('seeking back cancels the scheduled transition and keeps the song', async () => {
    const { plugin, player, fades, events, backend, itemEvents } = await setup();

    plugin.prepare(request());
    await flush();

    await player.time(55);
    await flush();
    expect(events).toEqual([]);
    expect(fades.at(-1)?.at).toBeCloseTo(105, 5);

    await player.time(40);
    await flush();
    backend.clock = 120;

    for (const fade of fades) {
      fade.resolve();
    }

    await flush();
    expect(player.item()?.id).toBe('a');
    expect(itemEvents).toEqual([]);
    expect(events).toEqual([['canceled', { reason: 'seek', position: 0 }]]);
  });

  it('without a prepare, playback is exactly as today', async () => {
    const { player, fades, events, itemEvents } = await setup();

    const done = player.crossfadeTo(items[1]!, { duration: 5 });

    await flush();
    fades[0]!.resolve();
    await done;

    expect(itemEvents).toEqual(['b']);
    expect(events).toEqual([]);
  });
});
