import type {
  HlsConfig,
  LoaderCallbacks,
  LoaderConfiguration,
  LoaderContext,
} from 'hls.js';
import { createRequire } from 'node:module';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Html5VideoBackend } from '../adapters/video-backend/html5';

// Keep the installed parser and adaptive controller. Only the transport and decoder are fake.
const path = createRequire(import.meta.url).resolve('hls.js/dist/hls.mjs');
const engine = await vi.importActual<typeof import('hls.js')>(path);
const master = 'https://example.com/master.m3u8';
const playlist = [
  '#EXTM3U',
  '#EXT-X-I-FRAME-STREAM-INF:BANDWIDTH=64000,URI="preview.m3u8",RESOLUTION=320x180',
  '#EXT-X-STREAM-INF:BANDWIDTH=96000,CODECS="mp4a.40.2"',
  'audio.m3u8',
  '#EXT-X-STREAM-INF:BANDWIDTH=200000,RESOLUTION=640x360,CODECS="avc1.42001e"',
  'low.m3u8',
  '#EXT-X-STREAM-INF:BANDWIDTH=600000,RESOLUTION=960x540,CODECS="avc1.42001e"',
  'middle.m3u8',
  '#EXT-X-STREAM-INF:BANDWIDTH=6000000,RESOLUTION=1920x1080,CODECS="avc1.640028"',
  'high.m3u8',
].join('\n');

class PlaylistLoader extends engine.XhrLoader {
  override load(
    context: LoaderContext,
    _config: LoaderConfiguration,
    callbacks: LoaderCallbacks<LoaderContext>,
  ): void {
    if (context.url !== master) return;

    queueMicrotask(() => {
      callbacks.onSuccess({ url: master, data: playlist }, this.stats, context, null);
    });
  }
}

let opened: Stream | undefined;

class Stream extends engine.default {
  constructor(config: Partial<HlsConfig>) {
    super({ ...config, loader: PlaylistLoader });
    opened = this;
  }

  static override isSupported(): boolean {
    return true;
  }

  override attachMedia(): void {}
  override startLoad(): void {}
}

let backend: Html5VideoBackend;

beforeEach(() => {
  vi.doMock('hls.js', () => ({ default: Stream }));
  vi.stubGlobal('MediaSource', { isTypeSupported: () => true });
  backend = new Html5VideoBackend(document.body.appendChild(document.createElement('div')));
});

afterEach(() => {
  backend.dispose();
  opened = undefined;
  vi.useRealTimers();
  vi.doUnmock('hls.js');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

async function open() {
  const video = backend.mediaElement();

  vi.spyOn(video, 'readyState', 'get').mockReturnValue(4);
  vi.spyOn(video, 'paused', 'get').mockReturnValue(false);
  await backend.load(master);
  const stream = opened;

  if (!(stream instanceof Stream))
    throw new TypeError('Expected the adaptive stream');

  await vi.waitFor(() => expect(backend.qualityLevels().length).toBeGreaterThan(0));
  vi.spyOn(stream, 'media', 'get').mockReturnValue(video);

  vi.spyOn(stream, 'mainForwardBufferInfo', 'get').mockReturnValue({
    start: 0,
    end: 3,
    len: 3,
    bufferedIndex: 0,
  });

  return stream;
}

// quality/trick-play
it('The key frame preview stays out of normal quality choices', async () => {
  await open();
  const heights = backend.qualityLevels().map((level) => level.height);

  expect(heights).toEqual([360, 540, 1080]);
});

// quality/audio-only-switch
it('A bandwidth drop keeps video when the manifest also offers cheaper audio alone', async () => {
  const stream = await open();

  stream.bandwidthEstimate = 10_000_000;
  expect(stream.levels[stream.nextAutoLevel]?.height).toBe(1080);
  stream.bandwidthEstimate = 100_000;
  expect(stream.levels[stream.nextAutoLevel]?.height).toBe(360);
});

async function slowSegment() {
  const stream = await open();
  const fragment = new engine.Fragment(engine.PlaylistLevelType.MAIN, master);
  const canceled: number[] = [];

  vi.useFakeTimers();
  fragment.level = 2;
  fragment.sn = 4;
  fragment.duration = 4;
  fragment.stats.loading.start = performance.now();
  fragment.stats.loading.first = fragment.stats.loading.start + 100;
  fragment.stats.loaded = 300_000;
  fragment.stats.total = 3_000_000;

  stream.on(engine.Events.FRAG_LOAD_EMERGENCY_ABORTED, (_event, data) => {
    canceled.push(data.frag.level);
  });

  stream.trigger(engine.Events.FRAG_LOADING, { frag: fragment, targetBufferTime: 3 });
  await vi.advanceTimersByTimeAsync(2_500);

  return { stream, canceled };
}

// quality/slow-request
it('A segment that cannot arrive in time gives way to a cheaper video stream', async () => {
  const { stream } = await slowSegment();

  expect(stream.levels[stream.loadLevel]?.height).toBeLessThan(1080);
});

// quality/cancel-once
it('One slow segment attempt produces only one cancellation', async () => {
  const { canceled } = await slowSegment();

  await vi.advanceTimersByTimeAsync(5_000);
  expect(canceled).toEqual([2]);
});

// quality/slow-abort
it('The next automatic choice avoids the level just abandoned', async () => {
  const { stream, canceled } = await slowSegment();

  expect(canceled).toEqual([2]);
  expect(stream.levels[stream.nextAutoLevel]?.height).toBeLessThan(1080);
});

function downloaded(stream: Stream, level: number, sequence: number, speed: number) {
  const frag = new engine.Fragment(engine.PlaylistLevelType.MAIN, master);
  const bitrate = stream.levels[level]?.bitrate;

  if (!bitrate)
    throw new RangeError('Missing video level');

  frag.sn = sequence;
  frag.level = level;
  frag.duration = 4;
  frag.start = sequence * frag.duration;
  frag.stats.loaded = bitrate * frag.duration / 8;
  frag.stats.total = frag.stats.loaded;
  frag.stats.loading.start = performance.now();
  frag.stats.loading.first = frag.stats.loading.start + 50;
  frag.stats.loading.end = frag.stats.loading.first + 1000 * frag.stats.loaded * 8 / speed;
  frag.stats.parsing.end = frag.stats.loading.end;

  stream.trigger(engine.Events.FRAG_LOADED, {
    frag,
    part: null,
    payload: new ArrayBuffer(0),
    networkDetails: null,
  });

  stream.trigger(engine.Events.FRAG_BUFFERED, {
    frag,
    stats: frag.stats,
    id: frag.type,
    part: null,
  });

  return stream.nextAutoLevel;
}

// quality/empty-buffer
it('An empty buffer drops the next request to the lowest bitrate', async () => {
  const stream = await open();

  expect(downloaded(stream, 2, 0, 10_000_000)).toBe(2);

  vi.spyOn(stream, 'mainForwardBufferInfo', 'get').mockReturnValue({
    start: 3,
    end: 3,
    len: 0,
    bufferedIndex: -1,
  });

  backend.mediaElement().dispatchEvent(new Event('waiting'));
  expect(stream.nextAutoLevel).toBe(0);
});

// quality/switch-interval
it('A fluctuating connection avoids switching at every fragment', async () => {
  const stream = await open();
  const choices: number[] = [];
  let level = 1;

  vi.useFakeTimers();

  for (const [sequence, speed] of [10_000_000, 2_000_000, 10_000_000, 2_000_000].entries()) {
    await vi.advanceTimersByTimeAsync(4_000);
    level = downloaded(stream, level, sequence, speed);
    choices.push(level);
  }

  const switches = choices.filter((choice, index) =>
    index > 0 && choice !== choices[index - 1]);

  expect(choices[0]).toBe(2);
  expect(choices).toContain(1);
  expect(switches.length).toBeLessThan(3);
});

// quality/rapid-upgrades
it('Two quick speed increases do not cause back-to-back upgrades', async () => {
  const stream = await open();

  vi.useFakeTimers();
  expect(downloaded(stream, 0, 0, 4_000_000)).toBe(1);
  await vi.advanceTimersByTimeAsync(4_000);
  expect(downloaded(stream, 1, 1, 30_000_000)).toBe(1);
});
