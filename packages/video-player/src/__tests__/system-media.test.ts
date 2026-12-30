import type { CastRemoteChange, CastRemoteSession } from '@nomercy-entertainment/nomercy-player-core';

import { fakeEngine, mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { expect, it, onTestFinished, vi } from 'vitest';

import { Html5VideoBackend, NMVideoPlayer } from '../index';
import { CastBackend } from '../plugins/cast-sender/castBackend';
import { MediaSessionPlugin } from '../plugins/media-session';

const film = {
  id: 'film',
  title: 'Blue sky',
  url: 'https://example.com/film.mp4',
};

function systemSession() {
  const handlers = new Map<MediaSessionAction, MediaSessionActionHandler | null>();
  const session = {
    metadata: null,
    playbackState: 'none',
    position: {},
    setActionHandler(action: MediaSessionAction, handler: MediaSessionActionHandler | null) {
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

async function watching() {
  const system = systemSession();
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
  player.queue([film]);
  await player.load(film);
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
