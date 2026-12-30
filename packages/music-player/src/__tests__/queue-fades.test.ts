import { afterEach, expect, it, vi } from 'vitest';
import { NMMusicPlayer, PlayState, RepeatState } from '../index';
import { AutoAdvancePlugin } from '../plugins/auto-advance';
import { MediaSessionPlugin } from '../plugins/media-session';
import { makeFakeBackend } from './helpers/fakeTransitionBackend';

function song(id: string) {
  return {
    id,
    name: id,
    url: `http://localhost/${id}.mp3`,
    image: `http://localhost/${id}.jpg`,
  };
}

const first = song('first');
const second = song('second');
const third = song('third');
const songs = [first, second, third];
const duration = 30;
const boundary = duration - 3;

function setup(playlist = songs) {
  vi.stubGlobal('fetch', async () =>
    new Response(''));

  const container = document.createElement('div');
  const backend = makeFakeBackend();
  const prepared: string[] = [];

  container.id = 'queue-fades';
  document.body.append(container);
  backend.length = duration;

  backend.loadSecondary = async (url) => {
    prepared.push(url);
  };

  const player = new NMMusicPlayer(container.id).setup({
    playlist,
    backendFactory: () => backend,
    crossfadeLeadSeconds: 3,
  });

  function tick(position: number) {
    backend.position = position;
    backend.fire('durationchange');
    backend.fire('timeupdate');
  }

  return {
    player,
    backend,
    prepared,
    tick,
  };
}

let active: ReturnType<typeof setup> | undefined;

function start(playlist = songs) {
  active = setup(playlist);

  return active;
}

afterEach(async () => {
  await active?.player.dispose();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function playing() {
  const rig = start();

  await rig.player.ready();
  await rig.player.play();
  rig.backend.fire('play');

  return rig;
}

async function holdFade() {
  const rig = await playing();
  const releases: Array<() => void> = [];

  rig.backend.crossfade = () => new Promise<void>((resolve) => {
    releases.push(resolve);
  });

  const fade = rig.player.crossfadeTo(second, { source: 'auto-advance', duration: 3 });

  await vi.waitFor(() => expect(releases).toHaveLength(1));

  async function finish() {
    releases[0]?.();
    await fade;
  }

  return { ...rig, finish };
}

// sound-queue/queue-inline-list-never-queued
it('Play starts the first inline song', async () => {
  const { player, backend } = start();
  const audible: string[] = [];
  let source = '';

  backend.load = async (url) => {
    source = String(url);
  };

  backend.play = async () => {
    audible.push(source);
    backend.fire('play');
  };

  await player.ready();
  await player.play();

  expect(player.item()?.id).toBe(first.id);
  expect(audible).toEqual([first.url]);
  expect(player.playState()).toBe(PlayState.PLAYING);
});

// sound-queue/queue-inline-list-overwrites-consumer
it('setup preserves the queue supplied by the app before ready', async () => {
  const { player } = start([first]);

  player.queue([third, second]);
  await player.ready();

  expect(player.queue().map((item) => item.id)).toEqual([third.id, second.id]);
  expect(player.item()?.id).toBe(third.id);
});

// system-setup/crossfade-end-still-playing
it('the outgoing pause and end leave the incoming song playing', async () => {
  const { backend, player, finish } = await holdFade();
  const interruptions: string[] = [];

  player.on('pause', () =>
    interruptions.push('pause'));

  player.on('ended', () =>
    interruptions.push('ended'));

  backend.position = backend.length;
  backend.fire('pause');
  backend.fire('ended');
  await finish();

  expect(interruptions).toEqual([]);
  expect(player.playState()).toBe(PlayState.PLAYING);
  expect(player.item()?.id).toBe(second.id);
});

// sound-queue/fade-armed-target-blocks-other-track
it('a direct selection replaces the automatic fade target', async () => {
  const { player, finish } = await holdFade();
  const completed: string[] = [];

  player.on('crossfadeComplete', ({ item }) =>
    completed.push(String(item.id)));

  await player.item(third);
  await finish();

  expect(player.item()?.id).toBe(third.id);
  expect(completed).toEqual([]);
});

// sound-queue/fade-volume-change-blocked
it('volume changes reach the engine during a fade', async () => {
  const { backend, player, finish } = await holdFade();
  const levels: number[] = [];

  backend.volume = (level?: number) => {
    if (level !== undefined) {
      levels.push(level);
    }

    return levels.at(-1) ?? 1;
  };

  await player.volume(32);

  expect(levels.at(-1)).toBeCloseTo(0.32);
  await finish();
  expect(player.volume()).toBe(32);
});

// sound-queue/fade-length-wrong-unit
it('a three second fade announces 3000 milliseconds to listeners', async () => {
  const { player } = await playing();
  const lengths: number[] = [];

  player.on('crossfadeStart', (event) =>
    lengths.push(event.duration));

  await player.crossfadeTo(second, { duration: 3 });

  expect(lengths).toEqual([3000]);
});

// sound-queue/fade-boundary-late-wrong-cursor
it('an edited queue fades on time and follows both incoming songs', async () => {
  const { player, tick, prepared } = await playing();

  player.queueMove(2, 1);
  tick(boundary - 1);
  expect(player.isTransitioning()).toBe(false);
  tick(boundary);
  await vi.waitFor(() => expect(player.item()?.id).toBe(third.id));
  tick(1);
  expect(player.time()).toBe(1);
  tick(boundary);
  await vi.waitFor(() => expect(player.item()?.id).toBe(second.id));
  expect(prepared).toEqual([third.url, second.url]);
});

// sound-queue/fade-lost-after-user-action
it('pause, seek, repeat and queue edits leave the next fade armed', async () => {
  const { player, tick, prepared } = await playing();

  await player.pause();
  await player.time(10);
  await player.repeatState(RepeatState.ALL);
  player.queueRemove(second.id);
  await player.play();
  tick(boundary);

  await vi.waitFor(() => expect(player.item()?.id).toBe(third.id));
  expect(prepared).toContain(third.url);
});

// sound-queue/seek-back-clears-failed-fade
it('a seek back lets a failed fade retry at the next boundary', async () => {
  const { player, backend, tick, prepared } = await playing();

  vi.mocked(backend.crossfade).mockRejectedValueOnce(new Error('decoder busy'));
  tick(boundary);
  await vi.waitFor(() => expect(prepared).toEqual([second.url]));
  expect(player.item()?.id).toBe(first.id);
  await player.time(5);
  tick(5);
  tick(boundary);

  await vi.waitFor(() => expect(player.item()?.id).toBe(second.id));
});

// sound-queue/queue-next-pick-drawn-again
it('prepareNext primes one silent next song and keeps the current cursor', async () => {
  const { player, prepared } = start();

  player.addPlugin(AutoAdvancePlugin, { prepareNext: true });
  await player.ready();
  player.emit('itemEndingSoon', { item: first, remaining: 5 });
  await vi.waitFor(() => expect(prepared).toEqual([second.url]));
  expect(player.item()?.id).toBe(first.id);
});

it('smart shuffle advances to the song it prepared', async () => {
  const { player, prepared } = start();
  const picks = [2, 1];

  player.addPlugin(AutoAdvancePlugin, {
    generator: {
      id: 'scripted-shuffle',
      next: () => picks.shift(),
      previous: () => undefined,
    },
  });

  await player.ready();

  const advance = player.getPlugin(AutoAdvancePlugin);

  await advance?.preloadNext();
  expect(prepared).toEqual([third.url]);
  await advance?.advance();
  await vi.waitFor(() => expect(player.item()?.id).toBe(third.id));
});

// sound-queue/fade-preload-races-plugin
const zeroFade = it.each([{ crossfadeDuration: 0 }, {}]);

zeroFade('zero fade prepares one copy and keeps the current song playing', async (options) => {
  const { player, prepared, backend } = start();
  const finished: string[] = [];

  player.addPlugin(AutoAdvancePlugin, {
    crossfade: true,
    ...options,
    preloadNextOnEnding: true,
  });

  await player.ready();
  await player.play();
  backend.fire('play');

  player.getPlugin(AutoAdvancePlugin)?.addPreloadHandler(() => {
    finished.push('ready');
  });

  player.emit('itemEndingSoon', { item: first, remaining: 5 });
  await vi.waitFor(() => expect(finished).toEqual(['ready']));

  expect.soft(prepared).toEqual([second.url]);
  expect.soft(player.item()?.id).toBe(first.id);
  expect(player.playState()).toBe(PlayState.PLAYING);

  backend.fire('ended');
  await vi.waitFor(() => expect(player.item()?.id).toBe(second.id));
  expect(prepared).toEqual([second.url]);
});

// sound-queue/fade-song-info-late
it('the audible incoming song already has its title and cover', async () => {
  const session = { setActionHandler: vi.fn(), setPositionState: vi.fn() };

  vi.stubGlobal('navigator', { mediaSession: session });

  const { player, backend } = start();
  const visible: string[] = [];

  player.addPlugin(MediaSessionPlugin);
  await player.ready();

  const media = player.getPlugin(MediaSessionPlugin);

  await vi.waitFor(() => expect(media?.metadata()?.title).toBe(first.name));

  backend.crossfade = async () => {
    const metadata = media?.metadata();

    visible.push(String(metadata?.title), String(metadata?.artwork?.[0]?.src));
  };

  await player.crossfadeTo(second);

  expect(visible).toEqual([second.name, second.image]);
});
