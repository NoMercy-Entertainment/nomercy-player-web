// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  ReasonCode,
  SourceRefused,
  SourceVersion,
} from '@nomercy-entertainment/nomercy-player-core';
import type { Mock } from 'vitest';
import type { VideoPlayerConfig } from '../types';
import { mediaFormatError, PlayerError } from '@nomercy-entertainment/nomercy-player-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Html5VideoBackend } from '../adapters/video-backend/html5';
import { DEFAULT_RECOVERY_LIMITS } from '../adapters/video-backend/recovery-limits';
import { SOURCE_OUTAGE_BACKOFF_MS } from '../adapters/video-backend/source-outage';
import { NMVideoPlayer } from '../index';

interface FakeLevel {
  uri: string;
  bitrate: number;
  width: number;
  height: number;
  frameRate: number;
  attrs: { CODECS: string };
  details?: {
    fragments: Array<{
      start: number;
      duration: number;
      url: string;
    }>;
  };
  loadError?: number;
  supportedResult?: { decodingInfoResults: Array<{ smooth: boolean }> };
}

interface HlsFailure {
  frag?: {
    type: 'main';
    level: number;
    start: number;
    duration: number;
    sn: number;
  };
  fatal: boolean;
  type: string;
  details: string;
  response?: { code: number };
  level?: number;
}

type HlsPayload = HlsFailure | { levels: FakeLevel[] } | { level: number };
type HlsListener = (event: string, data?: HlsPayload) => void;

interface FakeHls {
  levels: FakeLevel[];
  currentLevel: number;
  startLevel: number;
  loadLevel: number;
  nextLevel: number;
  nextAutoLevel: number;
  autoLevelEnabled: boolean;
  autoLevelCapping: number;
  bandwidthEstimate: number;
  audioTrack: number;
  subtitleTrack: number;
  config: { startPosition?: number };
  liveSyncPosition: number | null;
  loads: number;
  loadedFrom: Array<number | undefined>;
  fire: (event: string, data?: HlsPayload) => void;
}

const created = vi.hoisted((): FakeHls[] => []);

vi.mock('hls.js', () => {
  class Hls implements FakeHls {
    static isSupported = (): boolean => true;
    static ErrorTypes = {
      NETWORK_ERROR: 'networkError',
      MEDIA_ERROR: 'mediaError',
      KEY_SYSTEM_ERROR: 'keySystemError',
    };

    static Events = {
      ERROR: 'error',
      MANIFEST_LOADED: 'manifestLoaded',
      MANIFEST_PARSED: 'manifestParsed',
      FRAG_LOADED: 'fragLoaded',
      AUDIO_TRACK_SWITCHED: 'audioTrackSwitched',
      LEVEL_SWITCHING: 'levelSwitching',
      LEVEL_SWITCHED: 'levelSwitched',
      MEDIA_ATTACHED: 'mediaAttached',
    };

    levels: FakeLevel[] = [];
    liveSyncPosition: number | null = null;
    loadedFrom: Array<number | undefined> = [];
    audioTracks = [{ name: 'English' }, { name: 'Commentary' }];
    audioTrack = 0;
    subtitleTracks = [
      {
        name: 'English',
        lang: 'en',
      },
      {
        name: 'Dutch',
        lang: 'nl',
      },
    ];

    subtitleTrack = -1;
    currentLevel = -1;
    startLevel = -1;
    autoLevelCapping = -1;
    nextAutoLevel = -1;
    autoLevelEnabled = true;
    bandwidthEstimate = 40_000_000;
    loads = 0;
    private _loadLevel = -1;
    private _nextLevel = -1;
    private readonly _listeners: Array<[string, HlsListener]> = [];

    get loadLevel(): number {
      return this._loadLevel;
    }

    /** Like hls.js: a level that is set is held, and -1 gives the choice back. */
    set loadLevel(index: number) {
      this._loadLevel = index;
      this.autoLevelEnabled = index === -1;
    }

    get nextLevel(): number {
      return this._nextLevel;
    }

    set nextLevel(index: number) {
      this._nextLevel = index;
      this.autoLevelEnabled = index === -1;
    }

    constructor(readonly config: { startPosition?: number }) {
      created.push(this);
    }

    on(event: string, listener: HlsListener): void {
      this._listeners.push([event, listener]);
    }

    fire(event: string, data?: HlsPayload): void {
      this._listeners
        .filter(([name]) => name === event)
        .forEach(([, listener]) => listener(event, data));
    }

    startLoad(position?: number): void {
      this.loads += 1;
      this.loadedFrom.push(position);
    }

    loadSource(): void {}
    attachMedia(): void {}
    detachMedia(): void {}
    stopLoad(): void {}
    destroy(): void {}
    recoverMediaError(): void {}
  }

  return { default: Hls };
});

const PLAYER_ID = 'failure-reasons';
const FILE = 'https://media.example.com/film.mp4';
const PLAYLIST = 'https://media.example.com/film.m3u8';

const SOUND = 'mp4a.40.2';
const OTHER_SOUND = 'ec-3';
const HEVC = 'hvc1.1.6.L120.90';
const H264 = 'avc1.640028';

function level(video: string, sound = SOUND, height = 1080): FakeLevel {
  return {
    uri: `https://media.example.com/${video}-${sound}-${height}.m3u8`,
    bitrate: height * 4_000,
    width: height * 16 / 9,
    height,
    frameRate: 24,
    attrs: { CODECS: `${video},${sound}` },
  };
}

/** What a browser would report about the element while it plays. */
interface Playing {
  seconds: number;
  bufferedTo: number;
  shown: number;
  dropped: number;
  soundBytes: number;
  isPaused: boolean;
}

let player: NMVideoPlayer;
let backend: Html5VideoBackend;
let element: HTMLVideoElement;
let playing: Playing;
let mediaError: { code: number; message: string } | null;
let refusedCodecs: string[];
let refusedHeight: number | undefined;
let refusals: SourceRefused[];
let failures: Array<ReasonCode | undefined>;
let ask: Mock<typeof fetch>;

function describeElement(): void {
  Object.defineProperties(element, {
    paused: { configurable: true, get: () => playing.isPaused },
    // Under hls.js the element is empty until the newest instance loads a level.
    readyState: {
      configurable: true,
      get: () =>
        created.at(-1)?.loads === 0
          ? 0
          : 4,
    },
    videoWidth: { configurable: true, get: () => 1920 },
    videoHeight: { configurable: true, get: () => 1080 },
    error: { configurable: true, get: () => mediaError },
    webkitAudioDecodedByteCount: { configurable: true, get: () => playing.soundBytes },
    currentTime: {
      configurable: true,
      get: () => playing.seconds,
      set: (seconds: number) => {
        playing.seconds = seconds;
      },
    },
    buffered: {
      configurable: true,
      get: () => ({
        length: 1,
        start: () => 0,
        end: () => playing.bufferedTo,
      }),
    },
  });

  Object.assign(element, {
    requestVideoFrameCallback: () => 1,
    getVideoPlaybackQuality: () => ({
      totalVideoFrames: playing.shown + playing.dropped,
      droppedVideoFrames: playing.dropped,
    }),
  });

  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 3840, 2160));
}

/** Plays on: every second adds `change` to what the browser reports. */
async function watch(seconds: number, change: Partial<Playing> = {}): Promise<void> {
  const step = {
    seconds: 1,
    bufferedTo: 1,
    shown: 24,
    dropped: 0,
    soundBytes: 4_000,
    ...change,
  };

  for (let i = 0; i < seconds; i++) {
    playing.seconds += step.seconds;
    playing.bufferedTo += step.bufferedTo;
    playing.shown += step.shown;
    playing.dropped += step.dropped;
    playing.soundBytes += step.soundBytes;
    await vi.advanceTimersByTimeAsync(1_000);
  }
}

async function open(url: string): Promise<void> {
  player.queue([{
    id: 'film',
    title: 'Film',
    url,
  }]);

  await player.load(player.queue()[0]!);
  element.dispatchEvent(new Event('playing'));
}

async function parse(hls: FakeHls, levels: FakeLevel[], current = 0): Promise<void> {
  // Every hls.js makes its own levels, and writes on them.
  hls.levels = levels.map((parsed) => ({ ...parsed }));
  hls.currentLevel = current;
  hls.fire('manifestParsed');
  await vi.waitUntil(() => hls.loads > 0);
  element.dispatchEvent(new Event('loadedmetadata'));
  await vi.advanceTimersByTimeAsync(0);
}

async function openPlaylist(levels: FakeLevel[], current = 0): Promise<FakeHls> {
  const opened = open(PLAYLIST);
  const hls = await vi.waitUntil(() => created[0]);

  await parse(hls, levels, current);
  await opened;

  return hls;
}

const LADDER = [level(HEVC), level(H264)];
/** In the order of hls.js: by height first. */
const SIZES = [level(HEVC, SOUND, 720), level(H264, SOUND, 720), ...LADDER];
let told: string[];

/** The version of an offer that one level of a playlist is. */
function versionOf({ uri, bitrate, width, height, frameRate, attrs }: FakeLevel): SourceVersion {
  const isHevc = attrs.CODECS.startsWith(HEVC);

  return {
    id: isHevc
      ? `hevc-${height}`
      : `h264-${height}`,
    url: PLAYLIST,
    variantUri: uri,
    container: 'hls_fmp4',
    bitrate,
    video: {
      codec: isHevc
        ? 'H265'
        : 'H264',
      width,
      height,
      frameRate,
      bitDepth: 8,
      range: 'sdr',
    },
    sound: [{
      codec: 'Aac',
      channels: 2,
    }],
  };
}

/** Plays the offer of a playlist with `levels`; `current` counts the levels that stay open. */
async function openOffer(
  versions: SourceVersion[],
  levels: FakeLevel[] = LADDER,
  current = 0,
): Promise<FakeHls> {
  told = [];
  vi.stubGlobal('MediaSource', { isTypeSupported: () => true });

  player.on('source:chosen', ({ id }) =>
    told.push(`chosen ${id}`));

  player.on('source:switched', ({ from, to }) =>
    told.push(`switched ${from} ${to}`));

  player.queue([{
    id: 'film',
    title: 'Film',
    offer: {
      id: 'offer-1',
      versions,
      targets: [],
    },
  }]);

  const opened = player.load(player.queue()[0]!);
  const hls = await vi.waitUntil(() => created[0]);

  await parse(hls, levels, current);
  await opened;
  element.dispatchEvent(new Event('playing'));

  return hls;
}

/** The playlist opens again, with `current` on screen. */
async function openNext(current: number, levels: FakeLevel[] = LADDER): Promise<FakeHls> {
  const count = created.length;
  const hls = await vi.waitUntil(() => created[count]);

  await parse(hls, levels, current);

  return hls;
}

/** hls.js fetches `index` first, and says that it switched when that level is on screen. */
function show(hls: FakeHls, index: number): void {
  hls.fire('levelSwitching', { level: index });
  hls.currentLevel = index;
  hls.fire('levelSwitched', { level: index });
}

function fail(
  hls: FakeHls,
  type: string,
  details: string,
  { status, ...place }: { status?: number | undefined; level?: number } = {},
): void {
  hls.fire('error', {
    fatal: true,
    type,
    details,
    ...place,
    ...(status === undefined
      ? {}
      : { response: { code: status } }),
  });
}

async function failElement(code: number, message = 'the browser says so'): Promise<void> {
  mediaError = {
    code,
    message,
  };

  element.dispatchEvent(new Event('error'));
  await vi.advanceTimersByTimeAsync(0);
}

async function setUp(options: Pick<VideoPlayerConfig, 'hdrOnSdr'> = {}): Promise<void> {
  document.body.innerHTML = `<div id="${PLAYER_ID}"></div>`;
  backend = new Html5VideoBackend(document.body.appendChild(document.createElement('div')));
  element = backend.mediaElement();
  describeElement();

  player = new NMVideoPlayer(PLAYER_ID).setup({
    backendFactory: () => backend,
    fetch: ask,
    startBitrateLimit: 100_000_000,
    ...options,
  });

  await player.ready();

  player.on('source:refused', (refusal) =>
    refusals.push(refusal));

  player.on('itemFailed', ({ error }) =>
    failures.push(error.reason));
}

beforeEach(async () => {
  vi.useFakeTimers();
  created.length = 0;
  refusals = [];
  failures = [];
  refusedCodecs = [];
  refusedHeight = undefined;
  mediaError = null;

  playing = {
    seconds: 0,
    bufferedTo: 30,
    shown: 0,
    dropped: 0,
    soundBytes: 0,
    isPaused: false,
  };

  Object.defineProperty(navigator, 'mediaCapabilities', {
    configurable: true,
    value: {
      decodingInfo: async ({ video, audio }: MediaDecodingConfiguration) => {
        const type = `${video?.contentType ?? ''} ${audio?.contentType ?? ''}`;

        return {
          supported: !refusedCodecs.some((codec) => type.includes(codec)) &&
            (refusedHeight === undefined || video?.height !== refusedHeight),
          smooth: true,
          powerEfficient: true,
        };
      },
    },
  });

  ask = vi.fn<typeof fetch>(async () => new Response(null, { status: 200 }));
  await setUp();
});

afterEach(async () => {
  await player.dispose();
  Reflect.deleteProperty(navigator, 'mediaCapabilities');
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('a source that does not come out as it should', () => {
  it('goes on in another level when a playlist shows no picture', async () => {
    await openPlaylist([level(HEVC), level(H264)]);
    await watch(7, { shown: 0 });
    await parse(await vi.waitUntil(() => created[1]), [level(HEVC), level(H264)]);

    expect([refusals, created[1]?.startLevel, failures]).toMatchObject([
      [{
        id: '0',
        part: 'video_decoder',
        verdict: { reason: 'measured_black_picture' },
      }],
      1,
      [],
    ]);
  });

  it('remembers it, so the same values are refused before the next start', async () => {
    await openPlaylist([level(HEVC), level(H264)]);
    await watch(7, { shown: 0 });

    const judged = async (url: string): Promise<string | undefined> => (await player.judge({
      id: 'again',
      url,
      container: 'hls_fmp4',
      bitrate: 4_320_000,
      video: {
        codec: 'H265',
        codecTag: HEVC,
        bitDepth: 8,
        range: 'sdr',
        width: 1920,
        height: 1080,
        frameRate: 24,
        bitrate: 4_320_000,
      },
      sound: [],
    })).video_decoder?.reason;

    expect([await judged(PLAYLIST), await judged(FILE)])
      .toEqual(['measured_black_picture', 'system_says_smooth']);
  });

  it('names the verdict that already said no, and not what was measured', async () => {
    refusedCodecs = ['hvc1', 'hev1'];
    await openPlaylist([level(HEVC), level(H264)]);
    refusals = [];
    await watch(7, { shown: 0 });

    expect(refusals.map(({ verdict }) => verdict.reason)).toEqual(['video_codec_missing']);
  });

  it('goes on in a level with other sound when nothing is heard', async () => {
    await openPlaylist([level(H264, OTHER_SOUND), level(H264)]);
    await watch(7, { soundBytes: 0 });
    await vi.waitUntil(() => created[1]);

    expect(refusals).toMatchObject([
      { part: 'sound_output', verdict: { reason: 'measured_no_sound' } },
    ]);
  });

  it('keeps a silent picture when every level has the same sound', async () => {
    await openPlaylist([level(HEVC), level(H264)]);
    await watch(20, { soundBytes: 0 });

    expect([refusals.length, created.length, failures]).toEqual([1, 1, []]);
  });

  it('goes to a smaller level when frames are dropped, without a new start', async () => {
    const hls = await openPlaylist([level(H264, SOUND, 720), level(H264)], 1);

    await watch(14, { shown: 12, dropped: 12 });

    expect([hls.autoLevelCapping, created.length, refusals]).toEqual([0, 1, []]);
  });

  it('keeps a level the viewer picked when frames are dropped', async () => {
    const hls = await openPlaylist([level(H264, SOUND, 720), level(H264)], 1);

    hls.autoLevelEnabled = false;
    await watch(14, { shown: 12, dropped: 12 });

    expect(hls.autoLevelCapping).toBe(-1);
  });

  it.each([
    ['a plain file', FILE],
    ['the player of Safari', PLAYLIST],
  ])('tells the app when %s stands still with data in the buffer', async (_name, url) => {
    vi.spyOn(element, 'canPlayType').mockReturnValue('maybe');
    await open(url);
    await watch(3);
    // The recovery nudge comes first; the ten frozen seconds count from there.
    await watch(16, { seconds: 0, shown: 0 });

    expect([refusals, failures, created.length]).toMatchObject([
      [{
        id: '0',
        verdict: { reason: 'measured_decode_error' },
      }],
      ['measured_decode_error'],
      0,
    ]);

    expect(refusals.map((refusal) => refusal.part)).toEqual([undefined]);
  });

  // errors/no-blame-offline
  it('an offline device does not disqualify a playable rendition', async () => {
    const stream = await openPlaylist([level(H264, SOUND, 720), level(H264)]);
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

    window.dispatchEvent(new Event('offline'));
    playing.bufferedTo = 0;
    fail(stream, 'networkError', 'fragLoadError');

    await watch(20, {
      seconds: 0,
      bufferedTo: 0,
      shown: 0,
    });

    online.mockRestore();
    window.dispatchEvent(new Event('online'));
    stream.fire('fragLoaded');
    await watch(3);
    expect([refusals, failures, created.length]).toEqual([[], [], 1]);
  });

  it('blames no source when the network brings no data', async () => {
    await open(FILE);
    playing.bufferedTo = 0;

    await watch(20, {
      seconds: 0,
      bufferedTo: 0,
      shown: 0,
    });

    expect([refusals, failures]).toEqual([[], []]);
  });

  // errors/focus-wait
  it('a temporary system pause does not turn into a stall failure', async () => {
    await open(FILE);
    await watch(3);
    playing.isPaused = true;
    element.dispatchEvent(new Event('pause'));

    await watch(150, {
      seconds: 0,
      bufferedTo: 0,
      shown: 0,
    });

    playing.isPaused = false;
    element.dispatchEvent(new Event('play'));
    await watch(3);
    expect([refusals, failures]).toEqual([[], []]);
  });

  it('blames no source for the time the machine slept', async () => {
    await open(FILE);
    await watch(3);
    const awake = performance.now();

    vi.spyOn(performance, 'now').mockReturnValue(awake + 60_000);
    await watch(1, { seconds: 0, shown: 0 });

    expect(refusals).toEqual([]);
  });

  it('believes no count of zero from a browser that did show a frame', async () => {
    Object.assign(element, {
      requestVideoFrameCallback: (shown: () => void) => {
        shown();

        return 1;
      },
    });

    await open(FILE);
    element.dispatchEvent(new Event('seeking'));
    await watch(8, { shown: 0 });

    expect(refusals).toEqual([]);
  });
});

describe('a playlist that an offer names the versions of', () => {
  const versions = LADDER.map(versionOf);
  const sizes = SIZES.map(versionOf);

  function steeringOf(hls: FakeHls): object {
    return {
      start: hls.startLevel,
      cap: hls.autoLevelCapping,
      isAutomatic: hls.autoLevelEnabled,
      isOpen: hls.levels.map(({ supportedResult }) =>
        supportedResult?.decodingInfoResults[0]?.smooth),
    };
  }

  it('leaves the sizes of one codec to hls.js, as without an offer', async () => {
    const plain = steeringOf(await openPlaylist(SIZES, 2));

    created.length = 0;

    expect(steeringOf(await openOffer(sizes, SIZES, 2))).toEqual(plain);

    expect(plain).toMatchObject({
      isAutomatic: true,
      isOpen: [true, false, true, false],
    });
  });

  it('names the versions when the line gets slow and comes back, without a new load', async () => {
    const hls = await openOffer(sizes, SIZES, 2);

    show(hls, 2);
    hls.bandwidthEstimate = 3_500_000;
    show(hls, 0);
    hls.bandwidthEstimate = 40_000_000;
    show(hls, 2);

    expect([told, created.length]).toEqual([
      ['chosen hevc-1080', 'switched hevc-1080 hevc-720', 'switched hevc-720 hevc-1080'],
      1,
    ]);
  });

  function listed(): number[] {
    return player.qualityLevels().map(({ index }) => index);
  }

  /** The screen says it changed, and the player takes its quiet time. */
  async function turnScreen(): Promise<void> {
    const screens: ReadonlyArray<unknown> = [globalThis.screen];

    screens
      .filter((screen): screen is Pick<EventTarget, 'dispatchEvent'> =>
        typeof screen === 'object' && screen !== null && 'dispatchEvent' in screen)
      .forEach((screen) =>
        screen.dispatchEvent(new Event('change')));

    await vi.advanceTimersByTimeAsync(1_000);
  }

  it('keeps every level, and shows and starts only what the offer leaves open', async () => {
    refusedCodecs = ['hvc1', 'hev1'];
    const hls = await openOffer(sizes, SIZES, 3);
    const all = player.qualityLevels({ includeUnsupported: true });

    expect([hls.levels.length, listed(), hls.startLevel]).toEqual([4, [1, 3], 3]);
    expect(all.map(({ supported }) => supported)).toEqual([false, true, false, true]);
    expect(told).toEqual(['chosen h264-1080']);
  });

  it('shows the picked level of a list with blocked levels in it', async () => {
    refusedCodecs = ['hvc1', 'hev1'];
    await openOffer(sizes, SIZES, 3);

    player.quality(3);

    expect(player.quality()).toMatchObject({
      index: 3,
      track: { index: 3 },
    });
  });

  it('gives the choice back when the viewer picks a blocked level', async () => {
    refusedCodecs = ['hvc1', 'hev1'];
    const hls = await openOffer(sizes, SIZES, 3);

    player.quality(2);

    expect([hls.nextLevel, hls.autoLevelEnabled, player.quality()]).toEqual([-1, true, 'auto']);
  });

  it('takes a level back after a screen change, at the next fragment', async () => {
    const heights = [level(HEVC, SOUND, 720), level(HEVC)];

    refusedHeight = 1080;
    const hls = await openOffer(heights.map(versionOf), heights, 0);
    const before = listed();

    refusedHeight = undefined;
    await turnScreen();

    expect([before, listed(), hls.nextAutoLevel, hls.nextLevel, created.length])
      .toEqual([[0], [0, 1], 1, -1, 1]);

    expect([told, refusals.map(({ id }) => id)])
      .toEqual([['chosen hevc-720'], ['hevc-1080']]);
  });

  it('does not enter a version again that failed', async () => {
    const hls = await openOffer(sizes, SIZES, 2);
    const next = openNext(1, SIZES);

    fail(hls, 'mediaError', 'bufferIncompatibleCodecsError');
    await next;

    expect(listed()).toEqual([0, 1, 3]);
  });

  it('refuses the level that did not load, and not the one on screen', async () => {
    const hls = await openOffer(sizes, SIZES, 0);
    const next = openNext(0, SIZES);

    for (let i = 0; i < 10; i++) {
      fail(hls, 'networkError', 'levelLoadError', {
        status: 404,
        level: 2,
      });

      await vi.advanceTimersByTimeAsync(60_000);
    }

    await next;

    expect(listed()).toEqual([0, 1, 3]);
  });

  it('leaves the levels to hls.js when the version is the whole playlist', async () => {
    const { variantUri, ...whole } = versionOf(level(HEVC));
    const hls = await openOffer([whole]);

    expect([hls.loadLevel, hls.levels.length, told]).toEqual([-1, 2, ['chosen hevc-1080']]);
  });

  it('opens the next version at the same second, with the sound and the speed', async () => {
    const hls = await openOffer(versions);

    const picked = player.audioTrack(1);

    await vi.waitUntil(() => hls.audioTrack === 1);
    hls.fire('audioTrackSwitched');
    await picked;
    player.playbackRate(1.5);
    playing.seconds = 42;
    const next = openNext(0);

    fail(hls, 'mediaError', 'bufferIncompatibleCodecsError');
    const opened = await next;

    await vi.advanceTimersByTimeAsync(0);

    expect([listed(), opened.audioTrack, opened.config.startPosition])
      .toEqual([[1], 1, 42]);

    expect([told, refusals.map(({ id }) => id), failures])
      .toEqual([['chosen hevc-1080', 'switched hevc-1080 h264-1080'], ['hevc-1080'], []]);

    expect(element.playbackRate).toBe(1.5);
  });

  it('keeps the subtitles that were on in the next version', async () => {
    const hls = await openOffer(versions);

    await player.subtitle(1);
    const next = openNext(0);

    fail(hls, 'mediaError', 'bufferIncompatibleCodecsError');
    const opened = await next;

    await vi.advanceTimersByTimeAsync(0);

    expect([opened.subtitleTrack, player.subtitle()]).toMatchObject([1, { index: 1 }]);
  });

  it('starts the next version with the subtitles picked during the switch', async () => {
    const hls = await openOffer(versions);

    await player.subtitle(1);
    const next = openNext(0);

    fail(hls, 'mediaError', 'bufferIncompatibleCodecsError');
    await player.subtitle(0);
    const opened = await next;

    await vi.advanceTimersByTimeAsync(0);

    expect([opened.subtitleTrack, player.subtitle()]).toMatchObject([0, { index: 0 }]);
  });

  it('leaves a stutter to hls.js when a smaller size is in the same playlist', async () => {
    const hls = await openOffer(sizes, SIZES, 2);

    show(hls, 2);

    await watch(40, {
      shown: 12,
      dropped: 12,
    });

    show(hls, 0);

    expect([hls.autoLevelCapping, created.length, told, refusals]).toEqual([
      1,
      1,
      ['chosen hevc-1080', 'switched hevc-1080 hevc-720'],
      [],
    ]);
  });

  it('opens another file when the picture stutters and the playlist has nothing better', async () => {
    const [hevc, h264] = versions;
    const { variantUri, ...file } = h264!;

    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockImplementation((type) =>
      type.includes('mp4')
        ? 'probably'
        : '');

    await openOffer([hevc!, {
      ...file,
      id: 'file',
      url: FILE,
      container: 'mp4',
    }]);

    await watch(40, {
      shown: 12,
      dropped: 12,
    });

    expect([told, element.src, refusals, failures])
      .toEqual([['chosen hevc-1080', 'switched hevc-1080 file'], FILE, [], []]);
  });

  it('goes to a version with other sound when nothing is heard', async () => {
    const [hevc, h264] = versions;

    await openOffer([hevc!, {
      ...h264!,
      sound: [{
        codec: 'Flac',
        channels: 2,
      }],
    }]);

    const next = openNext(0);

    await watch(40, { soundBytes: 0 });
    await next;

    expect([told, failures])
      .toEqual([['chosen hevc-1080', 'switched hevc-1080 h264-1080'], []]);
  });

  it('keeps the picture without an error when every version has the same sound', async () => {
    await openOffer(versions);
    await watch(40, { soundBytes: 0 });

    expect([created.length, failures]).toEqual([1, []]);
  });

  it('keeps the pick of the viewer until it fails, and names that version', async () => {
    const hls = await openOffer(versions);

    player.quality(1);
    hls.currentLevel = 1;

    await watch(40, {
      shown: 12,
      dropped: 12,
    });

    expect([hls.nextLevel, created.length]).toEqual([1, 1]);

    const next = openNext(0);

    fail(hls, 'mediaError', 'bufferIncompatibleCodecsError');

    expect((await next).autoLevelEnabled).toBe(true);

    expect([refusals.map(({ id }) => id), told, player.quality()])
      .toEqual([['h264-1080'], ['chosen hevc-1080', 'switched h264-1080 hevc-1080'], 'auto']);
  });

  it('gives the choice back to hls.js when the viewer picks automatic', async () => {
    const hls = await openOffer(versions);

    player.quality(1);
    player.quality('auto');

    expect([hls.nextLevel, hls.autoLevelEnabled]).toEqual([-1, true]);
  });

  it('shows automatic again when hls.js leaves the pick because it did not load', async () => {
    const hls = await openOffer(sizes, SIZES, 0);

    player.quality(2);
    show(hls, 2);
    const held = player.quality();

    // What hls.js does itself after a 404: it gives the choice back and takes another level.
    hls.loadLevel = -1;
    show(hls, 0);

    expect([held, player.quality(), created.length])
      .toMatchObject([{ index: 2 }, 'auto', 1]);
  });
});

describe('what the viewer does while the same source opens again', () => {
  it('keeps a pause, a sound track and a quality', async () => {
    const hls = await openPlaylist([level(HEVC), level(H264)]);
    const play = vi.spyOn(element, 'play').mockResolvedValue();
    const next = openNext(1);

    fail(hls, 'muxError', 'internalException');
    await player.pause();
    backend.setAudioTrack(1);
    player.quality(1);
    const { audioTrack, loadLevel } = await next;

    await vi.advanceTimersByTimeAsync(0);

    expect([audioTrack, loadLevel, play.mock.calls.length]).toEqual([1, 1, 0]);
  });

  it('keeps the subtitles off when the viewer turns them off', async () => {
    const hls = await openPlaylist([level(HEVC), level(H264)]);

    await player.subtitle(1);
    const next = openNext(1);

    fail(hls, 'muxError', 'internalException');
    await player.subtitle(null);
    const opened = await next;

    await vi.advanceTimersByTimeAsync(0);

    expect([hls.subtitleTrack, opened.subtitleTrack, player.subtitle()]).toEqual([1, -1, null]);
  });

  it('shows automatic again when the level that was picked does not play', async () => {
    const hls = await openPlaylist([level(HEVC), level(H264)]);

    player.quality(0);
    show(hls, 0);
    const next = openNext(1);

    fail(hls, 'mediaError', 'bufferIncompatibleCodecsError');
    show(await next, 1);

    expect([refusals.map(({ id }) => id), player.quality()]).toEqual([['0'], 'auto']);
  });
});

// quality/queued-choice
it('A quality picked during decoder recovery applies when the new stream opens', async () => {
  const hls = await openPlaylist(SIZES, 2);

  show(hls, 2);
  fail(hls, 'mediaError', 'bufferIncompatibleCodecsError');
  player.quality(1);
  const replacement = await vi.waitUntil(() => created[1]);

  await parse(replacement, SIZES, 1);
  expect(replacement.loadLevel).toBe(1);
  expect(player.quality()).toMatchObject({ index: 1 });
});

// quality/append-fallback
it('Repeated empty appends on the same piece lead to a smaller rendition', async () => {
  const levels = [level(H264, SOUND, 360), level(H264)];
  const first = await openPlaylist(levels, 1);
  const empty = {
    type: 'mediaError',
    details: 'bufferAppendNoProgress',
    fatal: false,
    frag: {
      type: 'main',
      level: 1,
      start: 32,
      duration: 4,
      sn: 8,
    },
  } as const satisfies HlsFailure;

  show(first, 1);
  first.fire('error', empty);
  const retry = await vi.waitUntil(() => created[1]);

  await parse(retry, levels, 1);
  show(retry, 1);
  retry.fire('error', empty);
  await vi.advanceTimersByTimeAsync(0);
  const fallback = created[2];

  if (fallback) {
    await parse(fallback, levels, 0);
  }

  expect(fallback?.startLevel ?? retry.nextLevel).toBe(0);
});

// quality/failed-level
it('Exhausting segment retries moves playback to another playable rendition', async () => {
  const levels = [level(H264, SOUND, 360), level(H264)];
  const stream = await openOffer(levels.map(versionOf), levels, 1);
  const request = () => fail(stream, 'networkError', 'fragLoadError', {
    status: 530,
    level: 1,
  });

  show(stream, 1);

  for (const delay of SOURCE_OUTAGE_BACKOFF_MS) {
    request();
    await vi.advanceTimersByTimeAsync(delay);
  }

  expect(stream.loads).toBe(1 + SOURCE_OUTAGE_BACKOFF_MS.length);
  request();
  await vi.advanceTimersByTimeAsync(0);
  const fallback = created[1];

  if (fallback) {
    await parse(fallback, levels, 0);
  }

  expect(fallback?.startLevel ?? stream.nextLevel).toBe(0);
  expect(failures).toEqual([]);
});

describe('a failure after the first load reaches the app one time, with its reason', () => {
  it('reports an origin outage during playback as a server error', async () => {
    const hls = await openPlaylist([level(H264)]);
    const appErrors = vi.fn();

    player.on('itemFailed', appErrors);
    await watch(1);

    for (const delay of SOURCE_OUTAGE_BACKOFF_MS) {
      fail(hls, 'networkError', 'fragLoadError', { status: 530 });
      expect(backend.isRecoveringFromOutage).toBe(true);
      await vi.advanceTimersByTimeAsync(delay);
    }

    expect(appErrors).not.toHaveBeenCalled();
    fail(hls, 'networkError', 'fragLoadError', { status: 530 });

    expect(failures).toEqual(['server_error']);
    expect(refusals).toEqual([]);
  });

  it.each([
    [1, 'stopped_by_user', 0],
    [2, 'network_unreachable', 0],
  ] as const)('MediaError %i is %s', async (code, reason, refused) => {
    await open(FILE);
    await failElement(code);

    expect([failures, refusals.length]).toEqual([[reason], refused]);
  });

  it.each([
    ['Failed to send audio packet for decoding', ['sound_decoder']],
    ['Failed to send video packet for decoding', ['video_decoder']],
    ['the browser says so', [undefined]],
  ])('MediaError 3 ends a file that keeps breaking, and names only what "%s" names', async (message, parts) => {
    await open(FILE);
    await failElement(3, message);

    expect([failures, refusals.length, element.currentTime > 0]).toEqual([[], 0, true]);

    for (let i = 0; i < 5; i++) {
      await failElement(3, message);
    }

    expect([failures, refusals.map(({ part }) => part)]).toEqual([['measured_decode_error'], parts]);
  });

  it.each([
    [200, 'video/x-unknown', 'container_unsupported'],
    [200, 'text/html', 'unexplained_error'],
    [404, '', 'source_missing'],
    [403, '', 'access_denied'],
    [405, '', 'unexplained_error'],
  ] as const)('MediaError 4 with answer %i %s is %s', async (status, contentType, reason) => {
    ask.mockResolvedValue(new Response(null, {
      status,
      headers: { 'content-type': contentType },
    }));

    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('');
    await open(FILE);
    await failElement(4);

    expect([failures, refusals]).toEqual([[reason], []]);
  });

  it.each([
    [404, 'source_missing'],
    [410, 'source_missing'],
    [500, 'server_error'],
    [401, 'access_denied'],
    [403, 'access_denied'],
    [undefined, 'network_unreachable'],
  ] as const)('an hls.js network error with status %s is %s', async (status, reason) => {
    const hls = await openPlaylist([level(H264)]);

    for (let i = 0; i < 12; i++) {
      fail(hls, 'networkError', 'fragLoadError', { status });
    }

    // A refused sign-in first waits for the app to bring a new one.
    // The picture keeps coming from the buffer meanwhile.
    await watch(DEFAULT_RECOVERY_LIMITS.signInSeconds + 1);

    expect([failures, refusals]).toEqual([[reason], []]);
  });

  it('a second hls.js media error is measured_decode_error', async () => {
    const hls = await openPlaylist([level(H264)]);

    fail(hls, 'mediaError', 'bufferAppendError');
    fail(hls, 'mediaError', 'bufferAppendError');

    expect(failures).toEqual(['measured_decode_error']);
  });

  it('a buffer that takes no codec is container_codec_pair_unsupported', async () => {
    const hls = await openPlaylist([level(H264)]);

    fail(hls, 'mediaError', 'bufferIncompatibleCodecsError');

    expect([failures, refusals]).toMatchObject([
      ['container_codec_pair_unsupported'],
      [{ part: 'container' }],
    ]);
  });

  it('a mux error that comes back is source_corrupt', async () => {
    fail(await openPlaylist([level(H264)]), 'muxError', 'fragParsingError');
    const again = await vi.waitUntil(() => created[1]);

    await parse(again, [level(H264)]);
    fail(again, 'muxError', 'fragParsingError');

    expect([failures, created.length]).toEqual([['source_corrupt'], 2]);
  });

  it('goes on after a mux error as the same source, and refuses no level twice', async () => {
    refusedCodecs = ['hvc1', 'hev1'];
    const play = vi.spyOn(element, 'play').mockResolvedValue();
    const levels = [level(HEVC), level(H264)];
    const hls = await openPlaylist(levels, 1);

    await watch(3);
    fail(hls, 'muxError', 'fragParsingError');
    const during = backend.currentTime();

    await parse(await vi.waitUntil(() => created[1]), levels, 1);

    expect([refusals.map(({ id }) => id), during, play.mock.calls.length]).toEqual([['0'], 3, 1]);
  });

  it('counts on again when the network comes back after it failed twice', async () => {
    fail(await openPlaylist([level(H264)]), 'muxError', 'fragParsingError');
    const again = await vi.waitUntil(() => created[1]);

    for (let i = 0; i < 12; i++) {
      fail(again, 'networkError', 'fragLoadError');
    }

    again.fire('fragLoaded');
    playing.seconds = 5;

    expect(backend.currentTime()).toBe(5);
  });

  it('goes on with the sound track that plays, and not with the one of an old recovery', async () => {
    const levels = [level(HEVC), level(H264)];
    const hls = await openPlaylist(levels);

    fail(hls, 'mediaError', 'bufferAppendError');
    hls.audioTrack = 1;
    await watch(7, { shown: 0 });
    const next = await vi.waitUntil(() => created[1]);

    await parse(next, levels, 1);

    expect(next.audioTrack).toBe(1);
  });

  it('a playlist with only codecs that this browser misses is video_codec_missing', async () => {
    refusedCodecs = ['hvc1', 'hev1'];
    const opened = open(PLAYLIST).catch((error: unknown) => error);
    const hls = await vi.waitUntil(() => created[0]);

    hls?.fire('manifestLoaded', { levels: [level(HEVC)] });
    fail(hls!, 'mediaError', 'manifestIncompatibleCodecsError');

    const failure = await opened;

    expect(failure).toMatchObject({
      code: 'core:media/codec-unsupported',
      reason: 'video_codec_missing',
    });

    if (!(failure instanceof PlayerError))
      throw new TypeError('Expected a player error');

    expect(player.errorText(failure)).toBe('This device cannot play H.265 (HEVC) video.');
  });

  it('only HDR on a screen without it, when the app refuses that, is screen_no_hdr', async () => {
    const hdr = {
      ...level(HEVC),
      attrs: {
        CODECS: `${HEVC},${SOUND}`,
        'VIDEO-RANGE': 'PQ',
      },
    };

    await player.dispose();
    await setUp({ hdrOnSdr: 'refuse' });
    const opened = open(PLAYLIST).catch((error: unknown) => error);
    const hls = await vi.waitUntil(() => created[0]);

    hls.levels = [hdr];
    hls.fire('manifestParsed');
    await opened;

    expect(failures).toEqual(['screen_no_hdr']);
  });

  it.each([
    ['as the manifest is read', false],
    ['after the metadata wait is over', true],
  ] as const)('refused HDR %s tells the item failed, and loads none of it', async (_when, isLate) => {
    const hdr = {
      ...level(HEVC),
      attrs: {
        CODECS: `${HEVC},${SOUND}`,
        'VIDEO-RANGE': 'PQ',
      },
    };

    await player.dispose();
    await setUp({ hdrOnSdr: 'refuse' });
    const opened = open(PLAYLIST).catch((error: unknown) => error);
    const hls = await vi.waitUntil(() => created[0]);

    hls.levels = [{ ...hdr }];
    hls.fire('manifestParsed');

    if (isLate) {
      element.dispatchEvent(new Event('loadedmetadata'));
    }

    await vi.advanceTimersByTimeAsync(0);

    await opened;

    expect(failures).toEqual(['screen_no_hdr']);
    expect(hls.loads).toBe(0);
  });

  it.each([
    ['core:media/missing-url', 'source_missing'],
    ['core:stream/media-absent', 'source_missing'],
    ['core:auth/unauthenticated', 'access_denied'],
    ['core:auth/forbidden', 'access_denied'],
  ] as const)('%s is %s', (code, reason) => {
    expect(mediaFormatError(code, 'It failed.').reason).toBe(reason);
  });
});

describe('a live stream with one picture that cannot be decoded', () => {
  const BROKEN_AT = 14.77;
  const NEXT_FRAGMENT = 16;

  function liveLevel(video: string): FakeLevel {
    return {
      ...level(video),
      details: {
        fragments: [12, 14, NEXT_FRAGMENT].map((start) => ({
          start,
          duration: 2,
          url: `https://media.example.com/${start}.m4s`,
        })),
      },
    };
  }

  async function watching(levels = [liveLevel(H264)]): Promise<{ hls: FakeHls; play: Mock }> {
    const hls = await openPlaylist(levels);
    const play = vi.spyOn(element, 'play').mockResolvedValue();

    element.dispatchEvent(new Event('play'));
    playing.seconds = BROKEN_AT;
    element.dispatchEvent(new Event('timeupdate'));

    return {
      hls,
      play,
    };
  }

  function resetByHls(hls: FakeHls): void {
    hls.fire('error', {
      fatal: false,
      type: 'mediaError',
      details: 'mediaSourceRequiresReset',
    });
  }

  /** In the order of Chrome: the element errs and pauses by itself, then hls.js resets. */
  async function breakDecoder(hls: FakeHls): Promise<void> {
    playing.isPaused = true;
    await failElement(3);
    element.dispatchEvent(new Event('pause'));
    resetByHls(hls);
  }

  function attachAgain(hls: FakeHls): void {
    mediaError = null;
    hls.fire('mediaAttached');
  }

  it('plays on after a decode error', async () => {
    const { hls, play } = await watching();

    await breakDecoder(hls);
    attachAgain(hls);

    expect(play).toHaveBeenCalledOnce();
  });

  it('plays on after hls.js reset the MediaSource with no error from the element', async () => {
    const { hls, play } = await watching();

    resetByHls(hls);
    playing.isPaused = true;
    attachAgain(hls);

    expect(play).toHaveBeenCalledOnce();
  });

  it('stays paused when the viewer had paused it', async () => {
    const { hls, play } = await watching();

    backend.pause();
    await breakDecoder(hls);
    attachAgain(hls);

    expect(play).not.toHaveBeenCalled();
  });

  it('stays paused when the pause came with no decode error', async () => {
    const { hls, play } = await watching();

    playing.isPaused = true;
    element.dispatchEvent(new Event('pause'));
    await breakDecoder(hls);
    attachAgain(hls);

    expect(play).not.toHaveBeenCalled();
  });

  it('goes past the picture when the same place fails again', async () => {
    const { hls, play } = await watching();

    await breakDecoder(hls);
    attachAgain(hls);
    await breakDecoder(hls);
    attachAgain(hls);

    expect([playing.seconds, hls.loadedFrom.at(-1), play.mock.calls.length, failures])
      .toEqual([NEXT_FRAGMENT, NEXT_FRAGMENT, 2, []]);
  });

  it('goes to the live edge when no fragment comes after the picture', async () => {
    const { hls } = await watching([level(H264)]);

    hls.liveSyncPosition = 40;
    await breakDecoder(hls);
    attachAgain(hls);
    await breakDecoder(hls);
    attachAgain(hls);

    expect(playing.seconds).toBe(40);
  });

  it('still ends on a second decode error at another place', async () => {
    const { hls } = await watching();

    await breakDecoder(hls);
    attachAgain(hls);
    playing.seconds = BROKEN_AT + 3;
    await breakDecoder(hls);

    expect(failures).toEqual(['measured_decode_error']);
  });

  it('plays the other version after a second decode error, although the browser paused', async () => {
    const levels = [liveLevel(HEVC), liveLevel(H264)];
    const { hls, play } = await watching(levels);

    await breakDecoder(hls);
    await breakDecoder(hls);
    // The playlist opens again while the error is handled, so it is already here.
    await parse(await vi.waitUntil(() => created[1]), levels, 1);

    expect(play).toHaveBeenCalled();
  });
});
