import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NMMusicPlayer, RepeatState } from '../index';
import { makeFakeBackend } from './helpers/fakeTransitionBackend';

function song(id: string) {
  return {
    id,
    name: `Song ${id}`,
    url: `https://example.com/${id}.mp3`,
  };
}

const songs = ['a', 'b', 'c'].map(song);

let player: NMMusicPlayer;

beforeEach(() => {
  const mount = document.createElement('div');

  mount.id = 'songs';
  document.body.appendChild(mount);
  player = new NMMusicPlayer(mount.id);
});

afterEach(async () => {
  await player.dispose();
  document.body.replaceChildren();
});

async function setup() {
  const backend = makeFakeBackend();
  const started: string[] = [];
  let source = '';

  backend.length = 100;

  backend.load = async (url) => {
    source = String(url);
    backend.position = 0;
  };

  backend.play = async () => {
    started.push(source);
    backend.fire('playing');
  };

  player.setup({
    backendFactory: () => backend,
    shuffleStrategy: { order: (items) => [...items].reverse() },
    crossfadeEnabled: false,
  });

  await player.ready();
  player.queue(songs);

  return { backend, started };
}

async function shuffled() {
  const rig = await setup();

  await player.load(songs[0]!);
  await player.play();
  await player.time(32.75);
  player.queueShuffle();
  await new Promise<void>((resolve) => setImmediate(resolve));

  return rig;
}

// queue/shuffle-position
it('shuffling keeps the song playing at its exact position', async () => {
  const { backend, started } = await shuffled();

  expect(player.index()).toBe(2);
  expect(player.item()?.id).toBe('a');
  expect(player.time()).toBe(32.75);
  expect(backend.position).toBe(32.75);
  expect(player.playState()).toBe('playing');
  expect(started).toEqual([songs[0]?.url]);
});

// queue/remove-shuffled
it('removing the last shuffled song plays the last surviving song', async () => {
  const { started } = await shuffled();

  expect(player.index()).toBe(2);
  player.queueRemove('a');
  await vi.waitUntil(() => started.length === 2);
  expect(player.index()).toBe(1);
  expect(player.item()?.id).toBe('b');
  expect(player.playState()).toBe('playing');
  expect(started.at(-1)).toBe(songs[1]?.url);
});

// queue/shuffle-order
it('an edit keeps the next song in the custom shuffle order', async () => {
  const { started } = await setup();

  await player.load(songs[2]!);
  await player.play();
  player.queueShuffle();
  player.queueAppend(song('d'));
  await player.next();

  await vi.waitUntil(() => started.length === 2);
  expect(player.item()?.id).toBe('b');
  expect(started).toEqual([songs[2]?.url, songs[1]?.url]);
});

// start/idle-edit
it('editing the queue before setup opens no media', async () => {
  const events: string[] = [];

  for (const name of ['beforeLoad', 'mediaReady', 'itemFailed', 'play'] as const) {
    player.on(name, () =>
      events.push(name));
  }

  player.queue(songs);
  player.queueMove(2, 0);
  player.queueRemove('a');
  await new Promise<void>((resolve) => setImmediate(resolve));

  expect(player.queue().map((song) => song.id)).toEqual(['c', 'b']);
  expect(player.phase()).toBe('idle');
  expect(events).toEqual([]);
  expect(document.querySelector('audio')).toBeNull();
});

async function holdLoad() {
  const { backend, started } = await setup();
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });

  const load = backend.load;
  const opening = new Promise<void>((resolve) => {
    backend.load = async (url) => {
      resolve();
      await pending;
      await load(url);
    };
  });

  player.queue([songs[0]!]);
  player.item(0);
  await opening;

  return { started, release };
}

async function finishLoad(release: () => void) {
  release();
  await new Promise<void>((resolve) => setImmediate(resolve));
}

// queue/clear-loading
it('stop and clear prevent playback when preparation finishes late', async () => {
  const { started, release } = await holdLoad();

  await player.stop();
  player.queueClear();
  await finishLoad(release);

  expect(started).toEqual([]);
  expect(player.item()).toBeUndefined();
  expect(player.playState()).toBe('stopped');
});

// queue/remove-loop
it('removing the only repeating song cancels its pending start', async () => {
  const { started, release } = await holdLoad();

  await player.repeatState(RepeatState.ONE);
  player.queueRemove('a');
  await finishLoad(release);

  expect(started).toEqual([]);
  expect(player.item()).toBeUndefined();
  expect(player.playState()).toBe('stopped');
});

// start/cancel-pending
it('pausing during autoplay prevents a late start', async () => {
  const { started, release } = await holdLoad();

  await player.pause();
  await finishLoad(release);

  expect(started).toEqual([]);
  expect(player.playState()).toBe('paused');
});
