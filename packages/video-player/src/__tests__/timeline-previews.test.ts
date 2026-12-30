import { browserPlatform, parseVtt, PlayState } from '@nomercy-entertainment/nomercy-player-core';
import { fakeEngine, mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { afterEach, expect, it, vi } from 'vitest';

import { NMVideoPlayer } from '../index';
import { DesktopUiPlugin, MediaSessionPlugin } from '../plugins';
import { nextChapter } from '../plugins/desktop-ui/helpers/chapters';
import { lookupCue, parseSpriteVtt } from '../plugins/desktop-ui/helpers/sprite';

const clip = { id: 'clip', url: 'https://example.com/film.mp4' };
const chapters = Array.from({ length: 6 }, (_value, index) => ({
  index,
  start: index * 10,
  end: (index + 1) * 10,
  title: `Scene ${index + 1}`,
}));

afterEach(() => {
  NMVideoPlayer._resetRegistry();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

async function timeline(duration = 100) {
  const player = new NMVideoPlayer(mount('timeline').id).setup({});

  player.addPlugin(DesktopUiPlugin);
  await player.ready();

  const video = player.backend().mediaElement();

  vi.spyOn(player, 'duration').mockReturnValue(duration);
  player.emit('duration', { duration });

  return { player, video };
}

function width(selector: string) {
  const bar = document.querySelector<HTMLElement>(selector);

  if (!bar)
    throw new Error(selector);

  return Number.parseFloat(bar.style.width);
}

function tick(player: NMVideoPlayer, time: number) {
  player.emit('time', {
    ...player.timeData(),
    time,
    position: time,
  });
}

// controls-1/buffered-updates
it('the buffer grows on download progress while playback stays paused', async () => {
  const { player, video } = await timeline(200);
  const buffer = vi.spyOn(player, 'buffered').mockReturnValue(40);

  player.emit('pause', {});
  video.dispatchEvent(new Event('progress'));
  expect(width('.slider-buffer')).toBe(20);

  buffer.mockReturnValue(150);
  video.dispatchEvent(new Event('progress'));
  expect(width('.slider-buffer')).toBe(75);
  expect(video.paused).toBe(true);
  expect(player.time()).toBe(0);
});

// controls-2/buffered-bar-wrong-scale
it('one percent of buffered video fills one percent of the bar', async () => {
  const { player } = await timeline(300);

  vi.spyOn(player, 'buffered').mockReturnValue(3);
  tick(player, 0);

  expect(width('.slider-buffer')).toBe(1);
});

// controls-1/target-moves-bar-at-once
it('the bar and clock show a seek target before another time update', async () => {
  const { player } = await timeline(200);

  tick(player, 20);
  expect(width('.slider-progress')).toBe(10);
  await player.time(90, { source: 'user' });

  expect.soft(width('.slider-progress')).toBe(45);
  expect(document.querySelector('.current-time')?.textContent).toBe('1:30');
});

// picture/live-duration-infinite
it('live progress advances relative to the finite seekable window', async () => {
  const { player } = await timeline(Number.POSITIVE_INFINITY);

  vi.spyOn(player, 'seekable').mockReturnValue({
    length: 1,
    start: () => 600,
    end: () => 660,
  });

  tick(player, 615);
  expect(width('.slider-progress')).toBe(25);
  tick(player, 645);
  expect(width('.slider-progress')).toBe(75);
});

// seek/full-on-end
it('the bar fills when the movie ends between clock reports', async () => {
  const { player } = await timeline();

  tick(player, 99.7);
  expect(width('.slider-progress')).toBeCloseTo(99.7);
  player.emit('ended');
  expect(width('.slider-progress')).toBe(100);
});

// picture/playhead-smooth, seek/jitter
it('the bar advances, ignores a late report and follows a short backward seek', async () => {
  const { player } = await timeline();

  const engine = fakeEngine(() => player.videoElement, false);

  try {
    player.queueAppend(clip);
    player.item(0, { autoplay: true });
    await vi.waitUntil(() => player.playState() === PlayState.PLAYING);
    vi.useFakeTimers();
    engine.tell({ engine: 'time', seconds: 20 });
    expect(width('.slider-progress')).toBe(20);
    vi.advanceTimersByTime(200);

    const advanced = width('.slider-progress');

    expect.soft(advanced).toBeCloseTo(20.2, 1);
    engine.tell({ engine: 'time', seconds: 20.05 });
    expect(width('.slider-progress')).toBeGreaterThanOrEqual(advanced);
    await player.time(19.9, { source: 'user' });
    expect(width('.slider-progress')).toBeCloseTo(19.9);
  } finally {
    vi.useRealTimers();
    await player.dispose();
    engine.remove();
  }
});

// controls-1/chapter-times-seconds
it('six chapters span one minute and Next stays inside that minute', async () => {
  const { player } = await timeline(60);

  vi.spyOn(player, 'chapters').mockReturnValue(chapters);
  player.emit('duration', { duration: 60 });

  const markers = document.querySelectorAll<HTMLElement>('.chapter-marker');

  expect(markers).toHaveLength(6);
  expect(Number.parseFloat(markers[3]?.style.left ?? '')).toBe(50);

  await player.time(42);
  nextChapter(player);
  await vi.waitUntil(() => player.time() !== 42);
  expect(player.time()).toBe(50);
  nextChapter(player);
  await Promise.resolve();
  expect(player.time()).toBe(50);
});

// line-start/chapters-run-together-cues
it('chapter cues remain separate without blank lines', () => {
  const text = [
    'WEBVTT',
    '',
    '00:00:00.000 --> 00:00:10.000',
    'Opening',
    '00:00:10.000 --> 00:00:30.000',
    'Story',
    '00:00:30.000 --> 00:01:00.000',
    'Credits',
  ].join('\n');
  const { cues } = parseVtt(text);

  expect(cues.map((cue) => [cue.start, cue.end, cue.payload])).toEqual([
    [0, 10, 'Opening'],
    [10, 30, 'Story'],
    [30, 60, 'Credits'],
  ]);
});

// line-start/seek-before-first-sprite-cue
it('thumbnailAt reads a sidecar without a UI and clears it on the next item', async () => {
  const text = 'WEBVTT\n\n00:00:02.500 --> 00:00:07.000\nscene.jpg#xywh=8,4,120,60\n';
  const player = new NMVideoPlayer(mount('preview').id).setup({
    fetch: async () => new Response(text),
  });

  await player.ready();
  expect(player.thumbnailAt(3)).toBeNull();
  player.emit('item', { item: { ...clip, previewSpriteUrl: 'https://example.com/grid.vtt' }, index: 0 });

  await vi.waitFor(() => expect(player.thumbnailAt(3)).toMatchObject({
    start: 2.5,
    end: 7,
    url: 'https://example.com/scene.jpg',
    x: 8,
    y: 4,
    width: 120,
    height: 60,
  }));

  player.emit('item', { item: { id: 'next' }, index: 1 });
  expect(player.thumbnailAt(3)).toBeNull();
  await player.dispose();
});

it('thumbnailAt ignores an old load that finishes after the current one', async () => {
  const finishes: Array<(ready: boolean) => void> = [];
  let sheet = 0;
  const player = new NMVideoPlayer(mount('late-preview').id).setup({
    thumbnailSource: () => {
      const x = ++sheet;

      return {
        load: () => new Promise<boolean>((resolve) => finishes.push(resolve)),
        lookup: () => ({
          spriteUrl: '/image.jpg',
          start: 0,
          end: 4,
          x,
          y: 1,
          w: 2,
          h: 3,
        }),
        unload: () => {},
      };
    },
  });

  await player.ready();
  player.emit('item', { item: clip, index: 0 });
  player.emit('item', { item: { id: 'later' }, index: 1 });
  finishes[1]?.(true);
  await Promise.resolve();
  finishes[0]?.(true);
  await Promise.resolve();
  expect(player.thumbnailAt(1)?.x).toBe(2);
  await player.dispose();
  expect(player.thumbnailAt(1)).toBeNull();
});

it('a seek before the first thumbnail uses the last sprite frame', () => {
  const text = [
    'WEBVTT',
    '',
    '00:00:05.000 --> 00:00:10.000',
    'preview.jpg#xywh=0,0,160,90',
    '',
    '00:00:10.000 --> 00:00:15.000',
    'preview.jpg#xywh=160,0,160,90',
  ].join('\n');
  const cues = parseSpriteVtt(text, 'https://example.com/frames.vtt');
  const sprite = { cues, spriteUrl: 'https://example.com/preview.jpg' };

  expect(lookupCue(sprite, 2)).toMatchObject({ start: 10, x: 160 });
  expect(lookupCue(sprite, 5)).toMatchObject({ start: 5, x: 0 });
});

// system-setup/chapters-without-constructor
it('plain chapters support navigation without browser constructors or navigator', async () => {
  vi.stubGlobal('ChapterInformation', undefined);
  vi.stubGlobal('ResizeObserver', undefined);
  vi.stubGlobal('navigator', undefined);

  const player = new NMVideoPlayer(mount('chapters').id);
  const engine = fakeEngine(() => player.videoElement, false);

  try {
    player.setup({
      platform: {
        ...browserPlatform,
        network: { ...browserPlatform.network, subscribe: () => vi.fn() },
      },
    });

    await player.ready();
    player.queueAppend({ ...clip, chapters });
    player.item(0);
    await vi.waitUntil(() => player.chapters().length > 0);

    const [opening] = player.chapters();

    expect(Object.getPrototypeOf(opening)).toBe(Object.prototype);
    expect(opening).toEqual(chapters[0]);
    nextChapter(player);
    await vi.waitUntil(() => player.time() > 0);
    expect(player.time()).toBe(10);
  } finally {
    await player.dispose();
    engine.remove();
  }
});

// system-setup/duration-published-when-known
it('the system seek bar gets the duration before the next playback tick', async () => {
  const positions: MediaPositionState[] = [];
  const mediaSession = {
    setActionHandler: vi.fn(),
    playbackState: 'none',
    setPositionState: (state: MediaPositionState) => positions.push(state),
  };

  vi.stubGlobal('navigator', {
    language: 'en',
    userAgent: navigator.userAgent,
    mediaSession,
  });

  const player = new NMVideoPlayer(mount('system').id).setup({});

  player.addPlugin(MediaSessionPlugin);
  await player.ready();

  const duration = vi.spyOn(player, 'duration').mockReturnValue(0);

  tick(player, 12);
  expect(positions).toEqual([]);
  duration.mockReturnValue(180);
  player.emit('duration', { duration: 180 });

  expect(positions).toEqual([{
    position: 12,
    duration: 180,
    playbackRate: 1,
  }]);
});

function slider(part: string) {
  const element = document.querySelector<HTMLElement>(`.slider-${part}`);

  if (!element)
    throw new Error(part);

  return element;
}

async function scrubber() {
  const timelineState = await timeline();
  const bar = slider('bar');
  const targets: number[] = [];

  vi.spyOn(bar, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 0, 200, 8));

  timelineState.player.on('seek', ({ time }) =>
    targets.push(time));

  function mouse(type: string, clientX: number, target: EventTarget = bar) {
    target.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX }));
  }

  function touch(type: string, clientX: number) {
    const event = new Event(type, { bubbles: true });
    const contacts = [{ clientX }];

    Object.assign(event, {
      touches: type === 'touchend'
        ? []
        : contacts,
      changedTouches: contacts,
    });

    bar.dispatchEvent(event);
  }

  return {
    ...timelineState,
    targets,
    mouse,
    touch,
  };
}

// seek/rail
it('pressing the middle of the bar seeks halfway through the movie', async () => {
  const { mouse, video } = await scrubber();

  mouse('mousedown', 110);
  mouse('mouseup', 110);
  mouse('click', 110);
  await vi.waitFor(() => expect(video.currentTime).toBe(50));
});

// seek/drag-end
it('releasing outside the bar seeks to the release position', async () => {
  const { mouse, video } = await scrubber();

  mouse('mousedown', 30);
  mouse('mousemove', 90);
  mouse('mouseup', 170, document);
  await vi.waitFor(() => expect(video.currentTime).toBe(80));
});

function finishInput() {
  return new Promise<void>((resolve) => setImmediate(resolve));
}

// seek/release-once
it('dragging seeks only once on release even when a click follows', async () => {
  const { mouse, targets, video } = await scrubber();

  mouse('mousedown', 30);
  mouse('mousemove', 70);
  mouse('mousemove', 150);
  await finishInput();
  expect(targets).toEqual([]);
  expect(video.currentTime).toBe(0);
  mouse('mouseup', 150);
  mouse('click', 150);
  await finishInput();
  expect(targets).toEqual([70]);
  expect(video.currentTime).toBe(70);
});

// seek/deferred
it('touch dragging waits for the finger to lift before moving playback', async () => {
  const { touch, video, targets } = await scrubber();

  touch('touchstart', 30);
  touch('touchmove', 90);
  await finishInput();
  expect(video.currentTime).toBe(0);
  expect(targets).toEqual([]);
  touch('touchend', 130);
  await vi.waitFor(() => expect(video.currentTime).toBe(60));
  expect(targets).toEqual([60]);
});

// seek/mobile-preview
it('the touch preview clock follows the finger while the film stays still', async () => {
  const { touch, video } = await scrubber();

  touch('touchstart', 30);
  touch('touchmove', 130);
  expect(slider('pop-text').textContent).toBe('1:00');
  touch('touchmove', 170);
  expect(slider('pop-text').textContent).toBe('1:20');
  expect(video.currentTime).toBe(0);
});

// seek/end-reset
it('opening another title dismisses the previous seek preview', async () => {
  const { mouse, player } = await scrubber();
  const preview = slider('pop');

  mouse('mousedown', 30);
  mouse('mousemove', 170);
  expect(preview.style.getPropertyValue('--visibility')).toBe('1');
  player.emit('item', { item: { id: 'next', url: 'https://example.com/next.mp4' }, index: 1 });
  expect(preview.style.getPropertyValue('--visibility')).toBe('0');
  expect(slider('bar').classList.contains('slider-scrubbing')).toBe(false);
});

async function pendingSeek() {
  const { player, video } = await timeline();

  vi.spyOn(video, 'duration', 'get').mockReturnValue(100);
  const seeking = vi.spyOn(video, 'seeking', 'get').mockReturnValue(false);
  const position = vi.spyOn(video, 'currentTime', 'get');

  player.on('seek', () => {
    seeking.mockReturnValue(true);
  });

  function report(seconds: number) {
    position.mockReturnValue(seconds);
    video.dispatchEvent(new Event('timeupdate'));
  }

  return { player, report };
}

// seek/old-tick
it('a stale clock tick cannot pull the scrubber back during a seek', async () => {
  const { player, report } = await pendingSeek();

  report(12);
  expect(width('.slider-progress')).toBe(12);
  await player.time(75);
  expect(width('.slider-progress')).toBe(75);
  report(12);
  expect(width('.slider-progress')).toBe(75);
});

// seek/latest-target
it('a late report from the first seek cannot reverse a newer jump', async () => {
  const { player, report } = await pendingSeek();

  await player.time(80);
  await player.time(25);
  expect(player.time()).toBe(25);
  report(80);
  expect(player.time()).toBe(25);
});
