// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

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
}

interface FakeConfig {
  autoStartLoad?: boolean;
  startLevel?: number;
  abrController?: new (hls: FakeHls) => { nextAutoLevel: number };
}

interface FakeHls {
  config: FakeConfig;
  levels: FakeLevel[];
  startLevel: number;
  loadLevel: number;
  nextLevel: number;
  nextAutoLevel: number;
  autoLevelCapping: number;
  autoLevelEnabled: boolean;
  bandwidthEstimate: number;
  loadedFrom: number[];
  fire: (event: string) => void;
}

const created = vi.hoisted((): FakeHls[] => []);

vi.mock('hls.js', () => {
  class AbrController {
    hls: FakeHls;
    picked = -1;

    constructor(hls: FakeHls) {
      this.hls = hls;
    }

    get nextAutoLevel(): number {
      return this.picked;
    }

    set nextAutoLevel(level: number) {
      this.picked = level;
    }
  }

  class Hls implements FakeHls {
    static isSupported = (): boolean => true;
    static DefaultConfig = { abrController: AbrController };
    static ErrorTypes = {};
    static Events = {
      MANIFEST_PARSED: 'manifestParsed',
      ERROR: 'error',
      FRAG_LOADED: 'fragLoaded',
      FRAG_BUFFERED: 'fragBuffered',
      LEVEL_SWITCHED: 'levelSwitched',
      FRAG_CHANGED: 'fragChanged',
      BUFFER_APPENDED: 'bufferAppended',
      LEVEL_LOADED: 'levelLoaded',
      AUDIO_TRACKS_UPDATED: 'audioTracksUpdated',
      AUDIO_TRACK_SWITCHED: 'audioTrackSwitched',
    };

    levels: FakeLevel[] = [];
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
    loadedFrom: number[] = [];
    private readonly _listeners: Array<[string, () => void]> = [];

    constructor(readonly config: FakeConfig) {
      created.push(this);
    }

    on(event: string, listener: () => void): void {
      this._listeners.push([event, listener]);
    }

    fire(event: string): void {
      this._listeners.filter(([name]) => name === event).forEach(([, listener]) => listener());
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

async function load(names: ReadonlyArray<string>, startTime = 0): Promise<FakeHls> {
  const instance = created.length;

  void backend.load('https://example.invalid/master.m3u8', { startTime });
  const hls = await vi.waitUntil(() => created[instance]);

  hls.levels = levelsFor(names);

  return hls;
}

async function parseManifest(hls: FakeHls): Promise<void> {
  hls.fire('manifestParsed');
  await vi.waitUntil(() => hls.loadedFrom.length > 0);
}

async function start(names: ReadonlyArray<string>): Promise<FakeHls> {
  const hls = await load(names);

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

    expect(nextLevelAfter(hls, 0)).toBe(EVERY_CODEC.indexOf('hevc-360'));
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

  it('gives the standby decoder the level that plays now', async () => {
    const hls = await start(EVERY_CODEC);

    hls.loadLevel = EVERY_CODEC.indexOf('av1-1080');
    backend.setStandbyDecoder(true);
    void backend.prerollAt(100);

    expect(created.at(-1)?.config.startLevel).toBe(EVERY_CODEC.indexOf('av1-1080'));
  });
});
