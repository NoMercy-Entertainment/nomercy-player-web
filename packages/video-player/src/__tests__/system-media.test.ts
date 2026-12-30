import type { CastRemoteChange, CastRemoteSession } from '@nomercy-entertainment/nomercy-player-core';

import { makePlayerErrorEvent, MediaFormatError } from '@nomercy-entertainment/nomercy-player-core';
import { fakeEngine, mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { expect, it, onTestFinished, vi } from 'vitest';

import { Html5VideoBackend, NMVideoPlayer, PlayState } from '../index';
import { CastBackend } from '../plugins/cast-sender/castBackend';
import { MediaSessionPlugin } from '../plugins/media-session';

const film = {
  id: 'film',
  title: 'Blue sky',
  url: 'https://example.com/film.mp4',
};

function systemSession(unsupported?: MediaSessionAction) {
  const handlers = new Map<MediaSessionAction, MediaSessionActionHandler | null>();
  const session = {
    metadata: null,
    playbackState: 'none',
    position: {},
    setActionHandler(action: MediaSessionAction, handler: MediaSessionActionHandler | null) {
      if (action === unsupported) {
        throw new TypeError('Unsupported system action');
      }

      handlers.set(action, handler);
    },
    setPositionState(position: MediaPositionState = {}) {
      this.position = position;
    },
  };

  vi.stubGlobal('MediaMetadata', class {
    constructor(data: MediaMetadataInit) {
      Object.assign(this, { artwork: [] }, data);
    }
  });

  vi.stubGlobal('navigator', {
    userAgent: navigator.userAgent,
    language: 'en',
    mediaSession: session,
  });

  return { handlers, session };
}

async function watching(
  item: typeof film & { poster?: string } = film,
  unsupported?: MediaSessionAction,
) {
  const system = systemSession(unsupported);
  const container = mount('watch');
  const player = new NMVideoPlayer(container.id);
  const engine = fakeEngine(() => player.videoElement, false);
  const backend = new CastBackend(new Html5VideoBackend(container));

  onTestFinished(async () => {
    await player.dispose();
    engine.remove();
    container.remove();
    vi.unstubAllGlobals();
  });

  player.setup({ backendFactory: () => backend, plugins: [MediaSessionPlugin] });
  await player.ready();
  player.queue([item]);
  await player.load(item);
  await player.play();
  engine.tell({ engine: 'time', seconds: 12 });

  return {
    ...system,
    backend,
    engine,
    player,
  };
}

async function casting() {
  const screen = await watching();
  const commands: string[] = [];
  const listeners = new Set<(change: CastRemoteChange) => void>();
  const remote = {
    currentTime: () => 42,
    duration: () => 240,
    isPaused: () => false,
    playsCurrentItem: () => Promise.resolve(true),
    loadCurrentItem: () => Promise.reject(new Error('Already playing')),
    play: () => commands.push('play'),
    pause: () => commands.push('pause'),
    seek: (seconds) => commands.push(String(seconds)),
    onChange(listener) {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
  } as const satisfies CastRemoteSession;

  await screen.backend.attach(remote);

  return {
    ...screen,
    commands,
    listeners,
  };
}

// system-media/own-art
it('the app can set card artwork without changing the video poster', async () => {
  const poster = 'https://example.com/poster.jpg';
  const src = 'https://example.com/card.jpg';
  const { player, session } = await watching({ ...film, poster });

  await vi.waitFor(() => expect(session.metadata).toMatchObject({ artwork: [{ src: poster }] }));
  player.getPlugin(MediaSessionPlugin)?.metadata({ title: film.title, artwork: [{ src }] });

  expect(session.metadata).toMatchObject({ title: film.title, artwork: [{ src }] });
  expect(player.videoElement?.getAttribute('poster')).toBe(poster);
});

// system-media/early-command
it('a pause accepted just before session release still pauses the video', async () => {
  const { handlers, player } = await watching();

  expect(player.videoElement?.paused).toBe(false);
  handlers.get('pause')?.({ action: 'pause' });
  player.removePlugin(MediaSessionPlugin);

  await vi.waitFor(() => expect(player.videoElement?.paused).toBe(true));
});

// system-media/unsupported-action
it('an unsupported stop button leaves pause and seek working', async () => {
  const { handlers, player } = await watching(film, 'stop');

  expect(handlers.has('stop')).toBe(false);
  handlers.get('pause')?.({ action: 'pause' });
  await vi.waitFor(() => expect(player.videoElement?.paused).toBe(true));
  handlers.get('seekto')?.({ action: 'seekto', seekTime: 32 });
  await vi.waitFor(() => expect(player.videoElement?.currentTime).toBe(32));
});

// system-media/failed-title
it('the app sees the playback failure and current title and can play again', async () => {
  const stream = { ...film, url: 'https://example.com/film.m3u8' };
  const { engine, handlers, player, session } = await watching(stream);
  const failures: string[] = [];

  player.on('itemFailed', ({ error }) =>
    failures.push(error.reason ?? ''));

  engine.tell({
    engine: 'fails',
    what: 'playlist',
    status: 500,
  });

  await vi.waitFor(() => expect(failures).toEqual(['server_error']));
  expect(session.metadata).toMatchObject({ title: film.title });
  expect(session.playbackState).toBe('paused');
  handlers.get('play')?.({ action: 'play' });

  await vi.waitFor(() => expect(session.playbackState).toBe('playing'));
  expect(player.playState()).toBe(PlayState.PLAYING);
});

// system-media/failed-clock
it('position and buffered time stay fixed during a fatal playback error', async () => {
  const { backend, engine, player, session } = await watching();
  const buffer = vi.spyOn(backend, 'buffered').mockReturnValue(25);
  const error = new MediaFormatError({
    code: 'core:media/decode-fatal-all',
    severity: 'fatal',
    scope: { kind: 'core' },
    message: 'Video cannot be decoded',
  });

  expect(player.buffered()).toBe(25);
  expect(player.time()).toBe(12);
  player.emit('fatal', makePlayerErrorEvent(error, 'fatal', error.scope));
  expect(player.playState()).toBe(PlayState.ERROR);

  buffer.mockReturnValue(40);
  engine.tell({ engine: 'time', seconds: 18 });

  expect(player.playState()).toBe(PlayState.ERROR);
  expect.soft(session.position).toMatchObject({ position: 12 });
  expect.soft(player.time()).toBe(12);
  expect.soft(player.buffered()).toBe(25);
});

// system-setup/handback-keeps-session
it('keeps the title and resumes at the TV position after handback', async () => {
  const { backend, listeners, player, session } = await casting();
  const ownersDuringResume: number[] = [];

  player.on('time', () => {
    ownersDuringResume.push(listeners.size);
  });

  expect(listeners.size).toBe(1);
  backend.detach({ resume: true });
  await vi.waitUntil(() => player.videoElement?.paused === false);

  expect(listeners.size).toBe(0);
  expect(ownersDuringResume[0]).toBe(0);
  expect(player.videoElement?.currentTime).toBe(42);
  expect(session.metadata).toMatchObject({ title: film.title });
  expect(session.playbackState).toBe('playing');
});

// system-setup/passive-mirror-silent
it('shows only the TV clock and state during a cast', async () => {
  const { engine, session } = await casting();

  engine.tell({ engine: 'time', seconds: 5 });
  engine.tell({ engine: 'pause' });

  expect(session.playbackState).toBe('playing');
  expect(session.position).toMatchObject({ duration: 240, position: 42 });
});

// system-setup/system-press-is-user-command
it('sends a system pause to the TV exactly once', async () => {
  const { handlers, commands } = await casting();

  handlers.get('pause')?.({ action: 'pause' });

  await vi.waitFor(() => {
    expect(commands).toEqual(['pause']);
  });
});

// line-start/android-metadata-resets
it('updates the title without restarting playback or moving the clock', async () => {
  const { player, session } = await watching();

  player.emit('item', { item: { ...film, title: 'After rain' }, index: 0 });

  expect(session.metadata).toMatchObject({ title: 'After rain' });
  expect(session.playbackState).toBe('playing');
  expect(session.position).toMatchObject({ position: 12 });
  expect(player.videoElement?.currentTime).toBe(12);
  expect(player.videoElement?.paused).toBe(false);
});

// system-setup/cover-after-clear-dropped
it('discards artwork that resolves after stop or a change of title', async () => {
  const { player, session } = await watching();
  const item = { ...film, image: 'https://example.com/cover.jpg' };

  vi.useFakeTimers();

  onTestFinished(() => {
    vi.useRealTimers();
  });

  player.emit('item', { item, index: 0 });
  await vi.advanceTimersByTimeAsync(0);

  expect(session.metadata).toMatchObject({ artwork: [{ src: item.image }] });

  player.emit('item', { item, index: 0 });
  player.emit('stop', {});
  await vi.advanceTimersByTimeAsync(0);

  expect(session.metadata).toBeNull();

  player.emit('item', { item, index: 0 });
  player.emit('item', { item: { ...film, title: 'Sunrise' }, index: 1 });
  await vi.advanceTimersByTimeAsync(0);

  expect(session.metadata).toMatchObject({ title: 'Sunrise', artwork: [] });
});

// system-media/idle-card
it('clearing the stopped queue leaves no title or active system playback', async () => {
  const { player, session } = await watching();

  expect(session.metadata).toMatchObject({ title: film.title });
  await player.stop();
  player.queueClear();

  expect(session.metadata).toBeNull();
  expect(session.playbackState).toBe('none');
});

// system-media/notification-resume
it('a system play request starts the selected movie again after stop', async () => {
  const { player, handlers, session } = await watching();

  await player.stop();
  expect(session.playbackState).toBe('none');
  handlers.get('play')?.({ action: 'play' });

  await vi.waitFor(() => expect(player.videoElement?.paused).toBe(false));
  expect(session.playbackState).toBe('playing');
  expect(player.time()).toBe(0);
});

// system-setup/null-item-keeps-session
it('keeps the title visible through a gap in queue replacement', async () => {
  const { player, session } = await watching();

  expect(session.metadata).toMatchObject({ title: film.title });
  player.emit('item', { item: undefined, index: -1 });

  expect(session.metadata).toMatchObject({ title: film.title });
  expect(session.playbackState).toBe('playing');
});

// system-setup/session-owner-registered
it('shows the current video in system controls when playback starts', async () => {
  const { player, session } = await watching();

  expect(player.getPlugin(MediaSessionPlugin)?.metadata()?.title).toBe(film.title);
  expect(session.metadata).toMatchObject({ title: film.title });
  expect(session.playbackState).toBe('playing');
});

// sound/keep-manual-rate
it('a speed chosen while buffering takes effect when data arrives', async () => {
  const { engine, player, session } = await watching();

  engine.tell({ engine: 'waiting' });
  await player.playbackRate(1.5);
  expect(session.position).toMatchObject({ position: 12, playbackRate: 0.000001 });
  engine.tell({ engine: 'playing' });

  expect(session.position).toMatchObject({ position: 12, playbackRate: 1.5 });
  expect(player.videoElement?.playbackRate).toBe(1.5);
});

// system-setup/stall-holds-position
it('holds the system clock still until data arrives', async () => {
  const { engine, session } = await watching();

  engine.tell({ engine: 'waiting' });

  // Browsers reject zero. This rate advances less than a frame in an hour.
  const standingRate = 0.000001;

  expect.soft(session.position).toMatchObject({ position: 12, playbackRate: standingRate });

  engine.tell({ engine: 'playing' });

  expect(session.position).toMatchObject({ position: 12, playbackRate: 1 });
});

// system-setup/state-resettles-after-seek
it('shows playing again after a seek interrupts playback', async () => {
  const { player, session } = await watching();

  player.emit('seek', { time: 23 });
  player.emit('pause', {});
  player.emit('seeked', { time: 23 });
  player.emit('playing');

  expect(session.position).toMatchObject({ position: 23 });
  expect(session.playbackState).toBe('playing');
});

// system-setup/teardown-callbacks-ignored
it('ignores pause and stop already queued for a closed session', async () => {
  const { handlers, player } = await watching();
  const pause = handlers.get('pause');
  const stop = handlers.get('stop');
  const commands: string[] = [];

  expect(pause).toBeTypeOf('function');
  expect(stop).toBeTypeOf('function');
  player.removePlugin(MediaSessionPlugin);

  player.on('beforePause', () =>
    commands.push('pause'));

  player.on('beforeStop', () =>
    commands.push('stop'));

  pause?.({ action: 'pause' });
  stop?.({ action: 'stop' });
  await Promise.resolve();

  expect(commands).toEqual([]);
});
