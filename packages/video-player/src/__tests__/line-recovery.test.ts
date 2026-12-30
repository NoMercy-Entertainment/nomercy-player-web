import type { IRealtimeChannel } from '@nomercy-entertainment/nomercy-player-core';
import { parseVttSubtitles, PlayerError } from '@nomercy-entertainment/nomercy-player-core';
import FakeHls from '@nomercy-entertainment/test-support/hls.js';
import { mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { afterEach, expect, it, onTestFinished, vi } from 'vitest';
import { Html5VideoBackend } from '../adapters/video-backend/html5';
import { SOURCE_OUTAGE_BACKOFF_MS } from '../adapters/video-backend/source-outage';
import { NMVideoPlayer } from '../index';
import { resumeTimeOf } from '../player/start-selection';
import { DrmPlugin } from '../plugins/drm';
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
  vi.unstubAllGlobals();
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

// line/initial
it('waiting for the first frame does not count as a rebuffer', async () => {
  const { player, video } = await session();

  await player.load(episode);
  video.dispatchEvent(new Event('waiting'));
  video.dispatchEvent(new Event('playing'));
  expect(player.metrics().decoderStalls).toBeNull();
  expect(player.metrics().rebufferRatio ?? 0).toBe(0);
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

// errors/setup
it('the app receives the original fatal code when setup fails', async () => {
  const { player } = createPlayer();
  const codes: string[] = [];
  const failure = new PlayerError({
    code: 'core:media/load-failed',
    severity: 'fatal',
    scope: { kind: 'core' },
  });

  player.on('fatal', ({ error }) => {
    codes.push(error.code);
  });

  player.setup({
    playlist: [episode],
    transformPlaylistItem: () => { throw failure; },
  });

  await expect(player.ready()).rejects.toThrow();
  expect(codes).toEqual([failure.code]);
});

async function licenseSession() {
  const { player, backend } = createPlayer();

  player.setup({
    backendFactory: () => backend,
    baseUrl: remote,
    auth: { credentials: 'include' },
  });

  player.addPlugin(DrmPlugin, {
    keySystem: 'org.w3.clearkey',
    licenseUrl: '/license',
  });

  await player.ready();
  const plugin = player.getPlugin(DrmPlugin);

  if (!plugin)
    throw new Error('Missing license plugin');

  return { player, plugin };
}

// line/credentials
it('license requests keep the configured credentials when the movie changes', async () => {
  const sent: RequestCredentials[] = [];

  vi.stubGlobal('fetch', async (input: RequestInfo | URL, options?: RequestInit) => {
    const request = new Request(input, options);

    sent.push(request.credentials);

    return new Response(new Uint8Array([1]));
  });

  const { player, plugin } = await licenseSession();

  for (const movie of [episode, { id: 'next', url: '/next.mp4' }]) {
    await player.load(movie);
    await plugin.fetchLicense(new ArrayBuffer(8));
  }

  expect(sent).toEqual(['include', 'include']);
});

// errors/license-abort
it('the app can distinguish a canceled license exchange from a failed license', async () => {
  const requests: string[] = [];

  vi.stubGlobal('fetch', async (input: RequestInfo | URL, options?: RequestInit) => {
    const request = new Request(input, options);

    requests.push(request.method);

    return new Promise<Response>((_resolve, reject) => {
      request.signal.addEventListener('abort', () => {
        reject(new DOMException('Canceled', 'AbortError'));
      }, { once: true });
    });
  });

  const { player, plugin } = await licenseSession();
  const pending = plugin.fetchLicense(new ArrayBuffer(8));

  await vi.waitFor(() => expect(requests).toEqual(['POST']));
  player.removePlugin(DrmPlugin);

  await expect(pending).rejects.toMatchObject({
    code: 'core:network/aborted',
  });

  expect(requests).toEqual(['POST']);
});

// errors/repeated-failure
it('two failed opens leave the full playlist available for recovery', async () => {
  const { player, backend } = await session();
  const movies = [episode, { id: 'next', url: '/next.mp4' }];
  const failed: string[] = [];

  player.queue(movies);

  player.on('itemFailed', ({ item }) => {
    failed.push(String(item.id));
  });

  const open = vi.spyOn(backend, 'load').mockRejectedValue(new Error('Cannot open'));

  for (const movie of movies) {
    await expect(player.load(movie)).rejects.toThrow('Cannot open');
  }

  expect(failed).toEqual(['episode', 'next']);
  expect(player.queue().map(({ id }) => id)).toEqual(failed);
  open.mockRestore();
  await player.load(episode);
  expect(backend.state()).toBe('ready');
});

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

// events-and-options/resize
it('video size notifications only reach listeners when dimensions change', async () => {
  const { backend, video } = await session();
  const sizes: number[][] = [];

  backend.on('resize', () => {
    sizes.push([video.videoWidth, video.videoHeight]);
  });

  function resize(columns: number, rows: number) {
    Object.defineProperties(video, {
      videoWidth: { configurable: true, value: columns },
      videoHeight: { configurable: true, value: rows },
    });

    video.dispatchEvent(new Event('resize'));
  }

  resize(640, 360);
  resize(640, 360);
  resize(640, 480);
  resize(720, 480);

  expect(sizes).toEqual([[640, 360], [640, 480], [720, 480]]);
});

// events-and-options/new-source
it('each manifest notification gives the address just opened', async () => {
  const { player } = await session();
  const addresses: string[] = [];
  const next = { id: 'next', url: '/next.m3u8' };

  player.on('stream:manifest-loaded', ({ url }) =>
    addresses.push(url));

  await player.load(playlist);
  await player.load(next);

  expect(addresses).toEqual([local + playlist.url, local + next.url]);
});

function loadedPiece(stream: FakeHls, sn: number | 'initSegment', url: string) {
  const frag = {
    sn,
    url,
    type: 'main',
    duration: sn === 'initSegment'
      ? 0
      : 4,
    stats: { loading: { start: 10, end: 50 } },
  };

  stream.fire('hlsFragLoaded', { frag, payload: new ArrayBuffer(16) });
}

// events-and-options/load-order
it('the app hears the playlist and its segments in playback order', async () => {
  const { player } = await session();
  const addresses: string[] = [];
  const initialization = `${local}/init.mp4`;
  const pieces = [`${local}/first.ts`, `${local}/second.ts`];
  const sources: FakeHls[] = [];

  FakeHls.onLoadSource = (stream) => {
    sources.push(stream);
    stream.fire('hlsManifestParsed');

    loadedPiece(stream, 'initSegment', initialization);
  };

  player.on('stream:manifest-loaded', ({ url }) =>
    addresses.push(url));

  player.on('stream:fragment-loaded', ({ url }) =>
    addresses.push(url));

  await player.load(playlist);
  const [source] = sources;

  if (!source)
    throw new Error('Missing stream');

  for (const [sn, url] of pieces.entries()) {
    loadedPiece(source, sn, url);
  }

  expect(addresses).toEqual([local + playlist.url, initialization, ...pieces]);
});

// events-and-options/level
it('a manual quality change announces the selected level when it plays', async () => {
  const { player, stream } = await streaming();
  const selected: number[] = [];

  stream.levels = [
    { height: 360, bitrate: 500_000 },
    { height: 720, bitrate: 2_000_000 },
  ];

  stream.currentLevel = 0;

  const changes: unknown[] = [];

  player.on('stream:level-switched', (data) =>
    changes.push(data));

  player.on('level-switched', ({ level }) =>
    selected.push(level));

  player.quality(1);
  expect(stream.nextLevel).toBe(1);
  expect(selected).toEqual([]);
  stream.currentLevel = stream.nextLevel;
  stream.fire('hlsLevelSwitched', { level: stream.currentLevel });

  expect(selected).toEqual([1]);
  expect(changes).toEqual([{ level: 1, label: '720p' }]);
});

// events-and-options/reset-stats
it('the new source starts without the old download estimate', async () => {
  const { player, stream } = await streaming();

  stream.bandwidthEstimate = 2_000_000;
  expect(player.bandwidth()).toBe(2_000_000);
  await player.load({ id: 'next', url: '/next.m3u8' });

  expect(player.bandwidth()).toBe(0);
});

// lifetime/late-hls
it('late stream updates cannot publish levels or restart a closed video', async () => {
  const { backend, stream, video } = await streaming();
  const heard: string[] = [];

  backend.on('levels', () =>
    heard.push('levels'));

  backend.on('level-switched', ({ level }) =>
    heard.push(String(level)));

  backend.on('playing', () =>
    heard.push('playing'));

  stream.fire('hlsLevelSwitched', { level: 0 });
  expect(heard).toEqual(['0']);
  backend.dispose();
  stream.fire('hlsManifestParsed', { levels: stream.levels });
  stream.fire('hlsLevelSwitched', { level: 1 });
  await Promise.resolve();

  expect(video.paused).toBe(true);
  expect(heard).toEqual(['0']);
});

// lifetime/other-owner
it('the old owner releases a shared video without resetting its new source', async () => {
  const host = mount('shared');
  const video = document.createElement('video');

  host.append(video);
  vi.spyOn(video, 'readyState', 'get').mockReturnValue(1);
  const previous = new Html5VideoBackend(host);
  const current = new Html5VideoBackend(host);

  try {
    await previous.load(`${local}/first.mp4`);
    await current.load(`${local}/second.mp4`);
    expect(current.mediaElement()).toBe(previous.mediaElement());
    expect(video.src).toBe(`${local}/second.mp4`);
    previous.dispose();

    expect(video.src).toBe(`${local}/second.mp4`);
  } finally {
    current.dispose();
  }
});

// lifetime/cancel-timeout
it('closing during buffering cancels the late timeout error', async () => {
  const { player, backend, video } = await session();
  const errors: string[] = [];

  vi.useFakeTimers();
  vi.spyOn(video, 'paused', 'get').mockReturnValue(false);

  backend.on('error', () =>
    errors.push('error'));

  await backend.load(local + episode.url);
  video.dispatchEvent(new Event('play'));
  video.dispatchEvent(new Event('playing'));
  video.dispatchEvent(new Event('waiting'));
  await vi.advanceTimersByTimeAsync(2000);
  expect(vi.getTimerCount()).toBeGreaterThan(0);
  await player.dispose();
  expect(vi.getTimerCount()).toBe(0);
  await vi.advanceTimersByTimeAsync(150_000);

  expect(errors).toEqual([]);
  expect(vi.getTimerCount()).toBe(0);
});

// errors/stay-quiet
it('an error held for a retry stays silent on the replacement movie', async () => {
  const { player, backend, stream } = await streaming();
  const reports: string[] = [];

  backend.on('stream:recovering', ({ attempt }) =>
    reports.push(`retry ${attempt}`));

  player.on('itemFailed', ({ error }) =>
    reports.push(error.code));

  player.on('error', ({ error }) =>
    reports.push(error.code));

  vi.useFakeTimers();
  interrupt(stream, 503);
  expect(reports).toEqual(['retry 1']);
  const replacement = { ...episode, id: 'next' };

  player.queue([replacement]);
  await player.load(replacement);
  await vi.advanceTimersByTimeAsync(150_000);
  expect(reports).toEqual(['retry 1']);
  expect(player.item()?.id).toBe('next');
});

// line/retry-superseded line/retry-cancel
it('changing movies during playlist backoff cancels the pending request', async () => {
  const { player, backend, video } = await session();
  const requests: string[] = [];
  const attempts: number[] = [];
  const streams: FakeHls[] = [];
  const ready = vi.spyOn(video, 'readyState', 'get').mockReturnValue(0);

  FakeHls.onLoadSource = (source, url) => {
    streams.push(source);
    requests.push(url);
  };

  backend.on('stream:recovering', ({ attempt }) =>
    attempts.push(attempt));

  player.queue([playlist]);
  const opening = player.load(playlist);
  const stream = await vi.waitUntil(() => streams[0]);

  vi.useFakeTimers();

  stream.fire('hlsError', {
    fatal: true,
    type: 'networkError',
    details: 'manifestLoadError',
    response: { code: 503 },
  });

  expect(attempts).toEqual([1]);
  const replacement = { id: 'next', url: '/next.m3u8' };

  ready.mockReturnValue(1);
  player.queue([replacement]);
  const switched = player.load(replacement);

  await vi.advanceTimersByTimeAsync(20_000);
  expect(requests).toEqual([`${local}/playlist.m3u8`, `${local}/next.m3u8`]);
  video.dispatchEvent(new Event('loadedmetadata'));
  await Promise.all([opening, switched]);
  expect(player.item()?.id).toBe('next');
});

// errors/reset
it('a healthy replacement plays after a terminal source failure', async () => {
  const { player, backend, video } = await session();
  const failures: string[] = [];

  player.on('itemFailed', ({ error }) =>
    failures.push(error.code));

  vi.spyOn(backend, 'load').mockRejectedValueOnce(new Error('Cannot open'));
  await expect(player.load(episode)).rejects.toThrow('Cannot open');
  expect(failures).toHaveLength(1);
  const next = { id: 'next', url: '/next.mp4' };

  player.queue([next]);
  await player.load(next);
  await player.play();
  video.dispatchEvent(new Event('playing'));
  video.currentTime = 3;
  video.dispatchEvent(new Event('timeupdate'));
  expect(player.playState()).toBe('playing');
  expect(player.time()).toBe(3);
  expect(failures).toHaveLength(1);
});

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
