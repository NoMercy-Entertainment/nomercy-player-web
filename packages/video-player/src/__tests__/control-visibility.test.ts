import {
  AuthError,
  BrowserPolicyError,
  DrmError,
  enTranslations,
  makePlayerErrorEvent,
  MediaFormatError,
  NetworkError,
  nlTranslations,
  PlayerError,
  PlayState,
  PluginError,
  REASON_CODES,
  reasonTextKey,
  ResourceError,
  StateError,
  StreamError,
} from '@nomercy-entertainment/nomercy-player-core';
import { mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { afterEach, expect, it, vi } from 'vitest';

import { toQualityLevel } from '../adapters/video-backend/hls-variants';
import { NMVideoPlayer, V1VideoCompatPlugin } from '../index';
import { DesktopUiPlugin } from '../plugins';
import { audioTrackLabel } from '../plugins/desktop-ui/data/language-names';
import { qualityLabel, renderQualityPane, renderSpeedPane } from '../plugins/desktop-ui/helpers/menus';

const trailer = 4000;
const movie = 5000;

async function controls(inactivityMs = movie, compatibility = false) {
  const player = new NMVideoPlayer(mount('controls').id);

  if (compatibility) {
    player.addPlugin(V1VideoCompatPlugin);
  }

  let autoSkip = false;

  player.setup({
    language: 'nl',
    logLevel: 'silent',
    loadTranslations: async () => ({ 'plugin.segment-skip.autoSkip': 'Automatisch overslaan' }),
  });

  player.addPlugin(DesktopUiPlugin, {
    inactivityMs,
    buttons: { pip: true },
    settingsItems: [{
      id: 'auto-skip',
      label: () => player.t('plugin.segment-skip.autoSkip'),
      get: () => autoSkip,
      set: (enabled) => { autoSkip = enabled; },
    }],
  });

  await player.ready();

  vi.useFakeTimers();
  vi.spyOn(player, 'playState').mockReturnValue(PlayState.PLAYING);
  player.emit('play', {});

  return player;
}

afterEach(() => {
  NMVideoPlayer._resetRegistry();
  vi.restoreAllMocks();
  vi.useRealTimers();
  document.body.replaceChildren();
});

function visible(player: NMVideoPlayer) {
  return player.container.classList.contains('active');
}

function control(selector: string) {
  const element = document.querySelector<HTMLElement>(selector);

  if (!element)
    throw new Error(selector);

  return element;
}

// controls-1/activity-resets-timer
it('touch, focus and mouse hover each renew the idle period', async () => {
  const player = await controls();
  const button = control('#playback');
  const bar = control('.bottom-bar');

  for (const event of ['touchstart', 'focusin', 'pointerenter']) {
    player.emit('play', {});
    vi.advanceTimersByTime(movie - 100);

    if (event === 'pointerenter') {
      bar.dispatchEvent(new PointerEvent(event, { pointerType: 'mouse' }));
      vi.advanceTimersByTime(200);
    } else {
      button.dispatchEvent(new Event(event, { bubbles: true }));
    }

    expect.soft(visible(player)).toBe(true);

    if (event === 'pointerenter') {
      bar.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
    }

    vi.advanceTimersByTime(movie - 1);
    expect.soft(visible(player)).toBe(true);
    vi.advanceTimersByTime(1);
    expect.soft(visible(player)).toBe(false);
  }
});

// controls-1/hide-delay-per-surface
it('the host can set four seconds for trailers and five for movies', async () => {
  for (const delay of [trailer, movie]) {
    const player = await controls(delay);

    vi.advanceTimersByTime(delay - 1);
    expect(visible(player)).toBe(true);
    vi.advanceTimersByTime(1);
    expect(visible(player)).toBe(false);
    await player.dispose();
    vi.useRealTimers();
    document.body.replaceChildren();
  }
});

// controls-1/program-seek-keeps-hidden
it('only a viewer seek reveals hidden controls', async () => {
  const player = await controls();
  const states: boolean[] = [];

  for (const source of ['plugin', 'remote', 'user']) {
    vi.advanceTimersByTime(movie);
    await player.time(23 + states.length, { source });
    states.push(visible(player));
  }

  expect(states).toEqual([false, false, true]);
});

// controls-1/show-hide-event-loop
it('repeated show and hide requests emit one event per change', async () => {
  const player = await controls();
  const changes: boolean[] = [];

  player.on('activity', ({ active }) =>
    changes.push(active));

  vi.advanceTimersByTime(movie * 2);
  player.emit('pause', {});
  player.emit('pause', {});
  player.emit('play', {});
  vi.advanceTimersByTime(movie * 2);

  expect(changes).toEqual([false, true, false]);
});

function menu(kind: string) {
  const pane = document.createElement('div');
  const scroll = document.createElement('div');

  scroll.className = `${kind}-scroll-container`;
  pane.append(scroll);

  return pane;
}

function labels(pane: HTMLElement) {
  const rows = pane.querySelectorAll('.menu-button-text');

  return Array.from(rows, (row) => row.textContent);
}

// controls-1/error-and-speed-parity
it('the web reference names playback errors and displays six speed labels', async () => {
  const player = await controls();
  const pane = menu('speed');
  const scope = { kind: 'core' } as const;
  const errors = [
    new NetworkError({ scope, code: 'core:network/offline' }),
    new MediaFormatError({ scope, code: 'core:media/codec-unsupported' }),
    new PlayerError({ scope, code: 'core:media/load-failed' }),
    new AuthError({ scope, code: 'core:auth/forbidden' }),
    new BrowserPolicyError({ scope, code: 'core:policy/fullscreenUnsupported' }),
    new DrmError({ scope, code: 'core:drm/license-failed' }),
    new PluginError({ scope, code: 'core:plugin/missing-dep' }),
    new ResourceError({ scope, code: 'core:resource/missing' }),
    new StateError({ scope, code: 'core:player/backend-missing' }),
    new StreamError({ scope, code: 'core:stream/manifest' }),
  ];

  renderSpeedPane(pane, player, vi.fn(), vi.fn());

  expect(errors.map((error) => error.name)).toEqual([
    'NetworkError',
    'MediaFormatError',
    'PlayerError',
    'AuthError',
    'BrowserPolicyError',
    'DrmError',
    'PluginError',
    'ResourceError',
    'StateError',
    'StreamError',
  ]);

  expect(labels(pane)).toEqual(['0.5×', '0.75×', 'Normaal', '1.25×', '1.5×', '2×']);
});

// controls-1/track-and-level-names
it('track names prefer label then language then number and quality shows size and range', async () => {
  const player = await controls();
  const pane = menu('quality');
  const tracks = [
    {
      id: 'a',
      language: 'en',
      label: 'Commentary',
    },
    {
      id: 'b',
      language: 'fr',
      label: '',
    },
    { id: 'c', label: '' },
  ];

  vi.spyOn(player, 'qualityLevels').mockReturnValue([{
    index: 0,
    label: '',
    width: 1920,
    height: 1080,
    bitrate: 5000000,
    dynamicRange: 'sdr',
  }]);

  renderQualityPane(pane, player, vi.fn(), vi.fn(), {
    subtitleIdx: -1,
    audioIdx: 0,
    qualityIdx: 'auto',
  });

  const names = tracks.map((track, index) => audioTrackLabel(track, index, 'en'));

  expect.soft(names).toEqual(['Commentary', 'French', 'Track 3']);
  expect(labels(pane).at(-1)).toMatch(/1920\s*[x×]\s*1080.*SDR/i);
});

it('shows dimensions and range when HLS supplies a height-only label', () => {
  const level = toQualityLevel({
    width: 1280,
    height: 536,
    attrs: { 'VIDEO-RANGE': 'PQ' },
  }, 0);

  expect(qualityLabel(level)).toBe('1280×536 HDR');
});

function showFailure(player: NMVideoPlayer, error: PlayerError) {
  const event = makePlayerErrorEvent(error, 'error', error.scope);

  player.emit('error', event);

  return control('.player-message.visible').textContent;
}

// events-and-options/update-labels
it('changing language updates the play button already on screen', async () => {
  const player = await controls();
  const button = control('#playback');

  expect(button.getAttribute('aria-label')).toBe('Pauzeren');
  await player.language('en');

  expect(control('#playback')).toBe(button);
  expect(button.getAttribute('aria-label')).toBe('Pause');
});

// lifetime/clean-controls
it('a disconnected speed menu cannot change playback speed', async () => {
  const player = await controls();

  control('#speed').click();
  const button = control('#speed-button-2');

  button.click();
  await vi.advanceTimersByTimeAsync(0);
  expect(player.playbackRate()).toBe(2);
  await player.playbackRate(1);
  player.removePlugin(DesktopUiPlugin);
  expect(button.isConnected).toBe(false);
  button.click();
  await vi.advanceTimersByTimeAsync(0);

  expect(player.playbackRate()).toBe(1);
});

// lifetime/idle-timer
it('closing the player cancels the pending control fade', async () => {
  const player = await controls();
  const container = player.container;

  expect(visible(player)).toBe(true);
  expect(vi.getTimerCount()).toBeGreaterThan(0);
  await player.dispose();
  const classes = container.className;

  expect(vi.getTimerCount()).toBe(0);
  await vi.advanceTimersByTimeAsync(movie);
  expect(container.className).toBe(classes);
});

// controls-1/strings-in-app-language
it('Dutch play labels, mute notices and missing file errors follow the app language', async () => {
  const player = await controls();
  const error = new PlayerError({
    code: 'core:media/load-failed',
    scope: { kind: 'core' },
    context: { httpStatus: 404 },
  });

  control('#settings').click();

  const toggle = control('#menu-toggle-auto-skip');

  expect(toggle.textContent?.trim()).toBe('Automatisch overslaan');
  toggle.click();
  expect(toggle.getAttribute('aria-checked')).toBe('true');
  player.emit('mute', { muted: true });

  expect(control('#playback').getAttribute('aria-label')).toBe('Pauzeren');
  expect(control('.player-message.visible').textContent).toBe('Gedempt');
  expect(showFailure(player, error)).toBe('Dit bestand staat nu niet op de server.');
});

// controls-2/error-text-raw-or-english
it('the Dutch error panel explains each playback reason in Dutch', async () => {
  const player = await controls();
  const reasons = Object.values(REASON_CODES).flat();

  for (const reason of reasons) {
    const error = new PlayerError({
      code: 'core:media/load-failed',
      scope: { kind: 'core' },
      reason,
      context: {
        source: '10',
        device: '8',
        codec: 'HEVC',
        property: 'HDR',
        because: 'source_corrupt',
      },
    });
    const cause = reason === 'nothing_left'
      ? 'source_corrupt'
      : reason;
    const key = reasonTextKey(cause);
    const sentence = nlTranslations[key]?.replaceAll('{codec}', 'HEVC')
      .replaceAll('{source}', '10').replaceAll('{device}', '8').replaceAll('{property}', 'HDR');

    expect.soft(nlTranslations[key]).not.toBe(enTranslations[key]);
    expect.soft(showFailure(player, error)).toBe(sentence);
  }
});

// controls-2/capability-claimed-not-present
it('a browser without picture in picture reports it unavailable and hides the action', async () => {
  const player = await controls(movie, true);

  const legacy: { hasPIP: () => boolean } = player;

  expect(legacy.hasPIP()).toBe(false);
  expect(control('#pip').hidden).toBe(true);
});
