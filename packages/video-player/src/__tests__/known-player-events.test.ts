import { createCueList, CueTracker, RepeatState } from '@nomercy-entertainment/nomercy-player-core';
import { fakeEngine, mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { expect, it, onTestFinished, vi } from 'vitest';
import { NMVideoPlayer } from '../index';

const opening = { id: 'opening', url: 'https://example.com/opening.mp4' };
const ending = { id: 'ending', url: 'https://example.com/ending.mp4' };

async function screen(hold = false, transformUrl = async (url: string) => url) {
  const view = mount('events');
  const player = new NMVideoPlayer(view.id);
  const engine = fakeEngine(() => player.videoElement, hold);

  onTestFinished(async () => {
    await player.dispose();
    engine.remove();
    view.remove();
    vi.useRealTimers();
  });

  player.setup({ language: 'en', auth: { transformUrl } });
  await player.ready();
  player.queue([{ ...opening, title: 'Opening' }, ending]);

  return { player, engine };
}

// events-and-options/config-copy
it('editing a returned description leaves the active title unchanged', async () => {
  const { player } = await screen();
  const description = player.item();

  if (!description)
    throw new Error('Missing opening title');

  description.title = 'Edited';

  expect(player.item()?.title).toBe('Opening');
});

// events-and-options/locale-once
it('setting the current language again announces no change', async () => {
  const { player } = await screen();
  const languages: string[] = [];

  player.on('language', ({ lang }) =>
    languages.push(lang));

  await player.language('nl');
  await player.language(player.language());

  expect(languages).toEqual(['nl']);
});

// events-and-options/nested-order
it('an event raised inside a listener reaches observers after the original', async () => {
  const { player } = await screen();
  const heard: number[] = [];

  player.on('volume', ({ level }) => {
    if (level === 0.4) {
      player.emit('volume', { level: 0.8 });
    }
  });

  player.on('volume', ({ level }) =>
    heard.push(level));

  player.emit('volume', { level: 0.4 });

  expect(heard).toEqual([0.4, 0.8]);
});

// events-and-options/closed-listeners
it('release stops delivery immediately and keeps new listeners off the bus', async () => {
  const { player } = await screen();
  const heard: number[] = [];

  function record({ level }: { level: number }) {
    heard.push(level);
  }

  player.on('volume', record);
  player.emit('volume', { level: 0.2 });
  const closing = player.dispose();

  player.emit('volume', { level: 0.4 });
  await closing;
  player.on('volume', record);
  player.emit('volume', { level: 0.6 });

  expect.soft(heard).toEqual([0.2]);
  expect(player.hasListeners('volume')).toBe(false);
});

// events-and-options/skipped-region
it('crossing a whole cue between clock updates reports its start and end', async () => {
  const { player, engine } = await screen();
  const cue = {
    start: 5,
    end: 5.1,
    payload: 'bell',
  };
  const tracker = new CueTracker(createCueList([cue]));
  const heard: string[] = [];

  onTestFinished(() => tracker.dispose());
  await player.play();
  tracker.attach(player);

  tracker.on('enter', ({ payload }) =>
    heard.push(`start ${payload}`));

  tracker.on('exit', ({ payload }) =>
    heard.push(`end ${payload}`));

  engine.tell({ engine: 'time', seconds: 4.9 });
  engine.tell({ engine: 'time', seconds: 5.2 });

  expect(heard).toEqual(['start bell', 'end bell']);
});

// events-and-options/transition
it('only a seek into another title announces a new item', async () => {
  const { player } = await screen();
  const titles: string[] = [];

  await player.play();

  player.on('item', ({ item }) =>
    titles.push(String(item?.id)));

  await player.time(8);
  expect(titles).toEqual([]);
  const ready = new Promise<void>((resolve) => {
    player.once('mediaReady', resolve);
  });

  player.item(ending.id, { startAt: 4 });
  await ready;

  expect(titles).toEqual([ending.id]);
  expect(player.videoElement?.currentTime).toBe(4);
  expect(player.time()).toBe(4);
});

// events-and-options/repeat-transition
it('repeating the same title announces a fresh playback cycle', async () => {
  const { player } = await screen();
  const cycles: string[] = [];

  await player.play();
  await player.repeatState(RepeatState.ONE);

  player.on('mediaReady', () =>
    cycles.push(String(player.item()?.id)));

  await player.next({ source: 'auto-advance' });

  expect(cycles).toEqual([opening.id]);
});

// events-and-options/load-order
it('the app hears loading begin before the first progress update', async () => {
  const { player, engine } = await screen();
  const heard: string[] = [];

  player.on('beforeLoad', () =>
    heard.push('loading'));

  player.on('progress', () =>
    heard.push('progress'));

  await player.play();
  engine.tell({ engine: 'time', seconds: 1 });

  expect(heard).toEqual(['loading', 'progress']);
});

// events-and-options/first-frame
it('metadata is ready before the first frame is announced', async () => {
  const { player } = await screen();
  const heard: string[] = [];

  player.on('mediaReady', () =>
    heard.push('metadata'));

  player.on('firstFrame', () =>
    heard.push('frame'));

  await player.play();

  expect(heard).toEqual(['metadata', 'frame']);
});

// events-and-options/play-state
it('play and pause listeners already see the matching state', async () => {
  const { player } = await screen();
  const heard: string[] = [];

  player.on('play', () =>
    heard.push(`play ${player.playState()}`));

  player.on('pause', () =>
    heard.push(`pause ${player.playState()}`));

  await player.play();
  await player.pause();

  expect(heard).toEqual(['play playing', 'pause paused']);
});

async function waitingForSource() {
  const { player, engine } = await screen(true);
  const request = player.play();
  const outcomes: PromiseSettledResult<void>[] = [];
  const settled = Promise.allSettled([request]).then((results) => outcomes.push(...results));

  await vi.waitUntil(() => engine.opened.includes(opening.url));
  const video = player.backend().mediaElement();

  return {
    player,
    engine,
    video,
    settled,
    outcomes,
  };
}

// lifetime/pending-open
it('disposal settles play even if the source never responds', async () => {
  const { player, settled, outcomes } = await waitingForSource();

  expect(outcomes).toEqual([]);
  await player.dispose();
  await settled;

  expect(outcomes).toHaveLength(1);
  expect(player.phase()).toBe('disposed');
});

// lifetime/early-close
it('closing during startup leaves playback stopped and requests no more media', async () => {
  const { player, video, engine, settled } = await waitingForSource();

  const requests = [...engine.asked];

  vi.useFakeTimers();
  await player.dispose();
  engine.tell({ engine: 'ready' });
  await vi.advanceTimersByTimeAsync(150_000);
  await settled;

  expect(video.paused).toBe(true);
  expect(video.getAttribute('src')).toBeNull();
  expect(engine.opened).toEqual([opening.url]);
  expect(engine.asked).toEqual(requests);
});

// lifetime/late-callback
it('a late address for an old request cannot replace the current video', async () => {
  const answers: Array<(url: string) => void> = [];
  const { player, engine } = await screen(false, async (url) => {
    if (url !== opening.url)
      return url;

    return new Promise<string>((resolve) => answers.push(resolve));
  });
  const previous = player.load(opening);
  const answer = await vi.waitUntil(() => answers.at(0));

  await player.load(ending);
  expect(player.videoElement?.src).toBe(ending.url);
  answer(opening.url);
  await previous;

  expect(player.videoElement?.src).toBe(ending.url);
  expect(player.item()?.id).toBe(ending.id);
  expect(engine.opened).toEqual([ending.url]);
});

// lifetime/late-seek
it('detaching before metadata cancels the pending seek on a reused video', async () => {
  const { player, engine } = await screen(true);
  const backend = player.backend();
  const video = backend.mediaElement();
  const loading = backend.load(opening.url, { startTime: 29 });

  await vi.waitUntil(() => engine.opened.includes(opening.url));
  expect(video.currentTime).toBe(0);
  backend.unload();
  video.src = ending.url;
  engine.metadata(video);
  await loading;

  expect(video.currentTime).toBe(0);
  expect(video.src).toBe(ending.url);
});

// lifetime/late-position
it('a saved start position cannot move the video after disposal', async () => {
  const { player, engine } = await screen(true);
  const loading = player.load(opening, { startAt: 37 });

  await vi.waitUntil(() => engine.opened.includes(opening.url));
  const video = player.backend().mediaElement();

  expect(video.currentTime).toBe(0);
  await player.dispose();
  engine.tell({ engine: 'ready' });
  await loading;

  expect(video.currentTime).toBe(0);
});
