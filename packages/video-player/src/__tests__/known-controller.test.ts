import { browserPlatform, CastState, PlayState } from '@nomercy-entertainment/nomercy-player-core';
import { mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { afterEach, expect, it, vi } from 'vitest';
import { NMVideoPlayer } from '../index';
import { matchAudioTrack } from '../player/track-language-memory';
import { DesktopUiPlugin, MediaSessionPlugin } from '../plugins';

afterEach(() => {
  NMVideoPlayer._resetRegistry();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

async function playing() {
  const player = new NMVideoPlayer(mount('sender').id).setup({});

  player.addPlugin(DesktopUiPlugin, { inactivityMs: 4000 });
  await player.ready();
  vi.spyOn(player, 'playState').mockReturnValue(PlayState.PLAYING);
  player.emit('playing', {});

  return player;
}

// access-and-input/pause-spinner
it('Pausing a stalled movie clears the waiting indicator', async () => {
  const player = await playing();
  const center = player.container.querySelector('.center');

  player.emit('waiting', {});
  expect(center?.classList.contains('busy')).toBe(true);
  vi.mocked(player.playState).mockReturnValue(PlayState.PAUSED);
  player.emit('pause', {});

  expect(center?.classList.contains('busy')).toBe(false);
});

// access-and-input/controls-cast
it('The idle sender keeps its controls while a receiver plays the movie', async () => {
  vi.useFakeTimers();
  const player = await playing();

  vi.spyOn(player, 'castState').mockReturnValue(CastState.CONNECTED);
  player.emit('castState', { state: CastState.CONNECTED });
  player.container.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  expect(player.container.classList.contains('active')).toBe(true);
  vi.advanceTimersByTime(4100);

  expect(player.container.classList.contains('active')).toBe(true);
});

// access-and-input/audio-description
it('An explicit audio description choice wins over ordinary English audio', () => {
  const tracks = [
    {
      id: 'main',
      language: 'en',
      label: 'English',
      default: true,
    },
    {
      id: 'description',
      language: 'en',
      label: 'English Audio Description',
      characteristics: 'public.accessibility.describes-video',
    },
  ];

  expect(matchAudioTrack(tracks, 'en', null, undefined)).toBe(0);
  expect(matchAudioTrack(tracks, 'en', 1, undefined)).toBe(1);
});

// picture/pip-repeat
it('Requesting active picture in picture again announces only one entry', async () => {
  let active = false;
  const pip = {
    ...browserPlatform.pip,
    isSupported: () => true,
    isActive: () => active,
    subscribe: () => () => {},
    enter: async () => {
      active = true;
    },
    exit: async () => {
      active = false;
    },
  };
  const player = new NMVideoPlayer(mount('picture').id).setup({
    platform: { ...browserPlatform, pip },
  });
  const changes: boolean[] = [];

  await player.ready();

  player.on('pip', (event) =>
    changes.push(event.active));

  player.pip(true);
  expect(active).toBe(true);
  player.pip(true);

  expect(changes).toEqual([true]);
});

// access-and-input/revoke-control
it('A retained controller action loses control when its plugin is removed', async () => {
  const actions = new Map<MediaSessionAction, MediaSessionActionHandler | null>();

  vi.stubGlobal('navigator', {
    language: 'en',
    userAgent: navigator.userAgent,
    mediaSession: {
      setActionHandler(action: MediaSessionAction, handler: MediaSessionActionHandler | null) {
        actions.set(action, handler);
      },
    },
  });

  const player = new NMVideoPlayer(mount('controller').id).setup({});
  const seeks: number[] = [];

  player.on('beforeSeek', (event) => {
    seeks.push(event.data.time);
    event.preventDefault();
  });

  player.addPlugin(MediaSessionPlugin);
  await player.ready();

  const seek = actions.get('seekto');

  if (!seek)
    throw new Error('Seek action was not registered');

  seek({ action: 'seekto', seekTime: 12 });
  expect(seeks).toEqual([12]);
  player.removePlugin(MediaSessionPlugin);
  seek({ action: 'seekto', seekTime: 30 });

  expect(seeks).toEqual([12]);
});
