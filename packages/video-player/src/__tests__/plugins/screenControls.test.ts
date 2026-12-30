import type { DesktopUiOptions } from '../../plugins/desktop-ui';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NMVideoPlayer } from '../../index';
import { DesktopUiPlugin } from '../../plugins/desktop-ui';
import { KeyHandlerPlugin } from '../../plugins/key-handler';
import { TouchZonesPlugin } from '../../plugins/touch-zones';

let container: HTMLDivElement;
let player: NMVideoPlayer;

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class {
    constructor(private readonly resize: (entries: { contentRect: { width: number } }[]) => void) {}

    observe(): void {
      this.resize([{ contentRect: { width: 1440 } }]);
    }

    disconnect = vi.fn();
    unobserve = vi.fn();
  });

  container = document.createElement('div');
  container.id = 'screen';
  container.className = 'nomercyplayer';
  document.body.append(container);
});

afterEach(() => {
  player.dispose();
  container.remove();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function mount(options: DesktopUiOptions = {}, zones = false): Promise<void> {
  player = new NMVideoPlayer(container.id).setup({});
  player.addPlugin(DesktopUiPlugin, options);
  player.addPlugin(KeyHandlerPlugin, { cooldownMs: 0 });

  if (zones) {
    player.addPlugin(TouchZonesPlugin, { volumeZones: true });
  }

  await player.ready();
}

function button(id: string): HTMLButtonElement {
  const element = container.querySelector(`#${id}`);

  if (!(element instanceof HTMLButtonElement))
    throw new TypeError(`Missing button ${id}`);

  return element;
}

function press(target: EventTarget, key: string): boolean {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
  });

  target.dispatchEvent(event);

  return event.defaultPrevented;
}

it.each([true, false])('N020 keeps controls in order with a supplied video %s', async (supplied) => {
  const first = document.createElement('button');
  const second = document.createElement('button');

  container.append(first, second);

  if (supplied) {
    container.append(document.createElement('video'));
  }

  await mount();

  expect(container.firstChild).toBe(player.videoElement);
  expect(first.previousSibling).toBe(player.videoElement);
  expect(second.previousSibling).toBe(first);
});

it('N022 mounts the video before controls first run', async () => {
  let mounted: Element | null = null;

  class Controls extends DesktopUiPlugin {
    override use(): void {
      mounted = this.player.container.querySelector('video');
      super.use();
    }
  }

  player = new NMVideoPlayer(container.id).setup({});
  await player.addPlugin(Controls).ready();

  expect(mounted).toBeInstanceOf(HTMLVideoElement);
  expect(mounted).toBe(player.videoElement);
});

it.each(['Escape', 'BrowserBack', 'Enter', 'tap'])('N035 closes a trailer once by %s and restores focus', async (key) => {
  const opener = document.createElement('button');
  const dialog = document.createElement('dialog');

  document.body.prepend(opener);
  document.body.append(dialog);
  dialog.append(container);
  dialog.show();
  opener.focus();
  await mount({ kind: 'trailer' });

  const close = button('close-btn');
  const events: string[] = [];

  player.on('close', () =>
    events.push('close'));

  player.on('back', () =>
    events.push('back'));

  expect(close.hidden).toBe(false);
  expect(document.activeElement).toBe(close);

  if (key === 'tap') {
    close.click();
  } else {
    expect(press(close, key)).toBe(true);
  }

  expect(events).toEqual(['close']);
  expect(dialog.open).toBe(false);
  expect(document.activeElement).toBe(opener);
  opener.remove();
  dialog.remove();
});

it('N130 N284 keeps a shared film on transport even with tracks and a queue', async () => {
  await mount({
    kind: 'share',
    buttons: {
      playlist: true,
      audio: true,
      subtitles: true,
      settings: true,
    },
  });

  const actions: string[] = [];
  const tracks = [{ language: 'en' }, { language: 'nl' }];

  Object.assign(player, {
    audioTracks: () => tracks,
    subtitles: () => tracks,
    queue: () => tracks,
    queueLength: () => tracks.length,
    next: () => actions.push('next'),
    previous: () => actions.push('previous'),
    togglePlayback: () => actions.push('play'),
  });

  player.emit('chapters', { chapters: [] });

  for (const id of ['playlist', 'audio', 'subtitles', 'settings', 'previous', 'next']) {
    expect(button(id).hidden).toBe(true);
  }

  for (const key of ['n', 'p', 'MediaTrackNext', 'MediaTrackPrevious', ' ']) {
    press(document, key);
  }

  press(container, '?');
  expect(container.querySelector('.keybinds-dialog-visible')).toBeNull();
  button('playlist').click();
  expect(container.querySelector('.menu-frame.open')).toBeNull();
  expect(actions).toEqual(['play']);
});

it.each([false, true])('N258 dismisses the menu before a picture tap with zones %s', async (zones) => {
  await mount({}, zones);
  vi.useFakeTimers();
  let playing = true;

  Object.assign(player, { togglePlayback: () => { playing = !playing; } });
  button('settings').click();
  const frame = container.querySelector('.menu-frame');

  expect(frame?.classList.contains('open')).toBe(true);
  const target = zones
    ? container.querySelectorAll<HTMLElement>('.nm-touch-box')[1]
    : player.videoElement;

  target?.click();
  await vi.advanceTimersByTimeAsync(500);
  expect(frame?.classList.contains('open')).toBe(false);
  expect(playing).toBe(true);
});

it('N258 consumes the center button tap while dismissing the menu', async () => {
  await mount();
  const actions: string[] = [];

  Object.assign(player, {
    play: () => actions.push('play'),
    togglePlayback: () => actions.push('pause'),
  });

  button('settings').click();
  button('center-btn').click();
  expect(container.querySelector('.menu-frame.open')).toBeNull();
  expect(actions).toEqual([]);
});

it('N333 shows both chapter controls and seeks to adjacent starts', async () => {
  await mount();
  const previous = button('chapter-back');
  const next = button('chapter-forward');

  expect(previous.hidden).toBe(true);
  expect(next.hidden).toBe(true);
  const chapters = [0, 10, 20].map((start, index) => ({
    start,
    index,
    end: start + 10,
    title: String(index),
  }));
  const seeks: number[] = [];

  Object.assign(player, {
    chapters: () => chapters,
    duration: () => 30,
    time: (seconds?: number) =>
      seconds === undefined
        ? 11
        : seeks.push(seconds),
  });

  player.emit('chapters', { chapters });
  expect(previous.hidden).toBe(false);
  expect(next.hidden).toBe(false);
  previous.click();
  next.click();
  expect(seeks).toEqual([0, 20]);
});

it('N122 N344 blocks stray taps until the accessible unlock action', async () => {
  await mount({ formFactor: 'phone' });
  let playing = true;

  Object.assign(player, { togglePlayback: () => { playing = !playing; } });
  const lock = button('touch-lock');

  lock.click();
  expect(lock.getAttribute('aria-pressed')).toBe('true');
  expect(lock.textContent).toBe('Unlock');
  player.videoElement?.click();
  button('playback').click();
  button('settings').click();
  expect(playing).toBe(true);
  expect(container.querySelector('.menu-frame.open')).toBeNull();
  lock.click();
  expect(lock.getAttribute('aria-pressed')).toBe('false');
  player.videoElement?.click();
  expect(playing).toBe(false);
});

it('N290 moves between both ending actions without seeking', async () => {
  await mount({ credits: () => ({ start: 10, end: 20 }) });
  const actions: string[] = [];

  Object.assign(player, {
    peekNext: () => ({ id: 'next' }),
    forward: () => actions.push('forward'),
    rewind: () => actions.push('rewind'),
    next: () => actions.push('next'),
    time: (seconds?: number) =>
      seconds === undefined
        ? 12
        : actions.push(String(seconds)),
  });

  player.emit('chapters', { chapters: [] });
  const skip = button('skip-credits');
  const next = button('next-episode');

  expect(skip.hidden).toBe(false);
  expect(next.hidden).toBe(false);
  skip.focus();
  expect(press(skip, 'ArrowRight')).toBe(true);
  expect(document.activeElement).toBe(next);
  expect(press(next, 'ArrowLeft')).toBe(true);
  expect(document.activeElement).toBe(skip);
  skip.click();
  next.click();
  expect(actions).toEqual(['20', 'next']);
});

it.each(['phone', 'tablet'] as const)('N287 N334 routes swipes and center taps on %s', async (formFactor) => {
  await mount({ formFactor }, true);
  vi.useFakeTimers();
  const actions: string[] = [];

  Object.assign(player, {
    forward: () => actions.push('forward'),
    rewind: () => actions.push('rewind'),
    togglePlayback: () => actions.push('play'),
    toggleFullscreen: () => actions.push('fullscreen'),
  });

  const center = container.querySelectorAll<HTMLElement>('.nm-touch-box')[1];

  if (!center)
    throw new Error('Missing center zone');

  for (const distance of [80, -80]) {
    const pointer = { pointerType: 'touch', bubbles: true };

    center.dispatchEvent(new PointerEvent('pointerdown', { ...pointer, clientX: 100 }));
    center.dispatchEvent(new PointerEvent('pointerup', { ...pointer, clientX: 100 + distance }));
    center.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  }

  center.click();
  await vi.advanceTimersByTimeAsync(500);
  center.click();
  await vi.advanceTimersByTimeAsync(50);
  center.click();
  expect(actions).toEqual(['forward', 'rewind', 'play', 'fullscreen']);
});

it('N271 cycles once per key and consumes repeated page keys', async () => {
  const steps: number[] = [];

  player = new NMVideoPlayer(container.id).setup({});

  await player.addPlugin(KeyHandlerPlugin, {
    cycleVisualizer: (step: number) => steps.push(step),
  }).ready();

  expect(press(document, 'PageDown')).toBe(true);
  expect(press(document, 'PageUp')).toBe(true);
  expect(steps).toEqual([1, -1]);
});
