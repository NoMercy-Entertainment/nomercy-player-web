import {
  AudioGraphPlugin,
  browserPlatform,
  CanvasPlugin,
  GaplessTransitionStrategy,
  MemoryStorageBackend,
  Plugin,
  SpectrumPlugin,
} from '@nomercy-entertainment/nomercy-player-core';
import { nativeFactory } from '@nomercy-entertainment/nomercy-player-core/streams/native';
import { FakeCastSender } from '@nomercy-entertainment/test-support/cast-sender';
import { fakeEngine, mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { MockAudioContext } from '@nomercy-entertainment/test-support/web-audio-recording';
import { expect, it, onTestFinished, vi } from 'vitest';

import { nmplayer, VideoPreloadStrategy } from '../index';
import { CastSenderPlugin, DesktopUiPlugin, DrmPlugin } from '../plugins';

const film = { id: 'sky', url: 'https://example.com/sky.mp4' };

function watchView() {
  const container = mount('watch');
  const players = new Set<ReturnType<typeof nmplayer>>();
  const engine = fakeEngine(() => container.querySelector('video') ?? undefined, false);

  function open() {
    const player = nmplayer(container.id);

    players.add(player);

    return player;
  }

  onTestFinished(async () => {
    for (const player of players) {
      await player.dispose();
    }

    container.remove();
    engine.remove();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  return {
    open,
    container,
    engine,
  };
}

type Player = ReturnType<typeof nmplayer>;

async function start(player: Player) {
  await player.ready();
  player.queue([film]);
  await player.load(film);
  await player.play();
}

async function controls(player: Player) {
  player.addPlugin(DesktopUiPlugin, { buttons: { cast: true } });
  player.setup({});
  await player.ready();

  const settings = player.container.querySelector<HTMLButtonElement>('#settings');

  if (!settings)
    throw new Error('Settings button missing');

  return settings;
}

// controls-1/remount-disposes-old-player
it('removes the previous settings dialog when the watch view reopens', async () => {
  const { open, container } = watchView();
  const first = open();
  const settings = await controls(first);

  settings.click();
  const old = container.querySelector('dialog.menu-frame-dialog');

  expect(old?.isConnected).toBe(true);
  await first.dispose();
  const current = await controls(open());

  current.click();
  expect(old?.isConnected).toBe(false);
  expect(container.querySelectorAll('dialog.menu-frame-dialog')).toHaveLength(1);
  expect(container.querySelectorAll('.menu-frame.open')).toHaveLength(1);
});

// controls-2/duplicate-registration-on-remount
it('renders one cast button and sends one request per click after reopening', async () => {
  const { open, container } = watchView();

  for (let i = 0; i < 2; i++) {
    const player = open();

    await controls(player);
    await player.dispose();
  }

  const player = open();
  const requests: string[] = [];

  await controls(player);

  player.on('cast', () =>
    requests.push('cast'));

  const buttons = container.querySelectorAll<HTMLButtonElement>('#cast-btn');

  expect(buttons).toHaveLength(1);
  buttons[0]?.click();
  expect(requests).toEqual(['cast']);
});

// line-start/teardown-old-player-reused
it('leaves only the replacement stream playing during a same-tick handover', async () => {
  const { open, container } = watchView();
  const first = open().setup({});

  await start(first);
  const previous = first.backend().mediaElement();

  expect(previous.paused).toBe(false);
  const closing = first.dispose();
  const second = open().setup({});

  await Promise.all([closing, start(second)]);

  expect(previous.paused).toBe(true);
  expect(second.videoElement?.paused).toBe(false);
  expect(container.querySelectorAll('video')).toHaveLength(1);
});

function checkSpectrum(player: Player) {
  const spectrum = player.getPlugin(SpectrumPlugin);
  const bands = {
    bass: 0.5,
    mid: 0.2,
    treble: 0.1,
  };
  const frame = {
    time: 42,
    deltaMs: 16,
    energy: 0.8,
    bandEnergies: bands,
    peakBandEnergies: bands,
    frequency: new Uint8Array(1024),
    waveform: new Uint8Array(2048),
    frequencyFloat: new Float32Array(1024),
    waveformFloat: new Float32Array(2048),
    sampleRate: 44100,
    binHz: 44100 / 2048,
    peakHz: 0,
  };

  spectrum?.syntheticMode(true);
  spectrum?.pushFrame(frame);

  expect(spectrum?.currentFrame()).toEqual(frame);
}

async function checkLicense(player: Player) {
  const sent: string[] = [];

  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);

    sent.push(request.url, await request.text());

    return new Response('answer');
  });

  const license = await player.getPlugin(DrmPlugin)?.fetchLicense(new ArrayBuffer(1));

  expect(sent).toEqual(['https://example.com/license', 'challenge']);
  expect(new TextDecoder().decode(license)).toBe('answer');
}

async function checkRestore(player: Player) {
  const events: string[] = [];

  player.queue([film]);
  await player.load(film);

  player.on('beforePlay', () =>
    events.push('beforePlay'));

  player.on('play', () =>
    events.push('play'));

  await player.play({ silent: true });

  expect(player.videoElement?.paused).toBe(false);
  expect(events).toEqual([]);

  Object.defineProperty(player.videoElement, 'seekable', {
    value: {
      length: 1,
      start: () => 4,
      end: () => 28,
    },
  });

  const range = player.seekable();

  expect([range.start(0), range.end(0)]).toEqual([4, 28]);
}

// system-setup/declared-options-act
it('applies restore, stream, canvas, spectrum, seek range and license options', async () => {
  const { open } = watchView();
  const player = open();
  const frames: number[] = [];

  vi.stubGlobal('AudioContext', MockAudioContext);
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
  const preview = 'https://example.com/preview.mp4';

  player.registerStream({
    ...nativeFactory,
    id: 'preview',
    canPlay: (url) => url === preview,
  });

  player.addPlugin(AudioGraphPlugin);
  player.addPlugin(SpectrumPlugin);
  player.addPlugin(CanvasPlugin, { fps: 10, compositeMode: 'composite' });

  player.addPlugin(DrmPlugin, {
    keySystem: 'example.com',
    licenseUrl: 'https://example.com/license',
    transformLicenseRequest: () => new TextEncoder().encode('challenge').buffer,
  });

  player.on(CanvasPlugin, 'frame', ({ time }) =>
    frames.push(time));

  player.setup({});
  await player.ready();

  expect(player.streams()[0]).toBe('preview');
  expect(player.resolveCustomStream(preview)?.kind).toBe('native');
  checkSpectrum(player);
  vi.advanceTimersByTime(160);
  expect(frames).toHaveLength(2);
  await checkLicense(player);
  await checkRestore(player);
});

// system-setup/defaults-on-the-class
it('autoplays the first item with the default video strategies in the clean factory', async () => {
  const { open } = watchView();
  const player = open().setup({ playlist: [film], autoPlay: true });

  await player.ready();
  await vi.waitUntil(() => player.videoElement && !player.videoElement.paused);

  expect(player.item()?.id).toBe(film.id);
  expect(player.options.preloadStrategy).toBeInstanceOf(VideoPreloadStrategy);
  expect(player.options.transitionStrategy).toBeInstanceOf(GaplessTransitionStrategy);
});

class SeekDisplay extends Plugin {
  static override readonly id = 'seek-display';
  readonly positions: number[] = [];

  private readonly show = ({ time }: { time: number }) => {
    this.positions.push(time);
  };

  override use() {
    this.on('seek', this.show);
  }
}

// system-setup/duplicate-plugin-no-crash
it('keeps one working display when the screen registers it twice', async () => {
  const player = watchView().open();

  player.setup({ plugins: [SeekDisplay] });
  await player.ready();
  const display = player.getPlugin(SeekDisplay);

  expect(() => player.addPlugin(SeekDisplay)).toThrow(/core:plugin\/duplicate-id/);
  player.emit('seek', { time: 12 });

  expect(player.getPlugin(SeekDisplay)).toBe(display);
  expect(display?.positions).toEqual([12]);
});

// system-setup/failures-recorded
it('records playback, casting and teardown failures in the playback report', async () => {
  class BrokenOutput extends Plugin {
    static override readonly id = 'output';

    override dispose() {
      throw new Error('Output still busy');
    }
  }

  const { engine, open } = watchView();
  const sender = new FakeCastSender();
  const player = open();

  sender.install();
  onTestFinished(() => sender.uninstall());
  sender.sessionAnswer = 'error';
  sender.sessionError = new Error('TV unavailable');
  player.addPlugin(CastSenderPlugin);
  player.addPlugin(BrokenOutput);
  player.setup({});
  await start(player);
  const cast = player.getPlugin(CastSenderPlugin);

  await expect(cast?.connect()).rejects.toThrow('TV unavailable');
  engine.tell({ engine: 'fails', what: 'picture' });
  player.removePlugin(BrokenOutput);
  const report = await player.playbackReport();
  const errors = report.failed.map(({ error }) => error);
  const launch = errors.find(({ code }) => code === 'cast:receiver/launch-failed');
  const teardown = errors.find(({ code }) => code === 'core:plugin/dispose-failed');

  expect.soft(launch?.message).toContain('TV unavailable');
  expect.soft(launch?.cause).toEqual(sender.sessionError);
  expect.soft(teardown?.cause).toEqual(new Error('Output still busy'));
  expect.soft(errors.some(({ code }) => code.includes('decode'))).toBe(true);
});

// system-setup/metrics-move
it('counts startup, first frame, stalls, elapsed time and both frame totals', async () => {
  const { open, engine } = watchView();

  vi.useFakeTimers();
  const player = open().setup({ metricsIntervalMs: 0 });

  await player.ready();
  const element = player.backend().mediaElement();

  Object.defineProperty(element, 'getVideoPlaybackQuality', {
    value: () => ({ totalVideoFrames: 80, droppedVideoFrames: 3 }),
  });

  vi.advanceTimersByTime(10);
  player.emit('play', {});
  vi.advanceTimersByTime(30);
  player.emit('firstFrame');
  player.emit('waiting');
  vi.advanceTimersByTime(60);
  player.emit('playing');
  engine.tell({ engine: 'time', seconds: 1 });

  expect(player.metrics()).toMatchObject({
    ttff: 30,
    joinTime: 40,
    rebufferRatio: 0.6,
    sessionDurationMs: 100,
    presentedFrames: 77,
    droppedFrames: 3,
  });
});

// system-setup/ready-and-complete-events
// events-and-options/ready
it('announces ready once before playback and completion at the end', async () => {
  const { open, engine } = watchView();
  const player = open();
  const events: string[] = [];

  player.on('ready', () =>
    events.push('ready'));

  player.on('playing', () =>
    events.push('playing'));

  player.on('ended', () =>
    events.push('ended'));

  player.setup({});
  await player.ready();

  expect(events).toEqual(['ready']);
  await start(player);
  engine.tell({ engine: 'durationchange' });
  engine.tell({ engine: 'ended' });

  expect(events).toEqual(['ready', 'playing', 'ended']);
});

async function protectedView(access: () => Promise<object>) {
  const { open } = watchView();
  const player = open();
  const drm = { keySystem: 'org.w3.clearkey' };
  const item = { ...film, drm };

  const original = Object.getOwnPropertyDescriptor(navigator, 'requestMediaKeySystemAccess');

  Object.defineProperty(navigator, 'requestMediaKeySystemAccess', {
    configurable: true,
    value: access,
  });

  onTestFinished(() => {
    if (original) {
      Object.defineProperty(navigator, 'requestMediaKeySystemAccess', original);
    } else {
      Reflect.deleteProperty(navigator, 'requestMediaKeySystemAccess');
    }
  });

  player.addPlugin(DrmPlugin, { ...drm, licenseUrl: 'https://example.com/license' });
  player.setup({});
  await player.ready();
  const video = player.backend().mediaElement();

  player.queue([item]);

  return { player, video };
}

// lifetime/protected-open
it('closing a protected title finishes while key access is pending', async () => {
  const pending = new Set<string>();
  const { player } = await protectedView(() => {
    pending.add(film.id);

    return new Promise<never>(() => {});
  });

  await vi.waitUntil(() => pending.has(film.id));
  await player.dispose();

  expect(player.phase()).toBe('disposed');
});

// lifetime/key-release
it('closing a protected title releases all sessions without a closed notification', async () => {
  const active = new Set<EventTarget>();
  const keys = {
    createSession() {
      const session = Object.assign(new EventTarget(), {
        closed: new Promise<never>(() => {}),
        async generateRequest() {
          active.add(session);
        },
        async close() {
          active.delete(session);
        },
      });

      return session;
    },
  };
  const { player, video } = await protectedView(async () => ({ createMediaKeys: async () => keys }));
  let bound = false;

  Object.defineProperty(video, 'setMediaKeys', {
    value: async (selected: object) => { bound = selected === keys; },
  });

  await vi.waitUntil(() => bound);

  for (const byte of [1, 2]) {
    const initData = new Uint8Array([byte]).buffer;

    video.dispatchEvent(Object.assign(new Event('encrypted'), { initDataType: 'cenc', initData }));
  }

  expect(active.size).toBe(2);
  await player.dispose();
  expect(active.size).toBe(0);
});

// system-setup/ready-dispose-quiet
it('preserves the successful ready result after disposal', async () => {
  const player = watchView().open().setup({});
  const ready = player.ready();

  await ready;
  await player.dispose();

  await expect(ready).resolves.toBeUndefined();
  await expect(player.ready()).resolves.toBeUndefined();
});

// tooling/player-storage-not-forwarded
it('saves the viewer subtitle choice in the supplied storage', async () => {
  const storage = new MemoryStorageBackend();
  const player = watchView().open().setup({ storage });

  await player.ready();
  player.emit('subtitle', { track: null });

  expect(storage.get('nmplayer-language-subtitle')).toBe('off');
});

// system-setup/buffering-releases-screen
it('releases the screen after a buffering player pauses, stops or closes', async () => {
  const { open, engine } = watchView();
  let held = false;
  const wakeLock = {
    acquire: async () => {
      held = true;
    },
    release: async () => {
      held = false;
    },
    isHeld: () => held,
  };

  for (const finish of ['pause', 'stop', 'dispose'] as const) {
    const player = open().setup({ platform: { ...browserPlatform, wakeLock }, wakeLock: 'auto' });

    await start(player);
    expect(held).toBe(true);
    engine.tell({ engine: 'waiting' });
    expect(held).toBe(true);
    await player[finish]();

    expect(held).toBe(false);
    await player.dispose();
  }
});
