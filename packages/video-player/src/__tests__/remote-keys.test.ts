import { PlayState } from '@nomercy-entertainment/nomercy-player-core';
import { fakeEngine, mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { afterEach, expect, it, vi } from 'vitest';

import { NMVideoPlayer } from '../index';
import { DesktopUiPlugin, KeyHandlerPlugin, TvKeyHandlerPlugin } from '../plugins';

const idle = 4000;

async function keyboard(tv = false) {
  const player = new NMVideoPlayer(mount('keyboard').id).setup({});

  player.addPlugin(DesktopUiPlugin, { inactivityMs: idle });

  if (tv) {
    player.addPlugin(TvKeyHandlerPlugin, {
      cooldownMs: 0,
      bindings: { Enter: () => player.toggleMute() },
    });
  } else {
    player.addPlugin(KeyHandlerPlugin, { cooldownMs: 0 });
  }

  await player.ready();

  return player;
}

afterEach(() => {
  NMVideoPlayer._resetRegistry();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

function keyEvent(key: string, type = 'keydown') {
  return new KeyboardEvent(type, {
    bubbles: true,
    cancelable: true,
    shiftKey: key === '?',
    key,
  });
}

function press(target: EventTarget, key: string) {
  target.dispatchEvent(keyEvent(key));
  target.dispatchEvent(keyEvent(key, 'keyup'));
}

function settings(player: NMVideoPlayer) {
  const button = player.container.querySelector<HTMLButtonElement>('#settings');

  if (!button)
    throw new Error('Missing settings button');

  return button;
}

async function withMovie(check: (player: NMVideoPlayer) => Promise<void>) {
  const player = await keyboard();
  const engine = fakeEngine(() => player.videoElement, false);

  try {
    player.queueAppend({ id: 'clip', url: 'https://example.com/clip.mp4' });
    await check(player);
  } finally {
    await player.dispose();
    engine.remove();
  }
}

// system-media/idle-toggle
it('the play key opens the queued movie and starts it from idle', async () => {
  await withMovie(async (player) => {
    expect(player.playState()).not.toBe(PlayState.PLAYING);
    press(document, 'MediaPlay');
    await vi.waitFor(() => expect(player.videoElement?.paused).toBe(false));
    expect(player.playState()).toBe(PlayState.PLAYING);
    expect(player.item()?.id).toBe('clip');
  });
});

// access-and-input/held-key
it('holding the toggle leaves playback paused after the first press', async () => {
  await withMovie(async (player) => {
    player.item(0, { autoplay: true });
    await vi.waitUntil(() => player.playState() === PlayState.PLAYING);
    document.dispatchEvent(keyEvent(' '));
    await vi.waitUntil(() => player.playState() === PlayState.PAUSED);

    const changes: string[] = [];

    player.on('beforePlay', () =>
      changes.push('play'));

    document.dispatchEvent(new KeyboardEvent('keydown', {
      bubbles: true,
      key: ' ',
      repeat: true,
    }));

    document.dispatchEvent(keyEvent(' ', 'keyup'));

    expect(changes).toEqual([]);
    expect(player.videoElement?.paused).toBe(true);
  });
});

// access-and-input/announce-once
it('repeating a volume report produces only one live announcement', async () => {
  const player = await keyboard();

  player.on('volume', ({ level }) =>
    player.announce(`Volume ${level}%`));

  player.emit('volume', { level: 50 });
  player.emit('volume', { level: 50 });

  const statuses = player.container.querySelectorAll('[aria-live]');

  expect(Array.from(statuses, (node) => node.textContent)).toEqual(['Volume 50%']);
});

// access-and-input/stale-speech
it('an announcement for the old movie leaves the live region on a title change', async () => {
  await withMovie(async (player) => {
    player.item(0, { autoplay: true });
    await vi.waitUntil(() => player.playState() === PlayState.PLAYING);
    player.announce('First movie');

    const speech = () => player.container.querySelector('[aria-live]')?.textContent;

    expect(speech()).toBe('First movie');
    player.queueAppend({ id: 'next', url: 'https://example.com/next.mp4' });
    player.item(1, { autoplay: true });
    await vi.waitUntil(() => player.item()?.id === 'next');
    expect(speech()).not.toBe('First movie');
  });
});

// controls-1/one-press-one-action
it('each TV key produces one action including the host Enter binding', async () => {
  const player = await keyboard(true);
  const actions: string[] = [];

  await player.time(15);
  await player.volume(50);

  vi.spyOn(player.backend(), 'subtitleTracks').mockReturnValue([{
    id: 'captions',
    label: 'English',
    url: 'https://example.com/captions.vtt',
  }]);

  player.on('all', (name) => {
    if (['mute', 'seek', 'volume', 'subtitle', 'plugin:tv-key-handler:info'].includes(name)) {
      actions.push(name);
    }
  });

  const bindings = {
    ArrowRight: 'seek',
    ArrowLeft: 'seek',
    ArrowUp: 'volume',
    ArrowDown: 'volume',
    ColorF0Red: 'seek',
    ColorF1Green: 'seek',
    ColorF2Yellow: 'seek',
    ColorF3Blue: 'seek',
    Info: 'plugin:tv-key-handler:info',
    Enter: 'mute',
    Subtitle: 'subtitle',
  };

  for (const [key, action] of Object.entries(bindings)) {
    actions.length = 0;
    press(player.container, key);
    await new Promise<void>((resolve) => setImmediate(resolve));
    expect.soft(actions).toEqual([action]);
  }
});

// controls-1/tv-keys-act-on-press
it('the remote shows info on key down before release', async () => {
  const player = await keyboard(true);
  const notices: string[] = [];

  player.on('all', (name) => {
    if (name === 'plugin:tv-key-handler:info') {
      notices.push(name);
    }
  });

  player.container.dispatchEvent(keyEvent('Info'));

  expect(notices).toEqual(['plugin:tv-key-handler:info']);
});

// controls-2/one-key-handled-twice
it('one question mark opens help once across container and document listeners', async () => {
  const player = await keyboard();
  const button = settings(player);

  press(button, '?');
  expect(player.container.querySelectorAll('.keybinds-dialog-visible')).toHaveLength(1);
  press(button, '?');
  expect(player.container.querySelectorAll('.keybinds-dialog-visible')).toHaveLength(0);
});

// controls-2/shortcuts-die-after-click
it('speed shortcuts survive clicks inside and outside the player', async () => {
  const player = await keyboard();
  const outside = document.createElement('button');

  document.body.append(outside);

  for (const target of [player.container, outside, document.body]) {
    target.click();
    target.focus();
    press(document.activeElement ?? document.body, ']');
    await vi.waitFor(() => expect(player.playbackRate()).toBe(1.25));
    await player.playbackRate(1);
  }
});

// system-setup/desktop-keys-match-web
it('desktop speed keys step and reset and Escape leaves fullscreen', async () => {
  const player = await keyboard();

  press(document, '[');
  await vi.waitFor(() => expect(player.playbackRate()).toBe(0.75));
  press(document, '=');
  await vi.waitFor(() => expect(player.playbackRate()).toBe(1));
  press(document, 'f');
  expect(player.fullscreen()).toBe('on');
  press(document, 'Escape');
  expect(player.fullscreen()).toBe('off');
});

// system-setup/legacy-key-handling
it('one arrow seeks once and Back closes settings before leaving fullscreen', async () => {
  const player = await keyboard();
  const button = settings(player);
  const seeks: number[] = [];

  player.on('seek', ({ time }) =>
    seeks.push(time));

  press(button, 'ArrowRight');
  await vi.waitUntil(() => seeks.length > 0);
  expect(seeks).toEqual([10]);

  press(button, 'f');
  button.click();
  expect(button.getAttribute('aria-expanded')).toBe('true');
  press(button, 'Escape');
  expect(button.getAttribute('aria-expanded')).toBe('false');
  expect(player.fullscreen()).toBe('on');
  press(button, 'Escape');
  expect(player.fullscreen()).toBe('off');
});

// line-start/transport-pause-before-first-frame
it('a media pause during loading leaves visible controls and playback can resume', async () => {
  const player = await keyboard();
  const engine = fakeEngine(() => player.videoElement, true);

  try {
    player.queueAppend({ id: 'clip', url: 'https://example.com/clip.mp4' });
    player.item(0, { autoplay: true });
    await vi.waitUntil(() => engine.opened.length > 0);
    press(document, 'MediaPause');
    await vi.waitUntil(() => player.playState() === PlayState.PAUSED);

    expect(player.container.classList.contains('active')).toBe(true);
    expect(player.videoElement?.paused).toBe(true);

    engine.tell({ engine: 'ready' });
    press(document, 'MediaPlay');
    await vi.waitUntil(() => player.playState() === PlayState.PLAYING);
    expect(player.videoElement?.paused).toBe(false);
  } finally {
    await player.dispose();
    engine.remove();
  }
});

// system-setup/desktop-ui-plugin-registered
it('the registered desktop controls show, stay held, then hide after release', async () => {
  const player = await keyboard();
  const desktop = player.getPlugin(DesktopUiPlugin);
  const classes = player.container.classList;

  if (!desktop)
    throw new Error('Missing desktop controls');

  vi.useFakeTimers();
  vi.spyOn(player, 'playState').mockReturnValue(PlayState.PLAYING);
  desktop.bumpActivity();
  vi.advanceTimersByTime(idle);
  expect(classes.contains('active')).toBe(false);
  desktop.holdChrome();
  expect(classes.contains('active')).toBe(true);
  vi.advanceTimersByTime(idle * 2);
  expect(classes.contains('active')).toBe(true);
  desktop.releaseChrome();
  vi.advanceTimersByTime(idle);
  expect(classes.contains('active')).toBe(false);
});
