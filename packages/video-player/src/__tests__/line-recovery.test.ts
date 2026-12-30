import type { IRealtimeChannel } from '@nomercy-entertainment/nomercy-player-core';
import { parseVttSubtitles } from '@nomercy-entertainment/nomercy-player-core';
import FakeHls from '@nomercy-entertainment/test-support/hls.js';
import { mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { afterEach, expect, it, onTestFinished, vi } from 'vitest';
import { Html5VideoBackend } from '../adapters/video-backend/html5';
import { SOURCE_OUTAGE_BACKOFF_MS } from '../adapters/video-backend/source-outage';
import { NMVideoPlayer } from '../index';
import { resumeTimeOf } from '../player/start-selection';
import { LiveTranscodingPlugin } from '../plugins/live-transcoding';
import { MediaSessionPlugin } from '../plugins/media-session';

const local = 'https://lan.example.com';
const remote = 'https://example.com';
const episode = { id: 'episode', url: '/episode.mp4' };
const players = new Set<NMVideoPlayer>();

function createPlayer() {
  const host = mount('recovery');
  const player = new NMVideoPlayer(host.id);
  const backend = new Html5VideoBackend(host);
  const video = backend.mediaElement();

  players.add(player);
  vi.spyOn(video, 'duration', 'get').mockReturnValue(120);
  vi.spyOn(video, 'readyState', 'get').mockReturnValue(1);

  return {
    player,
    backend,
    video,
  };
}

afterEach(async () => {
  FakeHls.onLoadSource = undefined;
  vi.useRealTimers();

  for (const player of players) {
    await player.dispose();
  }

  players.clear();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

async function session(withMediaSession = false) {
  const rig = createPlayer();

  if (withMediaSession) {
    rig.player.addPlugin(MediaSessionPlugin);
  }

  rig.player.setup({ backendFactory: () => rig.backend, baseUrl: local });
  await rig.player.ready();
  await rig.player.backend('html5');

  return rig;
}

async function conversion(resumeAheadSeconds: number) {
  const { player, backend } = createPlayer();
  let deliver = (_message: string) => {};
  const channel = {
    readyState: 'open',
    send() {},
    close() {},
    off() {},
    on(event, receive) {
      if (event === 'message') {
        deliver = receive;
      }
    },
  } as const satisfies IRealtimeChannel;

  player.setup({ backendFactory: () => backend, websocketFactory: () => channel });
  player.addPlugin(LiveTranscodingPlugin, { wsUrl: 'wss://example.com', resumeAheadSeconds });
  await player.ready();
  const starts: number[] = [];

  vi.spyOn(backend, 'load').mockImplementation(async (_url, options) => {
    starts.push(options?.startTime ?? 0);
  });

  vi.useFakeTimers();

  async function progress(transcodedSeconds: number) {
    deliver(JSON.stringify({ type: 'progress', transcodedSeconds }));
    await vi.advanceTimersByTimeAsync(100);
  }

  return {
    player,
    starts,
    progress,
  };
}

// line-start/resume-before-transcoder
it('Resume waits until the encoder reaches the saved position', async () => {
  const { player, starts, progress } = await conversion(2);
  const progressAtExit = {
    time: 37,
    percentage: 30,
    timestamp: 1000,
  };

  const saved = { ...episode, progress: progressAtExit };
  const pending = player.load(saved, { startAt: resumeTimeOf(saved) ?? 0 });

  await progress(36);
  expect(starts).toEqual([]);
  await progress(39);
  expect(starts).toEqual([37]);
  await pending;
});

// picture/live-start-buffer
it('Playback waits for the configured six seconds of converted video', async () => {
  const { player, starts, progress } = await conversion(6);
  const pending = player.load(episode);

  await progress(5);
  expect(starts).toEqual([]);
  await progress(6);
  expect(starts).toEqual([0]);
  await pending;
});

// picture/route-switch-reroutes
it('Changing the server routes the next request without losing position', async () => {
  const { player, video } = await session();

  await player.load(episode);
  video.currentTime = 27;
  video.dispatchEvent(new Event('timeupdate'));
  expect(player.time()).toBe(27);

  player.baseUrl(remote);
  const request = await player.resolveUrl('/captions.vtt', 'subtitle');

  expect(request.href).toBe('https://example.com/captions.vtt');
  expect(player.time()).toBe(27);
});

// line-start/stall-not-recorded
it('Diagnostics count two waits separated by playback as two stalls', async () => {
  const { player, video } = await session();

  await player.load(episode);
  video.dispatchEvent(new Event('playing'));

  for (const seconds of [11, 23]) {
    video.currentTime = seconds;
    video.dispatchEvent(new Event('waiting'));
    video.dispatchEvent(new Event('waiting'));
    video.dispatchEvent(new Event('playing'));
  }

  expect(player.metrics().decoderStalls).toBe(2);
});

// system-setup/rtt-nullable-number
it('A slow link without a round trip measurement sends undefined', async () => {
  const connection = Object.assign(new EventTarget(), { downlink: 0.4 });
  const original = Object.getOwnPropertyDescriptor(navigator, 'connection');

  Object.defineProperty(navigator, 'connection', { configurable: true, value: connection });

  try {
    const { player } = await session();
    const events: object[] = [];

    player.on('network:slow', (event) => {
      events.push(event);
    });

    connection.dispatchEvent(new Event('change'));

    expect(events).toStrictEqual([{ rttMs: undefined }]);
  } finally {
    if (original) {
      Object.defineProperty(navigator, 'connection', original);
    } else {
      Reflect.deleteProperty(navigator, 'connection');
    }
  }
});

const playlist = { id: 'episode', url: '/playlist.m3u8' };

async function streamEvents(kind: 'native' | 'dash' | 'hls') {
  const { player, backend, video } = await session();
  const events: string[] = [];

  if (kind === 'dash') {
    backend.setStreamResolver(() => ({
      kind,
      attach: async () => {},
      detach() {},
      destroy() {},
      state: () => 'ready',
      on() {},
      off() {},
    }));
  } else if (kind === 'native') {
    vi.spyOn(video, 'canPlayType').mockReturnValue('probably');
  } else {
    FakeHls.onLoadSource = (stream) => stream.fire('hlsManifestParsed');
  }

  backend.on('loadedmetadata', () => {
    events.push('metadata');
  });

  player.on('duration', ({ duration }) => {
    events.push(String(duration));
  });

  player.on('stream:manifest-loaded', () => {
    events.push('manifest');
  });

  player.on('mediaReady', () => {
    events.push(backend.state());
  });

  await player.load(playlist);
  FakeHls.onLoadSource = undefined;

  return events;
}

// picture/native-hls-events
it('Native and custom streams announce the same manifest, duration and ready state', async () => {
  const hls = await streamEvents('hls');
  const native = await streamEvents('native');
  const custom = await streamEvents('dash');

  expect(hls).toContain('manifest');
  expect(hls).toContain('120');
  expect(hls).toContain('metadata');
  expect(hls).toContain('ready');
  expect(native).toEqual(hls);
  expect(custom).toEqual(hls);
});

async function streaming(withMediaSession = false) {
  const rig = await session(withMediaSession);
  const streams: FakeHls[] = [];

  FakeHls.onLoadSource = (source) => {
    streams.push(source);
  };

  rig.player.queue([playlist]);
  await rig.player.load(playlist);
  const [stream] = streams;

  if (!stream)
    throw new Error('Missing HLS source');

  return {
    ...rig,
    stream,
    streams,
  };
}

async function recoverableStream() {
  const events = FakeHls.Events;

  FakeHls.Events = {
    ...events,
    MEDIA_ATTACHED: 'hlsMediaAttached',
    LEVEL_LOADED: 'hlsLevelLoaded',
  };

  onTestFinished(() => {
    FakeHls.Events = events;
  });

  return streaming();
}

// seek/override-gap
it('a manual seek cancels a pending jump over a broken picture', async () => {
  const { player, video, stream } = await recoverableStream();
  const failure = {
    fatal: true,
    type: 'mediaError',
    details: 'bufferAppendError',
  };

  stream.levels = [{ details: { fragments: [{ start: 8 }, { start: 12 }] } }];
  video.currentTime = 9;
  stream.fire('hlsError', failure);
  stream.fire('hlsMediaAttached');
  stream.fire('hlsError', failure);
  await player.time(45);
  expect(video.currentTime).toBe(45);
  stream.fire('hlsMediaAttached');
  expect(video.currentTime).toBe(45);
});

// seek/live-recovery
it('reopening a live stream keeps the fresh live position', async () => {
  const { backend, stream, streams, video } = await recoverableStream();
  const live = { details: { live: true } };

  stream.fire('hlsLevelLoaded', live);
  expect(backend.isLive()).toBe(true);
  video.currentTime = 12;
  vi.spyOn(video, 'readyState', 'get').mockReturnValue(0);

  stream.fire('hlsError', {
    fatal: true,
    type: 'muxError',
    details: 'fragParsingError',
  });

  await vi.waitUntil(() => streams.length === 2);
  streams[1]?.fire('hlsLevelLoaded', live);
  video.currentTime = 85;
  vi.spyOn(video, 'readyState', 'get').mockReturnValue(1);
  video.dispatchEvent(new Event('loadedmetadata'));
  await new Promise<void>((resolve) => setImmediate(resolve));
  expect(video.currentTime).toBe(85);
});

function interrupt(stream: FakeHls, status: number) {
  stream.fire('hlsError', {
    fatal: true,
    type: 'networkError',
    details: 'fragLoadError',
    frag: {
      type: 'main',
      level: 0,
      sn: 7,
    },
    response: { code: status },
  });
}

// picture/video-fetch-fails-is-error
it('A missing video rendition reports a download failure while audio plays', async () => {
  const { backend, stream, video } = await streaming();
  const failures: object[] = [];

  backend.on('stream:error', (error) => {
    failures.push(error);
  });

  video.dispatchEvent(new Event('playing'));
  stream.fire('hlsFragLoaded', { frag: { type: 'audio' } });

  stream.fire('hlsError', {
    fatal: true,
    type: 'networkError',
    details: 'levelLoadError',
    level: 0,
    response: { code: 404 },
  });

  expect(failures).toMatchObject([{
    fatal: true,
    status: 404,
    reason: 'source_missing',
  }]);
});

// picture/hls-fatal-and-events
it('After a fatal HLS error a seek reports both positions and preserves nested cues', async () => {
  const { player, backend, video, stream } = await streaming();
  const attempts: number[] = [];
  const positions: number[] = [];

  backend.on('stream:recovering', ({ attempt }) => {
    attempts.push(attempt);
  });

  player.on('seek', ({ time }) => {
    positions.push(time);
  });

  player.on('seeked', ({ time }) => {
    positions.push(time);
  });

  interrupt(stream, 503);
  expect(attempts).toEqual([1]);
  window.dispatchEvent(new Event('online'));
  stream.fire('hlsFragLoaded');
  await player.time(14);
  video.dispatchEvent(new Event('seeked'));

  const text = 'WEBVTT\n\n00:00:13.000 --> 00:00:16.000\n<b>Open <i>now</i></b>\n';
  const cue = parseVttSubtitles(text).active(14)[0];

  expect(positions).toEqual([14, 14]);

  expect(cue?.payload).toMatchObject({
    text: 'Open now',
    markup: '<b>Open <i>now</i></b>',
    styles: { bold: true, italic: true },
  });
});

// system-setup/reconnect-resumes-on-bus
it('After an outage both the play event and system session resume', async () => {
  const original = Object.getOwnPropertyDescriptor(navigator, 'mediaSession');
  const system = {
    playbackState: 'none',
    setPositionState() {},
    setActionHandler() {},
  };

  Object.defineProperty(navigator, 'mediaSession', { configurable: true, value: system });

  try {
    const { player, video, stream } = await streaming(true);
    const states: string[] = [];

    player.on('play', () => {
      states.push('playing');
    });

    player.on('pause', () => {
      states.push('paused');
    });

    vi.useFakeTimers();
    video.dispatchEvent(new Event('play'));
    video.dispatchEvent(new Event('playing'));

    for (const delay of SOURCE_OUTAGE_BACKOFF_MS) {
      interrupt(stream, 0);
      await vi.advanceTimersByTimeAsync(delay);
    }

    interrupt(stream, 0);
    await vi.waitFor(() => expect(system.playbackState).toBe('paused'));
    window.dispatchEvent(new Event('online'));
    stream.fire('hlsFragLoaded');
    video.dispatchEvent(new Event('playing'));

    expect(states).toEqual(['playing', 'paused', 'playing']);
    expect(system.playbackState).toBe('playing');
    expect(player.playState()).toBe('playing');
  } finally {
    if (original) {
      Object.defineProperty(navigator, 'mediaSession', original);
    } else {
      Reflect.deleteProperty(navigator, 'mediaSession');
    }
  }
});
