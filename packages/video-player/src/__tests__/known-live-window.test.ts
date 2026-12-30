import { setImmediate } from 'node:timers/promises';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NMVideoPlayer } from '../index';
import { desktopUiPlugin } from '../plugins/desktop-ui';

let player: NMVideoPlayer;
let video: HTMLVideoElement;

beforeEach(async () => {
  document.body.innerHTML = '<style id="desktop-ui-styles"></style><div id="broadcast"></div>';
  player = new NMVideoPlayer('broadcast').setup({});
  video = player.backend().mediaElement();
  await player.addPlugin(desktopUiPlugin).ready();
  vi.spyOn(video, 'duration', 'get').mockReturnValue(Infinity);
  video.dispatchEvent(new Event('durationchange'));
  expect(player.live()).toBe(true);
});

afterEach(async () => {
  await player.dispose();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

function broadcast(time: number, ...ranges: [number, number][]): void {
  vi.spyOn(video, 'seekable', 'get').mockReturnValue({
    length: ranges.length,
    start: (index) => ranges[index]![0],
    end: (index) => ranges[index]![1],
  });

  video.currentTime = time;
  video.dispatchEvent(new Event('timeupdate'));
}

async function pressLive(): Promise<void> {
  const button = document.querySelector<HTMLElement>('.remaining-time');

  if (!button)
    throw new Error('Missing live control');

  button.click();
  await setImmediate();
}

// live/empty-window
it('reports no seekable times before the live window is known', () => {
  broadcast(150);
  expect(player.seekable().length).toBe(0);
});

// live/engine-window
it('exposes both ends of a live window far from zero', () => {
  broadcast(150, [100, 200]);
  const window = player.seekable();

  expect([window.length, window.start(0), window.end(0)]).toEqual([1, 100, 200]);
});

// live/disjoint-window
it('returns to the end of the last live range across a gap', async () => {
  broadcast(120, [100, 130], [160, 200]);
  await pressLive();

  expect(video.currentTime).toBe(200);
});

// live/skip-window
it('stops backward and forward skips at the live window limits', async () => {
  broadcast(150, [100, 200]);
  const destinations: number[] = [];

  player.on('seek', ({ time }) =>
    destinations.push(time));

  await player.rewind(70);
  await player.forward(150);

  expect(destinations).toEqual([100, 200]);
});

// live/no-dvr
it('blocks rewind but allows a return to live when only the edge is available', async () => {
  broadcast(195, [200, 200]);
  await player.rewind(10);
  const position = video.currentTime;

  await pressLive();

  expect([position, video.currentTime]).toEqual([195, 200]);
});

// live/resume
it('pressing live while paused catches up and resumes playback', async () => {
  broadcast(150, [100, 200]);
  expect(video.paused).toBe(true);
  await pressLive();

  expect(video.currentTime).toBe(200);
  expect(video.paused).toBe(false);
});

// live/no-repeat
it('pressing live at the edge leaves playback uninterrupted', async () => {
  broadcast(200, [100, 200]);
  await video.play();
  expect(video.paused).toBe(false);
  const interruptions: string[] = [];

  player.on('seek', () =>
    interruptions.push('seek'));

  player.on('pause', () =>
    interruptions.push('pause'));

  await pressLive();

  expect(video.paused).toBe(false);
  expect(interruptions).toEqual([]);
});
