// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  SourceChosen,
  SourceRefused,
  SourceSwitched,
  SourceVersion,
} from '@nomercy-entertainment/nomercy-player-core';
import { HostState } from '@nomercy-entertainment/nomercy-player-core';
import shared from '@nomercy-entertainment/test-support/variant-ranking.json';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Html5VideoBackend } from '../adapters/video-backend/html5';

interface FakeLevel {
  name: string;
  uri: string;
  bitrate: number;
  width: number;
  height: number;
  frameRate: number;
  attrs: { CODECS: string; 'VIDEO-RANGE': string };
  loadError: number;
  details?: {
    averagetargetduration: number;
    live?: boolean;
    fragments?: { start: number }[];
  };
}

interface FakeConfig {
  abrBandWidthFactor: number;
  abrBandWidthUpFactor?: number;
  abrEwmaFastVoD?: number;
  abrEwmaSlowVoD?: number;
  autoStartLoad?: boolean;
  startLevel?: number;
  startPosition?: number;
  abrController?: new (hls: FakeHls) => {
    nextAutoLevel: number;
    onFragBuffered: (event: string, data: BufferedPiece) => void;
  };
}

interface FakeHls {
  mainForwardBufferInfo?: { len: number; end: number };
  flushes: object[];
  bufferingEnabled: boolean;
  config: FakeConfig;
  levels: FakeLevel[];
  startLevel: number;
  loadLevel: number;
  nextLevel: number;
  nextAutoLevel: number;
  autoLevelCapping: number;
  autoLevelEnabled: boolean;
  bandwidthEstimate: number;
  ttfbEstimate?: number;
  loadedFrom: number[];
  currentLevel: number;
  fire: (event: string, data?: HlsEventData) => void;
}

/** hls.js says which buffer refused the data. */
const DECODE_ERROR = {
  fatal: true,
  type: 'mediaError',
  details: 'bufferAppendError',
  sourceBufferName: 'video',
} as const;

interface DecodeError {
  fatal: true;
  type: 'mediaError';
  details: 'bufferAppendError';
  sourceBufferName?: 'video' | 'audio' | 'audiovideo' | undefined;
}

interface BufferedPiece {
  frag: {
    type: string;
    sn: number;
    level: number;
    duration: number;
    stats: {
      aborted: boolean;
      loaded: number;
      loading: { first: number; end: number };
    };
  };
  part: null;
}

type HlsEventData = { level: number } | DecodeError | BufferedPiece;

type HlsListener = (event: string, data?: HlsEventData) => void;

const created = vi.hoisted((): FakeHls[] => []);

vi.mock('hls.js', () => {
  class AbrController {
    hls: FakeHls;
    picked = -1;

    constructor(hls: FakeHls) {
      this.hls = hls;
    }

    onFragBuffered(): void {}

    get nextAutoLevel(): number {
      if (this.picked < 0 && this.hls.mainForwardBufferInfo) {
        const { hls } = this;

        return hls.levels.reduce((best, level, index) => {
          const factor = index > hls.loadLevel
            ? hls.config.abrBandWidthUpFactor ?? 0.7
            : hls.config.abrBandWidthFactor;

          return level.bitrate <= hls.bandwidthEstimate * factor
            ? index
            : best;
        }, 0);
      }

      return this.picked;
    }

    set nextAutoLevel(level: number) {
      this.picked = level;
    }
  }

  class Hls implements FakeHls {
    static isSupported = (): boolean => true;
    static DefaultConfig = { abrController: AbrController };
    static ErrorTypes = {
      NETWORK_ERROR: 'networkError',
      MEDIA_ERROR: 'mediaError',
    };

    static Events = {
      MANIFEST_PARSED: 'manifestParsed',
      ERROR: 'error',
      FRAG_LOADED: 'fragLoaded',
      FRAG_BUFFERED: 'fragBuffered',
      BUFFER_FLUSHING: 'bufferFlushing',
      LEVEL_SWITCHING: 'levelSwitching',
      LEVEL_SWITCHED: 'levelSwitched',
      FRAG_CHANGED: 'fragChanged',
      BUFFER_APPENDED: 'bufferAppended',
      LEVEL_LOADED: 'levelLoaded',
      AUDIO_TRACKS_UPDATED: 'audioTracksUpdated',
      AUDIO_TRACK_SWITCHED: 'audioTrackSwitched',
    };

    levels: FakeLevel[] = [];
    media = {
      currentTime: 3,
      playbackRate: 1,
      seeking: false,
    };

    audioTrack = -1;
    bufferingEnabled = true;
    flushes: object[] = [];
    audioTracks = [];
    subtitleTracks = [];
    startLevel = -1;
    currentLevel = -1;
    loadLevel = -1;
    nextLevel = -1;
    nextAutoLevel = -1;
    autoLevelCapping = -1;
    autoLevelEnabled = true;
    bandwidthEstimate = 500_000;
    abrEwmaDefaultEstimate = 500_000;
    ttfbEstimate?: number;
    loadedFrom: number[] = [];
    private readonly _listeners: Array<[string, HlsListener]> = [];

    constructor(readonly config: FakeConfig) {
      created.push(this);
    }

    trigger(event: string, data: object): void {
      this.flushes.push({ event, data });
    }

    pauseBuffering(): void { this.bufferingEnabled = false; }
    resumeBuffering(): void { this.bufferingEnabled = true; }

    on(event: string, listener: HlsListener): void {
      this._listeners.push([event, listener]);
    }

    fire(event: string, data?: HlsEventData): void {
      this._listeners
        .filter(([name]) => name === event)
        .forEach(([name, listener]) => listener(name, data));
    }

    startLoad(position: number): void {
      this.loadedFrom.push(position);
    }

    loadSource(): void {}
    attachMedia(): void {}
    detachMedia(): void {}
    stopLoad(): void {}
    destroy(): void {}
  }

  return { default: Hls };
});

const variants = new Map(Object.entries(shared.variants));

/** Levels in the order hls.js sorts them: height, frame rate, range, codec. */
const EVERY_CODEC = [
  'av1-360',
  'hevc-360',
  'h264-360',
  'av1-hdr10-360',
  'av1-1080',
  'hevc-1080',
  'h264-1080',
  'av1-hdr10-1080',
  'av1-1440',
  'hevc-1440',
  'h264-1440',
] as const satisfies string[];

function levelsFor(names: ReadonlyArray<string>): FakeLevel[] {
  return names.map((name) => {
    const variant = variants.get(name);

    if (!variant)
      throw new Error(`variant-ranking.json has no "${name}"`);

    return {
      name,
      uri: `https://example.invalid/${name}.m3u8`,
      bitrate: variant.bitrate,
      width: variant.width,
      height: variant.height,
      frameRate: variant.frameRate,
      attrs: {
        CODECS: [variant.videoCodec, ...variant.soundCodecs].join(','),
        'VIDEO-RANGE': variant.transferFunction === 'pq'
          ? 'PQ'
          : 'SDR',
      },
      loadError: 0,
    };
  });
}

let backend: Html5VideoBackend;
let screenIsHdr: boolean;
let flipScreen: () => void;
let refused: string[];

const MASTER_FILE = 'https://example.invalid/master.m3u8';

async function load(
  names: ReadonlyArray<string>,
  startTime = 0,
  url = MASTER_FILE,
): Promise<FakeHls> {
  const instance = created.length;

  void backend.load(url, { startTime });
  const hls = await vi.waitUntil(() => created[instance]);

  hls.levels = levelsFor(names);

  return hls;
}

async function parseManifest(hls: FakeHls): Promise<void> {
  hls.fire('manifestParsed');
  await vi.waitUntil(() => hls.loadedFrom.length > 0);
}

async function start(names: ReadonlyArray<string>, url = MASTER_FILE): Promise<FakeHls> {
  const hls = await load(names, 0, url);

  await parseManifest(hls);

  return hls;
}

function resize(width: number, height: number): void {
  vi.spyOn(backend.mediaElement(), 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 0, width, height));
}

beforeEach(() => {
  created.length = 0;
  screenIsHdr = false;
  refused = [];

  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return screenIsHdr;
    },
    addEventListener: (_type: string, listener: () => void) => {
      flipScreen = listener;
    },
    removeEventListener: () => {},
  }));

  Object.defineProperty(navigator, 'mediaCapabilities', {
    configurable: true,
    value: {
      decodingInfo: async (question: MediaDecodingConfiguration) => {
        const type = question.video?.contentType ?? question.audio?.contentType ?? '';

        return {
          supported: !refused.some((codec) => type.includes(codec)),
          smooth: true,
        };
      },
    },
  });

  backend = new Html5VideoBackend(document.body.appendChild(document.createElement('div')));
  resize(1920, 1080);
});

afterEach(() => {
  backend.dispose();
  Reflect.deleteProperty(navigator, 'mediaCapabilities');
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Html5VideoBackend starts on the best variant this device plays', () => {
  it('loads nothing before the device answered, then starts at the asked position', async () => {
    const hls = await load(EVERY_CODEC, 42);
    const before = hls.config.autoStartLoad;
    const parsed = parseManifest(hls);
    const atManifest = [...hls.loadedFrom];

    await parsed;

    expect([before, atManifest, hls.loadedFrom]).toEqual([false, [], [42]]);
  });

  it('starts in AV1 and keeps every codec at the pane height inside the cap', async () => {
    const hls = await start(EVERY_CODEC);

    expect([hls.startLevel, hls.autoLevelCapping]).toEqual([0, 7]);
  });

  it('starts in the codec that the app puts first', async () => {
    backend.setVideoCodecOrder(['H264']);
    const hls = await start(EVERY_CODEC);

    expect(hls.startLevel).toBe(EVERY_CODEC.indexOf('h264-360'));
  });

  it('starts in HEVC when the browser refuses AV1', async () => {
    refused = ['av01'];
    const hls = await start(EVERY_CODEC);

    expect(hls.startLevel).toBe(EVERY_CODEC.indexOf('hevc-360'));
  });

  it('leaves a refused size out of the quality list and keeps the other sizes', async () => {
    refused = ['av01.0.12M'];
    await start(EVERY_CODEC);

    expect(backend.qualityLevels().map((level) => level.label))
      .toEqual(EVERY_CODEC.filter((name) => name !== 'av1-1440'));
  });

  it('starts at the size the last item measured the connection to carry', async () => {
    const first = await start(EVERY_CODEC);

    first.bandwidthEstimate = 40_000_000;
    const second = await start(EVERY_CODEC);

    expect(second.startLevel).toBe(EVERY_CODEC.indexOf('av1-1080'));
  });

  // quality/first-byte
  it('A long wait for the first byte lowers the opening bitrate', async () => {
    const starts: number[] = [];

    for (const wait of [100, 2_000]) {
      const hls = await load(['h264-360', 'h264-1080']);

      hls.bandwidthEstimate = 12_000_000;
      hls.ttfbEstimate = wait;

      for (const level of hls.levels) {
        level.details = { averagetargetduration: 4, live: false };
      }

      await parseManifest(hls);
      starts.push(hls.startLevel);
    }

    expect(starts).toEqual([1, 0]);
  });

  // quality/hdr-choice
  it('An HDR screen can favor 1080p HDR over 2160p SDR', async () => {
    resize(3840, 2160);
    screenIsHdr = true;
    flipScreen();
    const hls = await load(['hevc-hdr10-1080', 'hevc-2160']);

    hls.bandwidthEstimate = 50_000_000;
    await parseManifest(hls);
    expect(hls.startLevel).toBe(0);
  });

  it('starts in a codec that fits a measured slow connection', async () => {
    const first = await start(EVERY_CODEC);

    first.bandwidthEstimate = 1_200_000;
    const second = await start(EVERY_CODEC);

    expect(second.startLevel).toBe(EVERY_CODEC.indexOf('hevc-360'));
  });

  it('leaves the start to a viewer who already picked a level', async () => {
    const hls = await load(EVERY_CODEC);

    hls.autoLevelEnabled = false;
    await parseManifest(hls);

    expect([hls.startLevel, hls.loadedFrom]).toEqual([-1, [-1]]);
  });

  it('plays a playlist of only HDR on a phone without an HDR screen', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 14) Mobile');
    const failed = vi.fn();

    backend.on('error', failed);
    const hls = await start(['av1-hdr10-360', 'av1-hdr10-1080']);

    expect([hls.startLevel, hls.loadedFrom, failed.mock.calls]).toEqual([0, [-1], []]);
  });

  it('stays in one codec when the playlist names no frame rates', async () => {
    const hls = await load(EVERY_CODEC);

    hls.levels = hls.levels.map((level) => ({
      ...level,
      frameRate: 0,
    }));

    await parseManifest(hls);

    expect([hls.startLevel, hls.autoLevelCapping]).toEqual([0, 7]);
  });

  it('leaves the start to hls.js when the browser can answer nothing', async () => {
    Reflect.deleteProperty(navigator, 'mediaCapabilities');
    const hls = await start(EVERY_CODEC);

    expect([hls.startLevel, hls.loadedFrom]).toEqual([-1, [-1]]);
  });
});

describe('Html5VideoBackend starts safely on a connection nobody measured', () => {
  /** On an HDR screen: SDR in two sizes, and one HDR variant of 28 Mbps. */
  const ONE_LARGE_HDR = ['h264-360', 'h264-1080', 'hevc-hdr10-2160'] as const satisfies string[];

  async function startUnmeasured(): Promise<FakeHls> {
    screenIsHdr = true;
    flipScreen();
    const hls = await start(ONE_LARGE_HDR);

    hls.loadLevel = hls.startLevel;

    return hls;
  }

  it('starts on the small SDR variant and not on the large HDR one', async () => {
    const hls = await startUnmeasured();

    expect([hls.startLevel, hls.autoLevelCapping]).toEqual([0, 1]);
  });

  it('starts on the large HDR variant when the app allows that bitrate', async () => {
    backend.setStartBitrateLimit(30_000_000);
    const hls = await startUnmeasured();

    expect(hls.startLevel).toBe(2);
  });

  it('moves to HDR for the next fragment once the connection has room', async () => {
    const hls = await startUnmeasured();

    hls.bandwidthEstimate = 50_000_000;
    hls.fire('fragBuffered');

    // nextLevel and loadLevel stay as they are: writing those flushes or aborts what is loading.
    expect([hls.nextAutoLevel, hls.autoLevelCapping, hls.nextLevel, hls.loadLevel])
      .toEqual([2, -1, -1, 0]);
  });

  // line/network-change
  it('switching to a slow mobile network discards the old speed before upgrading', async () => {
    const connection = Object.assign(new EventTarget(), { type: 'wifi', downlink: 50 });

    vi.stubGlobal('navigator', { connection, mediaCapabilities: navigator.mediaCapabilities });
    const hls = await startUnmeasured();

    hls.bandwidthEstimate = 50_000_000;
    expect(backend.bandwidthEstimate()).toBe(50_000_000);
    connection.type = 'cellular';
    connection.downlink = 1;
    connection.dispatchEvent(new Event('change'));
    hls.fire('fragBuffered');
    expect(hls.nextAutoLevel).not.toBe(2);
    expect(backend.bandwidthEstimate()).toBeLessThan(28_000_000);
  });

  it('stays in SDR while the connection carries HDR without room to spare', async () => {
    const hls = await startUnmeasured();

    hls.bandwidthEstimate = 30_000_000;
    hls.fire('fragBuffered');

    expect([hls.nextAutoLevel, hls.autoLevelCapping]).toEqual([-1, 1]);
  });

  it('moves one time only', async () => {
    const hls = await startUnmeasured();

    hls.bandwidthEstimate = 50_000_000;
    hls.fire('fragBuffered');
    hls.nextAutoLevel = -1;
    hls.fire('fragBuffered');

    expect(hls.nextAutoLevel).toBe(-1);
  });

  it('leaves a level the viewer picked alone', async () => {
    const hls = await startUnmeasured();

    hls.autoLevelEnabled = false;
    hls.bandwidthEstimate = 50_000_000;
    hls.fire('fragBuffered');

    expect([hls.nextAutoLevel, hls.autoLevelCapping]).toEqual([-1, 1]);
  });
});

describe('Html5VideoBackend follows the screen in a browser that answers nothing', () => {
  const EVERY_RANGE = [
    'h264-1080',
    'hevc-1080',
    'av1-1080',
    'hevc-hdr10-1080',
    'av1-hdr10-1080',
    'h264-2160',
  ] as const satisfies string[];

  async function play(name: (typeof EVERY_RANGE)[number], isHdr: boolean): Promise<FakeHls> {
    Reflect.deleteProperty(navigator, 'mediaCapabilities');
    screenIsHdr = isHdr;
    const hls = await start(EVERY_RANGE);

    hls.loadLevel = EVERY_RANGE.indexOf(name);

    return hls;
  }

  function turnScreen(isHdr: boolean): void {
    screenIsHdr = isHdr;
    flipScreen();
  }

  it('moves to HDR in the same codec and leaves automatic quality on', async () => {
    const hls = await play('av1-1080', false);

    turnScreen(true);

    const hdr = EVERY_RANGE.indexOf('av1-hdr10-1080');

    expect([hls.nextLevel, hls.nextAutoLevel, hls.loadLevel, hls.autoLevelCapping])
      .toEqual([hdr, hdr, -1, hdr]);
  });

  it('moves back to SDR in the same codec and leaves automatic quality on', async () => {
    const hls = await play('av1-hdr10-1080', true);

    turnScreen(false);

    const sdr = EVERY_RANGE.indexOf('av1-1080');

    expect([hls.nextLevel, hls.nextAutoLevel, hls.loadLevel]).toEqual([sdr, sdr, -1]);
  });

  it('stays in SDR when the codec that plays has no HDR', async () => {
    const hls = await play('h264-1080', false);

    turnScreen(true);

    expect([hls.nextLevel, hls.loadLevel]).toEqual([-1, 0]);
  });

  it('keeps the level a viewer picked', async () => {
    const hls = await play('av1-1080', false);

    hls.autoLevelEnabled = false;
    turnScreen(true);

    expect([hls.nextLevel, hls.loadLevel]).toEqual([-1, EVERY_RANGE.indexOf('av1-1080')]);
  });
});

describe('automatic upgrades after a main piece is buffered', () => {
  async function steadyLine() {
    const hls = await load(['h264-360', 'h264-1080']);
    const [lower, higher] = hls.levels;

    if (!lower || !higher)
      throw new Error('Expected two levels');

    lower.bitrate = 1_200_000;
    lower.height = 540;

    lower.details = {
      averagetargetduration: 3.2,
      live: false,
      fragments: [0, 1, 2, 3, 4, 5, 6].map((index) => ({ start: index * 3.2 })),
    };

    higher.bitrate = 2_390_000;
    higher.height = 720;
    higher.details = lower.details;
    await parseManifest(hls);
    hls.bandwidthEstimate = 3_280_000;
    hls.currentLevel = 0;
    hls.loadLevel = 0;
    hls.mainForwardBufferInfo = { len: 16.2, end: 19.2 };
    const Controller = hls.config.abrController;

    if (!Controller)
      throw new Error('Missing family controller');

    return { hls, controller: new Controller(hls) };
  }

  const piece = {
    frag: {
      type: 'main',
      sn: 5,
      level: 0,
      duration: 3.2,
      stats: {
        aborted: false,
        loaded: 480_000,
        loading: { first: 100, end: 1271 },
      },
    },
    part: null,
  } as const satisfies BufferedPiece;

  const high = {
    ...piece,
    frag: {
      ...piece.frag,
      level: 1,
      stats: {
        aborted: false,
        loaded: 956_000,
        loading: { first: 100, end: 4682 },
      },
    },
  } as const satisfies BufferedPiece;

  it('holds 720p through a short dip but releases it before spending the reserve', async () => {
    const { hls, controller } = await steadyLine();

    hls.loadLevel = 1;
    hls.bandwidthEstimate = 2_100_000;
    hls.ttfbEstimate = 100;
    hls.mainForwardBufferInfo = { len: 8, end: 11 };
    controller.onFragBuffered('fragBuffered', high);

    expect(controller.nextAutoLevel).toBe(1);
    expect(hls.config.abrBandWidthFactor).toBe(0.95);
    hls.mainForwardBufferInfo = { len: 7.6, end: 10.6 };
    expect(controller.nextAutoLevel).toBe(0);
  });

  it('does not delay a real drop when the average still looks safe', async () => {
    const { hls, controller } = await steadyLine();

    hls.loadLevel = 1;
    hls.bandwidthEstimate = 2_100_000;
    hls.mainForwardBufferInfo = { len: 8, end: 11 };
    const stats = { ...high.frag.stats, loading: { first: 100, end: 9427 } };

    controller.onFragBuffered('fragBuffered', { ...high, frag: { ...high.frag, stats } });

    expect(controller.nextAutoLevel).toBe(0);
  });

  it('reopens the step only after reaching it and buffering a lower piece', async () => {
    const { hls, controller } = await steadyLine();
    const clock = vi.spyOn(performance, 'now').mockReturnValue(0);

    controller.onFragBuffered('fragBuffered', piece);
    await Promise.resolve();
    clock.mockReturnValue(30_000);
    controller.onFragBuffered('fragBuffered', piece);
    expect(hls.flushes).toHaveLength(1);
    hls.loadLevel = 1;
    controller.onFragBuffered('fragBuffered', high);
    hls.loadLevel = 0;
    controller.onFragBuffered('fragBuffered', piece);
    expect(hls.flushes).toHaveLength(2);
  });

  it('limits ten minutes of repeated climbs to one replacement per 24 seconds', async () => {
    const { hls, controller } = await steadyLine();
    const clock = vi.spyOn(performance, 'now');
    const times: number[] = [];

    for (let second = 0; second < 600; second += 4) {
      clock.mockReturnValue(second * 1000);
      hls.loadLevel = 1;
      hls.mainForwardBufferInfo = { len: 5, end: 8 };
      hls.bandwidthEstimate = 2_490_000;
      controller.onFragBuffered('fragBuffered', high);
      hls.loadLevel = controller.nextAutoLevel;
      hls.mainForwardBufferInfo = { len: 16.2, end: 19.2 };
      hls.bandwidthEstimate = 2_800_000;
      controller.onFragBuffered('fragBuffered', piece);
      await Promise.resolve();

      if (hls.flushes.length > times.length) {
        times.push(second);
      }
    }

    const expected = Array.from({ length: 25 }, (_value, index) =>
      index * 24);

    expect(times).toEqual(expected);
  });

  it('lets hls.js choose 720p on the steady line only with enough buffer', async () => {
    const { hls, controller } = await steadyLine();

    expect(controller.nextAutoLevel).toBe(1);
    hls.mainForwardBufferInfo = { len: 2, end: 5 };
    expect(controller.nextAutoLevel).toBe(0);
    expect([hls.config.abrEwmaFastVoD, hls.config.abrEwmaSlowVoD]).toEqual([3, 4]);
  });

  it('replaces only the tail, once, and leaves automatic loading on', async () => {
    const { hls, controller } = await steadyLine();

    controller.onFragBuffered('fragBuffered', piece);
    await Promise.resolve();
    controller.onFragBuffered('fragBuffered', piece);

    expect(hls.flushes).toEqual([{
      event: 'bufferFlushing',
      data: {
        startOffset: 3 * 3.2,
        endOffset: 19.2,
        type: null,
      },
    }]);

    expect([hls.bufferingEnabled, hls.nextLevel, hls.nextAutoLevel]).toEqual([true, -1, 1]);
  });

  it.each([{ saveData: true }, { metered: true }, { type: 'cellular' }])(
    'keeps downloaded pieces with %o',
    async (connection) => {
      const { hls, controller } = await steadyLine();

      vi.stubGlobal('navigator', { connection });
      controller.onFragBuffered('fragBuffered', piece);

      expect(hls.flushes).toEqual([]);
    },
  );

  it('leaves manual quality and alternate audio events alone', async () => {
    const { hls, controller } = await steadyLine();

    controller.onFragBuffered('fragBuffered', {
      ...piece,
      frag: { ...piece.frag, type: 'audio' },
    });

    hls.autoLevelEnabled = false;
    controller.onFragBuffered('fragBuffered', piece);

    expect(hls.flushes).toEqual([]);
  });

  it('honors a saved pick even before the automatic flag updates', async () => {
    const { hls, controller } = await steadyLine();

    backend.setQuality(0);
    controller.onFragBuffered('fragBuffered', piece);

    expect(hls.flushes).toEqual([]);
  });

  it('never discards for a level above the cap', async () => {
    const { hls, controller } = await steadyLine();

    hls.autoLevelCapping = 0;
    controller.onFragBuffered('fragBuffered', piece);

    expect(hls.flushes).toEqual([]);
  });
});

describe('Html5VideoBackend keeps hls.js inside the best family', () => {
  function nextLevelAfter(hls: FakeHls, picked: number): number {
    const Controller = hls.config.abrController;

    if (!Controller)
      throw new Error('hls.js got no level controller');

    const controller = new Controller(hls);

    controller.nextAutoLevel = picked;

    return controller.nextAutoLevel;
  }

  it('turns a fall to a refused first level into the smallest level that plays', async () => {
    refused = ['av01'];
    const hls = await start(EVERY_CODEC);

    const decisions: unknown[] = [];

    backend.on('stream:level-considered', (decision) =>
      decisions.push(decision));

    const decided = EVERY_CODEC.indexOf('hevc-360');

    expect(nextLevelAfter(hls, 0)).toBe(decided);

    expect(decisions).toEqual([{
      candidate: 0,
      decided,
      reason: 'video_codec_missing',
    }]);
  });

  it('lets hls.js leave a family whose levels fail to load', async () => {
    const hls = await start(EVERY_CODEC);

    hls.levels
      .filter((level) => level.name.startsWith('av1'))
      .forEach((level) => {
        level.loadError = 1;
      });

    expect(nextLevelAfter(hls, 5)).toBe(5);
  });

  it('switches to HDR when the screen turns HDR, and gives the choice back', async () => {
    const hls = await start(EVERY_CODEC);

    hls.loadLevel = EVERY_CODEC.indexOf('av1-1080');
    hls.bandwidthEstimate = 40_000_000;
    screenIsHdr = true;
    flipScreen();

    expect([hls.nextLevel, hls.nextAutoLevel, hls.loadLevel])
      .toEqual([7, 7, -1]);
  });

  it('keeps the level a viewer picked when the screen changes', async () => {
    const hls = await start(EVERY_CODEC);

    hls.loadLevel = EVERY_CODEC.indexOf('h264-1080');
    hls.autoLevelEnabled = false;
    screenIsHdr = true;
    flipScreen();

    expect([hls.nextLevel, hls.loadLevel]).toEqual([-1, EVERY_CODEC.indexOf('h264-1080')]);
  });

  it('stays in the same codec when the screen turns HDR', async () => {
    // A 1080p pane starts in HEVC, the only codec with SDR in that size.
    const hls = await start(['hevc-360', 'hevc-1080', 'hevc-hdr10-1080', 'av1-hdr10-1080']);

    hls.loadLevel = 1;
    hls.bandwidthEstimate = 40_000_000;
    screenIsHdr = true;
    flipScreen();

    expect([hls.nextLevel, hls.nextAutoLevel, hls.loadLevel]).toEqual([2, 2, -1]);
  });

  it.each([
    [1, 2],
    [2, 1],
  ])(
    'keeps the frame rate when the screen turns HDR and level %i has fewer frames',
    async (fewerFrames, asSmooth) => {
      const hls = await load(['hevc-1080', 'hevc-hdr10-1080', 'hevc-hdr10-1080']);

      hls.levels = hls.levels.map((level, index) =>
        index === fewerFrames
          ? {
              ...level,
              frameRate: 24,
              bitrate: 12_000_000,
            }
          : level);

      await parseManifest(hls);
      hls.loadLevel = 0;
      hls.bandwidthEstimate = 40_000_000;
      screenIsHdr = true;
      flipScreen();

      expect(hls.nextLevel).toBe(asSmooth);
    },
  );

  it('gives the standby decoder the level that plays now', async () => {
    const hls = await start(EVERY_CODEC);

    hls.loadLevel = EVERY_CODEC.indexOf('av1-1080');
    backend.setStandbyDecoder(true);
    void backend.prerollAt(100);

    expect(created.at(-1)?.config.startLevel).toBe(EVERY_CODEC.indexOf('av1-1080'));
  });
});

describe('Html5VideoBackend tells which level plays, which is refused and why it switched', () => {
  const SIZES = ['h264-360', 'h264-1080', 'h264-1440'] as const satisfies string[];
  const FAST = 40_000_000;
  const SLOW = 5_000_000;

  let refusals: SourceRefused[];
  let choices: SourceChosen[];
  let switches: SourceSwitched[];

  beforeEach(() => {
    refusals = [];
    choices = [];
    switches = [];

    backend.on('source:refused', (refusal) =>
      refusals.push(refusal));

    backend.on('source:chosen', (choice) =>
      choices.push(choice));

    backend.on('source:switched', (change) =>
      switches.push(change));
  });

  /** hls.js fetches a level first, and says that it switched when that level is on screen. */
  function play(hls: FakeHls, level: number): void {
    hls.fire('levelSwitching', { level });
    hls.loadLevel = level;
    hls.fire('levelSwitched', { level });
  }

  async function playFrom(level: number, bandwidth: number): Promise<FakeHls> {
    const hls = await start(SIZES);

    hls.bandwidthEstimate = bandwidth;
    play(hls, level);

    return hls;
  }

  it('names each refused level one time, with the part and the reason', async () => {
    refused = ['av01'];
    await start(['av1-360', 'h264-360', 'av1-1080', 'h264-1080']);
    screenIsHdr = true;
    flipScreen();

    const levels = backend.qualityLevels({ includeUnsupported: true });

    expect(levels[0]?.refusal).toBe('video_codec_missing');
    expect(levels[1]?.refusal).toBeUndefined();

    expect(refusals.map(({ id, part, verdict }) => [id, part, verdict.reason])).toEqual([
      ['0', 'video_decoder', 'video_codec_missing'],
      ['2', 'video_decoder', 'video_codec_missing'],
    ]);
  });

  it('names the level that plays first, with a reason for every part', async () => {
    backend.mediaElement().currentTime = 12;
    await playFrom(1, FAST);
    const [{ verdicts, ...choice } = {}] = choices;

    expect(choice).toEqual({
      id: '1',
      kind: 'version',
      atSeconds: 12,
    });

    expect(Object.entries(verdicts ?? {}).map(([part, { reason }]) => [part, reason])).toEqual([
      ['container', 'system_says_yes'],
      ['video_decoder', 'system_says_smooth'],
      ['screen', 'screen_shows_range'],
      ['sound_decoder', 'system_says_smooth'],
      ['sound_output', 'output_plays'],
      ['line', 'line_fits'],
    ]);
  });

  it('chooses again for a new source', async () => {
    await playFrom(1, FAST);
    await playFrom(1, FAST);

    expect(choices.map(({ id }) => id)).toEqual(['1', '1']);
  });

  it('gives the slow line as reason, as it was when the smaller level was taken', async () => {
    const hls = await playFrom(1, FAST);

    hls.bandwidthEstimate = SLOW;
    hls.fire('levelSwitching', { level: 0 });
    hls.bandwidthEstimate = FAST;
    hls.fire('levelSwitched', { level: 0 });

    expect(switches).toMatchObject([{
      from: '1',
      to: '0',
      because: {
        reason: 'line_too_slow',
        source: 9519,
        device: 4750,
      },
    }]);
  });

  it('gives the fast line as reason for a larger level', async () => {
    const hls = await playFrom(0, SLOW);

    hls.bandwidthEstimate = FAST;
    play(hls, 1);

    expect(switches.map(({ to, because }) => [to, because.reason])).toEqual([['1', 'line_fits']]);
  });

  it('gives the screen as reason when HDR would be turned into normal color', async () => {
    screenIsHdr = true;
    flipScreen();
    const hls = await start(['hevc-hdr10-1080', 'hevc-1080']);

    hls.bandwidthEstimate = FAST;
    play(hls, 0);
    screenIsHdr = false;
    flipScreen();
    play(hls, 1);

    expect(switches.map(({ to, because }) => [to, because.reason]))
      .toEqual([['1', 'screen_range_mapped']]);
  });

  it('gives no reason for a level the viewer picked, and goes on from there', async () => {
    const hls = await playFrom(0, FAST);

    hls.autoLevelEnabled = false;
    play(hls, 2);
    hls.autoLevelEnabled = true;
    hls.bandwidthEstimate = SLOW;
    play(hls, 0);

    expect(switches.map(({ from, to }) => [from, to])).toEqual([['2', '0']]);
  });

  it('calls the line too slow where hls.js leaves the level, a little under the share', async () => {
    const hls = await start(SIZES);

    const bitrates = [400_000, 700_000, 900_000];

    hls.levels.forEach((level, index) => {
      level.bitrate = bitrates[index] ?? level.bitrate;
      level.details = { averagetargetduration: 4 };
    });

    hls.ttfbEstimate = 25;
    hls.bandwidthEstimate = FAST;
    play(hls, 1);
    // 95% of this still holds 700000, but a 4 s piece plus the wait no longer arrives in 4 s.
    hls.bandwidthEstimate = 737_971;
    play(hls, 0);

    expect(switches).toMatchObject([{
      from: '1',
      to: '0',
      because: {
        reason: 'line_too_slow',
        source: 700,
        device: 697,
      },
    }]);
  });

  it('tells a smaller level that no reason explains, with what was measured', async () => {
    backend.mediaElement().currentTime = 8;
    const hls = await playFrom(2, FAST);

    resize(640, 360);
    play(hls, 1);

    expect(switches).toEqual([{
      from: '2',
      to: '1',
      atSeconds: 8,
      because: {
        answer: 'not_known',
        reason: 'unexplained_error',
        values: {
          fromBitrate: hls.levels[2]?.bitrate,
          toBitrate: hls.levels[1]?.bitrate,
          line: FAST,
          boxWidth: 640,
          boxHeight: 360,
        },
        proof: {
          kind: 'measured',
          atSeconds: 8,
        },
      },
    }]);
  });

  it('does not blame the line when the level failed to load', async () => {
    const hls = await playFrom(0, FAST);

    hls.levels.forEach((level) => {
      level.loadError = 1;
    });

    play(hls, 1);

    expect(switches.map(({ to, because }) => [to, because.reason]))
      .toEqual([['1', 'unexplained_error']]);
  });

  describe('while other work keeps the processor busy', () => {
    let tell: (state: 'nominal' | 'critical') => void;
    let stopWatching: ReturnType<typeof vi.fn>;

    async function keepBusy(): Promise<void> {
      vi.useFakeTimers();
      tell('critical');
      await vi.advanceTimersByTimeAsync(10_000);
      vi.useRealTimers();
    }

    beforeEach(() => {
      stopWatching = vi.fn();

      vi.stubGlobal('PressureObserver', class {
        observe = (): Promise<void> => Promise.resolve();
        disconnect = stopWatching;

        constructor(listener: (records: Array<{ state: string }>) => void) {
          tell = (state) => listener([{ state }]);
        }
      });

      backend.setHostState(new HostState());
      resize(3840, 2160);
    });

    it('goes down to a picture that is light enough, and says why', async () => {
      const hls = await start(['h264-1080', 'h264-2160']);

      hls.bandwidthEstimate = FAST;
      play(hls, 1);
      const before = hls.autoLevelCapping;

      await keepBusy();
      play(hls, 0);

      expect([before, hls.autoLevelCapping, switches.map(({ because }) => because.reason)])
        .toEqual([-1, 0, ['device_busy']]);
    });

    it('takes a lighter version in another codec when its own codec has none', async () => {
      backend.setStartBitrateLimit(50_000_000);
      const hls = await start(['h264-1080', 'hevc-2160']);

      hls.bandwidthEstimate = FAST;
      hls.loadLevel = 1;
      play(hls, 1);
      await keepBusy();

      expect([hls.startLevel, hls.nextAutoLevel]).toEqual([1, 0]);
    });

    it('stops asking the browser when the player goes away', () => {
      backend.dispose();

      expect(stopWatching).toHaveBeenCalledOnce();
    });
  });

  describe('after a second decode error', () => {
    const FAILED_AT = 312;
    const CODECS = ['hevc-1080', 'h264-1080'] as const satisfies string[];

    async function playUntilDecodeError(
      names: ReadonlyArray<string>,
      url?: string,
      hasPlayed = false,
    ): Promise<FakeHls> {
      const hls = await start(names, url);

      backend.mediaElement().dispatchEvent(new Event('loadedmetadata'));

      if (hasPlayed) {
        backend.mediaElement().dispatchEvent(new Event('playing'));
      }

      hls.bandwidthEstimate = FAST;
      hls.currentLevel = 0;
      play(hls, 0);
      backend.mediaElement().currentTime = FAILED_AT;
      hls.fire('error', DECODE_ERROR);

      return hls;
    }

    /** The hls.js instance that opens the playlist again, with its levels parsed. */
    async function reopened(names: ReadonlyArray<string>): Promise<FakeHls> {
      const hls = await vi.waitUntil(() => created[1]);

      hls.levels = levelsFor(names);
      await parseManifest(hls);

      return hls;
    }

    it('goes on in the next codec at the same second', async () => {
      const failing = await playUntilDecodeError(CODECS);

      failing.fire('error', DECODE_ERROR);
      const next = await reopened(CODECS);

      expect([next.startLevel, next.config.startPosition]).toEqual([1, FAILED_AT]);
    });

    it('tells which values failed, and why the other codec plays now', async () => {
      const failing = await playUntilDecodeError(CODECS);

      failing.fire('error', DECODE_ERROR);
      play(await reopened(CODECS), 1);

      const because = {
        reason: 'measured_decode_error',
        scope: 'combination',
        values: {
          codec: 'H265',
          height: 1080,
        },
        proof: {
          kind: 'measured',
          atSeconds: FAILED_AT,
        },
      } as const;

      expect({
        refusals,
        switches,
        chosen: choices.length,
      }).toMatchObject({
        refusals: [{
          id: '0',
          part: 'video_decoder',
          verdict: because,
          atSeconds: FAILED_AT,
        }],
        switches: [{
          from: '0',
          to: '1',
          because,
        }],
        chosen: 1,
      });
    });

    it.each([
      ['the sound buffer refused the data', 'audio', 'sound_decoder'],
      ['one buffer holds both', 'audiovideo', undefined],
      ['nothing says which buffer it was', undefined, undefined],
    ] as const)('names only the part that is proven when %s', async (_name, sourceBufferName, part) => {
      const failing = await playUntilDecodeError(CODECS);

      failing.fire('error', {
        ...DECODE_ERROR,
        sourceBufferName,
      });

      await reopened(CODECS);

      expect(refusals.map((refusal) => refusal.part)).toEqual([part]);
    });

    it('starts at the last seek of the viewer, and never says that it is at zero', async () => {
      const failing = await playUntilDecodeError(CODECS);

      failing.fire('error', DECODE_ERROR);
      const before = backend.currentTime();

      backend.currentTime(900);
      const next = await reopened(CODECS);

      expect([before, backend.currentTime(), next.loadedFrom]).toEqual([FAILED_AT, 900, [900]]);
    });

    it('does not try the failed values again for that file, but does for another one', async () => {
      const failing = await playUntilDecodeError(CODECS);

      failing.fire('error', DECODE_ERROR);
      await reopened(CODECS);
      const same = (await start(CODECS)).startLevel;
      const other = (await start(CODECS, 'https://example.invalid/other.m3u8')).startLevel;

      expect([same, other]).toEqual([1, 0]);
    });

    it.each([
      ['from the start', false, 1],
      ['after it had played', true, 0],
    ])('tells every file of values two files lost %s', async (_name, hasPlayed, level) => {
      for (const url of ['https://example.invalid/a.m3u8', 'https://example.invalid/b.m3u8']) {
        const instances = created.length;
        const failing = await playUntilDecodeError(CODECS, url, hasPlayed);

        failing.fire('error', DECODE_ERROR);
        const next = await vi.waitUntil(() => created[instances + 1]);

        next.levels = levelsFor(CODECS);
        await parseManifest(next);
      }

      expect((await start(CODECS, 'https://example.invalid/c.m3u8')).startLevel).toBe(level);
    });

    it('gives one error when no other version is left', async () => {
      const fatal: string[] = [];

      backend.on('stream:error', (error) =>
        fatal.push(String(error?.details)));

      const failing = await playUntilDecodeError(['h264-1080']);

      failing.fire('error', DECODE_ERROR);

      expect([fatal, created.length]).toEqual([['bufferAppendError'], 1]);
    });
  });
});

describe('Html5VideoBackend with a playlist that is only partly open', () => {
  const MASTER = 'https://example.invalid/master.m3u8';
  const H264_ONLY = ['h264-360', 'h264-1080', 'h264-1440'];
  const FIRST_H264 = EVERY_CODEC.indexOf('h264-360');

  /** The versions of an offer for the levels named in `names`. */
  function versionsFor(names: ReadonlyArray<string>): SourceVersion[] {
    return levelsFor(names).map(({ name, uri, bitrate, width, height, frameRate }) => ({
      id: name,
      url: MASTER,
      variantUri: uri,
      container: 'hls_fmp4',
      bitrate,
      video: {
        codec: 'H264',
        width,
        height,
        frameRate,
        bitDepth: 8,
        range: 'sdr',
      },
      sound: [],
    }));
  }

  async function startOpen(open: ReadonlyArray<string>): Promise<FakeHls> {
    const instance = created.length;

    void backend.load(MASTER, { versions: versionsFor(open) });
    const hls = await vi.waitUntil(() => created[instance]);

    hls.levels = levelsFor(EVERY_CODEC);
    await parseManifest(hls);

    return hls;
  }

  function automatic(hls: FakeHls, picked: number): number {
    const Controller = hls.config.abrController;

    if (!Controller)
      throw new Error('hls.js got no level controller');

    const controller = new Controller(hls);

    controller.nextAutoLevel = picked;

    return controller.nextAutoLevel;
  }

  it('starts on an open level and never lets automatic quality take another', async () => {
    const hls = await startOpen(H264_ONLY);
    const open = EVERY_CODEC.flatMap((name, index) =>
      H264_ONLY.includes(name)
        ? [index]
        : []);
    const taken = EVERY_CODEC.map((_name, index) => automatic(hls, index));

    expect(open).toContain(hls.startLevel);
    expect(taken.filter((index) => !open.includes(index))).toEqual([]);
    expect(backend.qualityLevels().map(({ index }) => index)).toEqual(open);
  });

  it('names a start level too when the browser answers nothing', async () => {
    Reflect.deleteProperty(navigator, 'mediaCapabilities');
    const hls = await startOpen(['h264-360']);

    expect([hls.startLevel, automatic(hls, 0)]).toEqual([FIRST_H264, FIRST_H264]);
  });

  it('gives a pick back when that level is closed while it plays', async () => {
    const hls = await startOpen(H264_ONLY);
    const failed: number[] = [];

    backend.on('quality:failed', ({ level }) =>
      failed.push(level));

    backend.setQuality(EVERY_CODEC.indexOf('h264-1080'));
    backend.setOpenVersions(versionsFor(['h264-360']));

    expect([failed, hls.nextLevel]).toEqual([[EVERY_CODEC.indexOf('h264-1080')], -1]);
  });

  it('takes a better version that opens, without a new load', async () => {
    refused = ['av01'];
    const hls = await startOpen(['hevc-360', 'h264-360']);
    const count = created.length;

    hls.bandwidthEstimate = 40_000_000;
    refused = [];
    backend.setOpenVersions(versionsFor(EVERY_CODEC));
    await vi.waitUntil(() => hls.nextAutoLevel >= 0);

    expect([EVERY_CODEC[hls.nextAutoLevel], hls.loadLevel, created.length])
      .toEqual(['av1-1080', -1, count]);
  });
});
