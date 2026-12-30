// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  ReasonCode,
  RequestableSource,
  SourceOffer,
  SourceRequest,
  SourceRequester,
  SourceVersion,
} from '@nomercy-entertainment/nomercy-player-core';
import type { SubtitleTrackRef } from '../types';
import { DrmError, PlayerError } from '@nomercy-entertainment/nomercy-player-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Html5VideoBackend } from '../adapters/video-backend/html5';
import { NMVideoPlayer } from '../index';

const PLAYER_ID = 'offered-item';

function version(id: string, codec: string): SourceVersion {
  return {
    id,
    url: `https://media.example.com/${id}.mp4`,
    container: 'mp4',
    bitrate: 4_000_000,
    video: {
      codec,
      width: 1920,
      height: 1080,
      frameRate: 24,
      bitDepth: 8,
      range: 'sdr',
    },
    sound: [{
      codec: 'Aac',
      channels: 2,
    }],
  };
}

function target(id: string): RequestableSource {
  const { url, ...source } = version(id, 'H264');

  return {
    ...source,
    videoAction: 'encode',
    soundAction: 'copy',
  };
}

const HEVC = version('hevc', 'H265');
const H264 = version('h264', 'H264');
const TARGET = target('target');

const SCREEN_REFUSES = new DrmError({
  code: 'core:drm/output-not-protected',
  scope: { kind: 'core' },
  reason: 'screen_hdcp_missing',
});

let player: NMVideoPlayer;
let element: HTMLVideoElement;
let seconds: number;
let mediaError: { code: number; message: string } | null;
let plays: number;
let told: string[];
let failures: PlayerError[];
let requests: SourceRequest[];
let calls: string[];
/** The app hands over a target when this settles. */
let making: Promise<void>;
/** The app answers a target with this "no". */
let refused: ReasonCode | undefined;
let backend: Html5VideoBackend;

const requester: SourceRequester = async (request) => {
  const { id } = request.target;

  requests.push(request);
  calls.push(`request ${id}`);
  await making;

  if (refused)
    return { refused };

  return {
    url: `https://media.example.com/${id}.mp4`,
    seek: async (to) => {
      calls.push(`seek ${to}`);
    },
    release: async () => {
      calls.push('release');
    },
  };
};

function describeElement(): void {
  Object.defineProperties(element, {
    paused: { configurable: true, get: () => plays === 0 },
    readyState: { configurable: true, get: () => 4 },
    error: { configurable: true, get: () => mediaError },
    currentTime: {
      configurable: true,
      get: () => seconds,
      set: (to: number) => {
        seconds = to;
      },
    },
  });

  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 1920, 1080));

  vi.spyOn(element, 'play').mockImplementation(async () => {
    plays += 1;
    element.dispatchEvent(new Event('play'));
  });
}

async function open(versions: SourceVersion[], targets: RequestableSource[] = []): Promise<void> {
  const offer: SourceOffer = {
    id: 'offer-1',
    versions,
    targets,
  };

  player.queue([
    {
      id: 'film',
      title: 'Film',
      offer,
    },
    {
      id: 'other',
      title: 'Other',
      url: 'https://media.example.com/other.mp4',
    },
  ]);

  await player.load(player.queue()[0]!);
}

async function breakDown(): Promise<void> {
  mediaError = {
    code: 3,
    message: 'the browser says so',
  };

  element.dispatchEvent(new Event('error'));
  mediaError = null;
  await vi.waitUntil(() => told.length > 2 || failures.length > 0);
}

beforeEach(async () => {
  seconds = 0;
  mediaError = null;
  plays = 0;
  told = [];
  failures = [];
  refused = undefined;
  requests = [];
  calls = [];
  making = Promise.resolve();

  vi.stubGlobal('MediaSource', { isTypeSupported: () => true });

  // A broken file is read over the network to name its cause; these servers give no parts.
  vi.stubGlobal('fetch', async () =>
    new Response(null, { status: 404 }));

  Object.defineProperty(navigator, 'mediaCapabilities', {
    configurable: true,
    value: {
      decodingInfo: async () => ({
        supported: true,
        smooth: true,
        powerEfficient: true,
      }),
    },
  });

  vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('probably');

  document.body.innerHTML = `<div id="${PLAYER_ID}"></div>`;
  backend = new Html5VideoBackend(document.body);
  element = backend.mediaElement();
  describeElement();

  player = new NMVideoPlayer(PLAYER_ID).setup({
    backendFactory: () => backend,
    sourceRequester: requester,
  });

  await player.ready();

  player.on('source:chosen', ({ id }) =>
    told.push(`chosen ${id}`));

  player.on('source:refused', ({ id }) =>
    told.push(`refused ${id}`));

  player.on('source:switched', ({ from, to }) =>
    told.push(`switched ${from} ${to}`));

  player.on('itemFailed', ({ error }) =>
    failures.push(error));
});

afterEach(async () => {
  await player.dispose();
  Reflect.deleteProperty(navigator, 'mediaCapabilities');
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('an item with an offer', () => {
  it('names the refused video format when no version plays', async () => {
    vi.spyOn(navigator.mediaCapabilities, 'decodingInfo').mockResolvedValue({
      supported: false,
      smooth: false,
      powerEfficient: false,
      keySystemAccess: null,
    });

    const failure = await open([HEVC]).catch((error: unknown) => {
      if (error instanceof PlayerError)
        return player.errorText(error);

      throw error;
    });

    expect(failure).toBe('This device cannot play H265 video.');
  });

  it('plays the best version without a url on the item', async () => {
    await open([HEVC, H264]);

    expect(told).toHaveLength(1);
    expect(element.src).toBe(`https://media.example.com/${told[0]?.split(' ')[1]}.mp4`);
  });

  it('takes the codec that the app puts first between two equal pictures', async () => {
    player.options = {
      ...player.options,
      videoCodecOrder: ['H264'],
    };

    await open([HEVC, H264]);

    expect(element.src).toBe(H264.url);
  });

  it('ends with the screen as the reason when that refuses protected video', async () => {
    await open([HEVC]);
    backend.stopSource(SCREEN_REFUSES);
    await vi.waitUntil(() => failures.length > 0);

    expect([told, failures[0]?.context?.['because']])
      .toEqual([['chosen hevc', 'refused hevc'], 'screen_hdcp_missing']);
  });

  // protection/output-alternative
  it('switches to the allowed version when the screen refuses the first', async () => {
    player.options = { ...player.options, videoCodecOrder: ['H265'] };
    await open([HEVC, H264]);
    await player.play();
    expect(element.src).toBe(HEVC.url);

    seconds = 12;
    backend.stopSource(SCREEN_REFUSES);
    await vi.waitUntil(() => told.length > 2 || failures.length > 0);

    expect(told.at(-1)).toBe('switched hevc h264');
    expect(element.src).toBe(H264.url);
    expect(seconds).toBe(12);
    expect(player.playState()).toBe('playing');
    expect(failures).toEqual([]);
  });

  it('rejects the load when the screen refuses the video before it is open', async () => {
    vi.spyOn(element, 'readyState', 'get').mockReturnValue(0);
    const load = backend.load('https://media.example.com/film.mp4');

    backend.stopSource(SCREEN_REFUSES);
    element.dispatchEvent(new Event('loadedmetadata'));

    await expect(load).rejects.toBe(SCREEN_REFUSES);
  });

  it('goes on in the next version at the same second, still playing', async () => {
    await open([HEVC, H264]);
    await player.play();
    const [first = ''] = told;

    seconds = 42;
    await breakDown();

    expect(told.at(-1)).toMatch(/^switched (?:hevc h264|h264 hevc)$/);
    expect(told[1]).toBe(first.replace('chosen', 'refused'));
    expect(seconds).toBe(42);
    expect(player.playState()).toBe('playing');
  });

  it('still plays in the next version when the browser paused on the broken one', async () => {
    await open([HEVC, H264]);
    await player.play();

    mediaError = {
      code: 3,
      message: 'the browser says so',
    };

    element.dispatchEvent(new Event('error'));
    element.dispatchEvent(new Event('pause'));
    mediaError = null;
    await vi.waitUntil(() => told.length > 2);

    expect(player.playState()).toBe('playing');
  });

  it('tells which file the source comes from, and only when the offer names it', async () => {
    const files: Array<string | undefined> = [];

    player.on('source:chosen', ({ fileId }) =>
      files.push(fileId));

    player.on('source:switched', ({ fileId }) =>
      files.push(fileId));

    await open([H264], [{
      ...TARGET,
      fileId: 'second-file',
    }]);

    await breakDown();

    expect(files).toEqual([undefined, 'second-file']);
  });

  it('keeps the subtitle of the viewer when the app gives the tracks of the new file', async () => {
    const subtitle = (file: string, type: string): SubtitleTrackRef => ({
      id: `${file}-${type}`,
      language: 'eng',
      type,
      label: type,
      url: `https://media.example.com/${file}/eng.${type}.vtt`,
    });

    vi.stubGlobal('fetch', async () =>
      new Response('WEBVTT'));

    await open([H264], [TARGET]);
    await player.replaceSidecarTracks({ subtitles: [subtitle('first', 'full'), subtitle('first', 'sdh')] });
    await player.subtitle(1);

    player.on('source:switched', () => {
      void player.replaceSidecarTracks({
        subtitles: [subtitle('second', 'sign'), subtitle('second', 'full'), subtitle('second', 'sdh')],
      });
    });

    await breakDown();

    await vi.waitUntil(() => player.subtitle()?.track.url.includes('second'));

    expect(player.subtitle()?.track.id).toBe('second-sdh');
  });

  it('tells one time that nothing is left, with the first reason', async () => {
    await open([H264]);
    await breakDown();

    expect(failures.map(({ code, reason }) => [code, reason])).toEqual([
      ['core:media/nothing-left', 'nothing_left'],
    ]);

    expect(failures[0]?.context?.['because']).toBe('measured_decode_error');
  });

  it('tells that the server is busy when it refuses the only target', async () => {
    refused = 'server_busy';

    await expect(open([], [TARGET])).rejects.toMatchObject({ context: { because: 'server_busy' } });
  });

  it('tries one more target after a server error, and then ends with that reason', async () => {
    const load = vi.spyOn(backend, 'load').mockRejectedValue(new PlayerError({
      code: 'core:stream/playlist',
      severity: 'error',
      scope: { kind: 'core' },
      reason: 'server_error',
    }));

    await expect(open([HEVC, H264], [TARGET])).rejects.toMatchObject({ reason: 'server_error' });

    expect(load).toHaveBeenCalledTimes(2);
  });

  it('asks for a target when nothing else plays, and moves it before the element', async () => {
    await open([], [TARGET]);
    await player.time(90);
    await vi.waitUntil(() => seconds === 90);

    expect(requests.map(({ target: { id }, startSeconds }) => [id, startSeconds]))
      .toEqual([['target', 0]]);

    expect(calls).toEqual(['request target', 'seek 90']);
  });

  it('takes a playlist as one source when the own player of the browser opens it', async () => {
    const url = 'https://media.example.com/film.m3u8';

    await open([HEVC, H264].map((source): SourceVersion => ({
      ...source,
      url,
      variantUri: `${source.id}.m3u8`,
      container: 'hls_fmp4',
    })), [TARGET]);

    expect(element.src).toBe(url);

    seconds = 42;
    await breakDown();

    expect(requests.map(({ startSeconds }) => startSeconds)).toEqual([42]);
    expect(told.at(-1)).toBe('switched hevc target');
  });

  it('releases a target that broke down before it asks for the next one', async () => {
    await open([], [TARGET, target('smaller')]);
    calls = [];

    mediaError = {
      code: 3,
      message: 'the browser says so',
    };

    element.dispatchEvent(new Event('error'));
    await vi.waitUntil(() => told.length > 2);

    expect(calls).toEqual(['release', 'request smaller']);
    expect(told.at(-1)).toBe('switched target smaller');
  });

  it.each([
    [true, 1, false],
    [true, 2, true],
    [false, 1, true],
    [false, 2, false],
  ] as const)('server request autoplay=%s presses=%s', async (autoplay, count, wanted) => {
    let release = (): void => {};
    let pending = false;
    let ready = false;

    making = new Promise<void>((resolve) => {
      release = resolve;
    });

    player.on('playPending', (value) => { pending = value; });
    player.on('mediaReady', () => { ready = true; });

    const offer = {
      id: 'offer-1',
      versions: [],
      targets: [TARGET],
    };

    player.queue([{ id: 'film', offer }]);

    player.item(0, { autoplay });
    await vi.waitUntil(() => requests.length === 1);
    const presses = Array.from({ length: count }, () =>
      player.togglePlayback());

    release();
    await Promise.all(presses);
    await vi.waitUntil(() => ready);
    expect(pending).toBe(false);

    expect(player.playState()).toBe(wanted
      ? 'playing'
      : 'paused');

    expect(element.paused).toBe(!wanted);
    expect(plays).toBe(Number(wanted));
  });

  it('plays a target that stutters on until the next one is there', async () => {
    let make = (): void => {};

    const isMade = new Promise<void>((resolve) => {
      make = resolve;
    });

    await open([], [TARGET, target('smaller')]);
    calls = [];
    making = isMade;

    backend.emit('source:measured', {
      result: {
        reason: 'measured_dropped_frames',
        atSeconds: 8,
      },
    });

    await vi.waitUntil(() => requests.length > 1);
    const whileMaking = [element.src, ...calls];

    make();
    await vi.waitUntil(() => told.length > 1);

    expect(whileMaking).toEqual(['https://media.example.com/target.mp4', 'request smaller']);
    expect(calls).toEqual(['request smaller', 'release']);
    expect(element.src).toBe('https://media.example.com/smaller.mp4');
  });

  it('ends a target when the player is disposed', async () => {
    await open([], [TARGET]);
    await player.dispose();

    expect(calls).toEqual(['request target', 'release']);
  });

  it('releases a target when another item loads', async () => {
    await open([], [TARGET]);
    await player.load(player.queue()[1]!);

    expect(calls).toEqual(['request target', 'release']);
  });
});

describe('a change of the device while an offer plays', () => {
  const HEVC_TYPE = /hvc1|hev1/;
  let output: EventTarget;
  let isHevcRefused: boolean;
  let asked: number;

  beforeEach(() => {
    output = new EventTarget();
    isHevcRefused = false;
    asked = 0;

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: output,
    });

    // H.265 plays well here and H.264 stutters, so H.265 is the better group.
    Object.defineProperty(navigator, 'mediaCapabilities', {
      configurable: true,
      value: {
        decodingInfo: async ({ video }: MediaDecodingConfiguration) => {
          asked += 1;
          const isHevc = HEVC_TYPE.test(video?.contentType ?? '');

          return {
            supported: !(isHevc && isHevcRefused),
            smooth: video === undefined || isHevc,
            powerEfficient: true,
          };
        },
      },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(navigator, 'mediaDevices');
  });

  function tell(): void {
    output.dispatchEvent(new Event('devicechange'));
  }

  async function wait(milliseconds: number): Promise<void> {
    await vi.advanceTimersByTimeAsync(milliseconds);
  }

  // The DOM types do not call the screen an event target, and the test browser's screen is one of
  // its own kind, so it is told apart by the method.
  function canTell(target: unknown): target is Pick<EventTarget, 'dispatchEvent'> {
    return typeof target === 'object' && target !== null && 'dispatchEvent' in target;
  }

  function turnScreen(): void {
    const screens: ReadonlyArray<unknown> = [globalThis.screen];

    screens.filter(canTell).forEach((screen) =>
      screen.dispatchEvent(new Event('change')));
  }

  async function change(refusesHevc: boolean): Promise<void> {
    isHevcRefused = refusesHevc;
    tell();
    await wait(1000);
  }

  const surround = {
    ...version('surround', 'H264'),
    sound: [{ codec: 'Aac', channels: 6 }],
  } as const satisfies SourceVersion;

  function setOutput(channels: number): void {
    Object.defineProperty(navigator, 'mediaCapabilities', {
      configurable: true,
      value: {
        decodingInfo: async ({ audio }: MediaDecodingConfiguration) => ({
          supported: Number(audio?.channels ?? 0) <= channels,
          smooth: true,
          powerEfficient: true,
        }),
      },
    });
  }

  // sound/stereo-fallback
  it('chooses stereo AAC when six channels cannot play', async () => {
    setOutput(2);
    await open([surround, H264]);

    expect(element.src).toBe(H264.url);
    expect(told).toContain('chosen h264');
  });

  // sound/route-fallback
  it('continues at the same second in stereo when surround stops working', async () => {
    setOutput(6);
    await open([surround, H264]);
    await player.play();
    expect(element.src).toBe(surround.url);

    vi.useFakeTimers();
    seconds = 27;
    setOutput(2);
    tell();
    await wait(1000);

    expect([element.src, seconds, player.playState(), failures]).toEqual([
      H264.url,
      27,
      'playing',
      [],
    ]);
  });

  // sound/hotplug
  it('checks audio support again on both Bluetooth and HDMI changes', async () => {
    // A file with incomplete channel metadata ranks below a known playable file.
    const fallback = {
      ...H264,
      sound: [{ codec: 'Aac', unknown: ['channels'] }],
    } as const satisfies SourceVersion;

    setOutput(6);
    await open([surround, fallback]);
    await player.play();
    expect(element.src).toBe(surround.url);
    vi.useFakeTimers();

    setOutput(2);
    tell();
    await wait(1000);
    expect(element.src).toBe(H264.url);

    setOutput(6);
    tell();
    await wait(30_000);
    expect(element.src).toBe(surround.url);
    expect(told).toContain('switched h264 surround');
    expect(player.playState()).toBe('playing');
  });

  async function openBoth(): Promise<void> {
    await open([HEVC, H264]);
    vi.useFakeTimers();
  }

  it('leaves a version that becomes no at the same second, without an error', async () => {
    await openBoth();
    await player.play();
    seconds = 42;

    await change(true);

    expect([told, element.src, seconds, player.playState(), failures]).toEqual([
      ['chosen hevc', 'refused hevc', 'switched hevc h264'],
      H264.url,
      42,
      'playing',
      [],
    ]);
  });

  it('counts changes that come together as one', async () => {
    await openBoth();
    isHevcRefused = true;

    tell();
    await wait(999);
    tell();
    await wait(999);
    const before = element.src;

    await wait(1);

    expect([before, element.src]).toEqual([HEVC.url, H264.url]);
  });

  it('does not remember a no, so the better version comes back', async () => {
    await openBoth();
    await change(true);
    await wait(30_000);

    await change(false);

    expect(element.src).toBe(HEVC.url);
  });

  it('tells the move to a better version as a switch, never as a new choice', async () => {
    const because: string[] = [];

    await openBoth();

    player.on('source:switched', (change) =>
      because.push(change.because.reason));

    await change(true);
    await wait(30_000);

    await change(false);

    expect([told, because]).toEqual([
      ['chosen hevc', 'refused hevc', 'switched hevc h264', 'switched h264 hevc'],
      ['video_codec_missing', 'unexplained_error'],
    ]);
  });

  it('keeps one move in thirty seconds, but a no does not wait', async () => {
    await openBoth();
    await change(true);

    await change(false);
    const early = element.src;

    await wait(30_000);

    expect([early, element.src]).toEqual([H264.url, HEVC.url]);
  });

  it('takes the time between two moves from the setting', async () => {
    player.options = {
      ...player.options,
      deviceMoveIntervalMs: 2000,
    };

    await openBoth();
    await change(true);

    await change(false);
    await wait(2000);

    expect(element.src).toBe(HEVC.url);
  });

  it('holds back a better version when the viewer picked the quality', async () => {
    await openBoth();
    await change(true);
    await wait(30_000);
    player.quality(0);

    await change(false);

    expect(element.src).toBe(H264.url);
  });

  it('leaves a no even when the viewer picked the quality', async () => {
    await openBoth();
    player.quality(0);

    await change(true);

    expect(element.src).toBe(H264.url);
  });

  it('does not move for a version of the same group', async () => {
    await open([H264, version('second', 'H264')]);
    const before = element.src;

    vi.useFakeTimers();
    await change(false);

    expect([element.src, told.length]).toEqual([before, 1]);
  });

  it('keeps a paused player paused', async () => {
    await openBoth();

    await change(true);

    expect([element.src, plays]).toEqual([H264.url, 0]);
  });

  it('asks again when the screen changes', async () => {
    await openBoth();
    isHevcRefused = true;

    turnScreen();
    await wait(1000);

    expect(element.src).toBe(H264.url);
  });

  it('stops listening when another item loads', async () => {
    await openBoth();
    await player.load(player.queue()[1]!);
    const before = asked;

    await change(true);

    expect([asked, element.src]).toEqual([before, 'https://media.example.com/other.mp4']);
  });
});
