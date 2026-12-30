// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { VideoPlayerConfig } from '../types';
import {
  MemoryStorageBackend,
  parseVttSubtitles,
} from '@nomercy-entertainment/nomercy-player-core';
import FakeHls from '@nomercy-entertainment/test-support/hls.js';
import { mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Html5VideoBackend } from '../adapters/video-backend/html5';
import { NMVideoPlayer } from '../index';
import { AssSubtitlesPlugin } from '../plugins/ass-subtitles';
import { desktopUiPlugin } from '../plugins/desktop-ui';
import { subtitleOverlayPlugin } from '../plugins/subtitle-overlay';
import { reading, resetFake } from './plugins/ass-subtitles-fake';

vi.mock('@nomercy-entertainment/nomercy-libass', async (importOriginal) => {
  const { fakeLibass } = await import('./plugins/ass-subtitles-fake');

  return fakeLibass(await importOriginal());
});

const first = '/shore.vtt';
const second = '/coast.vtt';
const shore = 'WEBVTT\n\n00:01.000 --> 00:04.000\nShore';
const coast = 'WEBVTT\n\n00:01.000 --> 00:04.000\nCoast';

let player: NMVideoPlayer;
let backend: Html5VideoBackend;
let video: HTMLVideoElement;
let requests: string[];
let answers: Map<string, Promise<string>>;
let status: number;

beforeEach(() => {
  const host = mount('shore');

  resetFake();
  backend = new Html5VideoBackend(host);

  player = new NMVideoPlayer(host.id);
  video = backend.mediaElement();
  vi.spyOn(video, 'duration', 'get').mockReturnValue(8);
  vi.spyOn(video, 'readyState', 'get').mockReturnValue(2);

  Object.defineProperties(video, {
    videoWidth: { value: 1280 },
    videoHeight: { value: 720 },
  });

  requests = [];
  status = 200;
  answers = new Map([[first, Promise.resolve(shore)], [second, Promise.resolve(coast)]]);

  vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
    const url = input instanceof Request
      ? input.url
      : String(input);
    const path = new URL(url, 'https://example.com').pathname;

    requests.push(path);

    return new Response(await answers.get(path), { status });
  });
});

afterEach(async () => {
  FakeHls.onLoadSource = undefined;
  await player.dispose();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

type Mode = 'overlay' | 'menu' | 'native' | 'stream' | 'styled';

async function start(options: VideoPlayerConfig = {}, mode: Mode = 'overlay') {
  player.setup({
    baseUrl: 'https://example.com',
    backendFactory: () => backend,
    storage: new MemoryStorageBackend(),
    autoPlay: false,
    ...options,
  });

  if (mode === 'menu') {
    player.addPlugin(desktopUiPlugin, { buttons: { subtitles: true } });
  } else if (mode === 'styled') {
    player.addPlugin(AssSubtitlesPlugin);
  } else if (mode !== 'native') {
    player.addPlugin(subtitleOverlayPlugin);
  }

  await player.ready();
  await player.backend('html5');

  const film = movie(mode === 'stream');

  player.queue([film]);
  await player.load(film);
}

function movie(stream: boolean) {
  return {
    id: 'shore',
    title: 'Shore',
    url: stream
      ? '/shore.m3u8'
      : '/shore.mp4',
    subtitles: [
      {
        id: 'shore',
        url: first,
        language: 'en',
        label: 'English',
      },
      {
        id: 'coast',
        url: second,
        language: 'nl',
        label: 'Dutch',
      },
    ],
  };
}

function words() {
  const spans = player.container.querySelectorAll('.subtitle-text');

  return Array.from(spans, (span) => span.textContent);
}

function tick(seconds: number) {
  video.currentTime = seconds;
  video.dispatchEvent(new Event('timeupdate'));

  return words();
}

async function showFirst() {
  await player.subtitle(0);
  await vi.waitFor(() => expect(tick(2)).toEqual(['Shore']));
}

function holdSecond() {
  let release = () => {};

  answers.set(second, new Promise((resolve) => {
    release = () => resolve(coast);
  }));

  return release;
}

// subtitles/lazy subtitles/unselected
it('requests only the selected caption file and waits for selection', async () => {
  await start();
  tick(1);
  expect(requests).toEqual([]);

  await player.subtitle(1);
  await vi.waitFor(() => expect(tick(2)).toEqual(['Coast']));
  expect(requests).toEqual([second]);
});

// subtitles/no-match
it('leaves captions off when the preferred language is missing', async () => {
  await start({ defaultSubtitleLanguage: 'fr' });

  expect(player.subtitles().map((track) => track.language)).toEqual(['en', 'nl']);
  expect(player.subtitle()).toBeNull();
  expect(requests).toEqual([]);
});

// subtitles/no-storage
it('leaves saved caption styles unread and unchanged without a style store', async () => {
  const storage = new MemoryStorageBackend();
  const key = 'subtitle-style';

  storage.setJSON(key, { fontSize: 173 });
  const reads = vi.spyOn(storage, 'getJSON');
  const rawReads = vi.spyOn(storage, 'get');

  await start({ storage });
  expect(player.subtitleStyle().fontSize).not.toBe(173);
  player.subtitleStyle({ fontSize: 135 });
  expect(player.subtitleStyle().fontSize).toBe(135);
  await player.dispose();

  expect([...reads.mock.calls, ...rawReads.mock.calls]).not.toContainEqual([key]);
  expect(storage.getJSON(key)).toEqual({ fontSize: 173 });
});

// subtitles/switch subtitles/clear-old
it('clears the previous captions while the next file is loading', async () => {
  await start();
  await showFirst();
  const release = holdSecond();

  await player.subtitle(1);
  await vi.waitUntil(() => requests.includes(second));
  const pending = tick(2.5);

  release();
  expect(pending).toEqual([]);
  await vi.waitFor(() => expect(tick(3)).toEqual(['Coast']));
});

// subtitles/off-clears
it('clears the selected track and its visible words when turned off', async () => {
  await start();
  await showFirst();
  await player.subtitle(null);

  expect(player.subtitle()).toBeNull();
  expect(words()).toEqual([]);
  expect(tick(3)).toEqual([]);
});

// subtitles/remove-in-flight
it('ignores a file that finishes after its track is removed', async () => {
  await start();
  const release = holdSecond();

  await player.subtitle(1);
  await vi.waitUntil(() => requests.includes(second));
  player.removeSubtitleTrack('coast');
  release();
  await vi.waitFor(() => expect(player.subtitle()).toBeNull());
  await new Promise<void>((resolve) => setImmediate(resolve));

  expect(player.subtitles().map((track) => track.id)).toEqual(['shore']);
  expect(tick(2)).toEqual([]);
});

// subtitles/indent
it('keeps multiline captions and blank separators when the file is indented', () => {
  const source = `${shore}\nBoat\n\n00:05.000 --> 00:07.000\nWave`;
  const pasted = source.split('\n').map((line) => `  ${line}`).join('\n');
  const original = parseVttSubtitles(source).cues;

  expect(original.map((cue) => cue.payload.text)).toEqual(['Shore\nBoat', 'Wave']);
  expect(parseVttSubtitles(pasted).cues).toEqual(original);
});

// subtitles/overlap
it('shows both voices during the overlap and only the later voice afterward', async () => {
  answers.set(first, Promise.resolve(`${shore}\n\n00:03.000 --> 00:06.000\nBoat`));
  await start();
  await showFirst();

  expect(tick(3.5)).toEqual(['Shore', 'Boat']);
  expect(tick(4.5)).toEqual(['Boat']);
});

// subtitles/bad-time
it('never displays a caption that ends before it starts', async () => {
  answers.set(first, Promise.resolve(`${shore}\n\n00:06.000 --> 00:03.000\nReversed`));
  await start();
  await showFirst();

  expect(tick(3)).toEqual(['Shore']);
  expect(tick(5)).toEqual([]);
  expect(tick(6)).toEqual([]);
});

// subtitles/skipped-cue
it('announces a crossed message during playback but stays silent across a seek', async () => {
  const short = '\n\n00:04.100 --> 00:04.200\nBell';
  const skipped = '\n\n00:05.100 --> 00:05.200\nHorn';

  answers.set(first, Promise.resolve(shore + short + skipped));
  await start();
  const starts: number[] = [];

  player.on('cue:enter', ({ cue }) => {
    starts.push(cue.start);
  });

  await beginPlayback();
  await showFirst();
  tick(4);
  tick(4.25);
  await player.time(6);
  video.dispatchEvent(new Event('seeked'));
  tick(6);

  expect(player.time()).toBe(6);
  expect(starts).toEqual([1, 4.1]);
});

// subtitles/position
it('places a cue on both axes with individual CSS properties', async () => {
  const placed = shore.replace('04.000', '04.000 line:15% align:end size:35%');

  answers.set(first, Promise.resolve(placed));
  await start();
  await showFirst();
  const area = player.container.querySelector<HTMLElement>('.subtitle-area');

  expect(area?.style.top).toBe('15%');
  expect(area?.style.left).toBe('65%');
  expect(area?.style.width).toBe('35%');
  expect(area?.style.bottom).toBe('');
});

// subtitles/last-exit
it('clears the last caption before the ended listener runs', async () => {
  await start();
  await showFirst();
  const atEnd: string[][] = [];

  player.on('ended', () =>
    atEnd.push(words()));

  vi.spyOn(video, 'duration', 'get').mockReturnValue(4);
  tick(4);
  video.dispatchEvent(new Event('ended'));

  expect(atEnd).toEqual([[]]);
});

// subtitles/clipping
it('shows captions on the film clock and hides the next cue at a held clip end', async () => {
  answers.set(first, Promise.resolve(`${shore}\n\n00:05.050 --> 00:07.000\nOutside`));
  await start();
  await beginPlayback();
  await showFirst();
  const boundaries: number[] = [];
  const starts: number[] = [];

  player.on('segmentBoundary', ({ endSec }) =>
    boundaries.push(endSec));

  player.on('seek', ({ time }) =>
    starts.push(time));

  player.playSegment({
    startSec: 2.5,
    endSec: 5,
    onEnd: 'hold',
  });

  await vi.waitFor(() => expect(starts).toEqual([2.5]));
  expect(tick(3)).toEqual(['Shore']);
  tick(5.1);
  await vi.waitUntil(() => video.paused);
  expect(boundaries).toEqual([5]);
  expect(words()).toEqual([]);
});

// subtitles/checked
it('tells a screen reader when captions turn on and off', async () => {
  await start({}, 'menu');
  const button = player.container.querySelector('button[id="subtitles"]');
  const state = () => button?.getAttribute('aria-pressed');

  expect(button).toBeInstanceOf(HTMLButtonElement);
  const before = state();

  await player.subtitle(0);
  expect(player.subtitle()?.track.id).toBe('shore');
  const enabled = state();

  await player.subtitle(null);

  expect([before, enabled, state()]).toEqual(['false', 'true', 'false']);
});

// subtitles/setting-labels
it('names each caption setting separately for screen readers', async () => {
  await start({}, 'menu');
  player.getPlugin(desktopUiPlugin)?.openSubMenu('subtitleSettings');
  const rows = player.container.querySelectorAll('.subtitleSettings-scroll-container button');
  const names = Array.from(rows, (row) =>
    row.getAttribute('aria-label'));
  const keys = [
    'font',
    'textSize',
    'textColor',
    'textOpacity',
    'edgeStyle',
    'backgroundColor',
    'backgroundOpacity',
    'areaColor',
    'areaOpacity',
  ];
  const labels = keys.map((key) => player.t(`plugin.desktop-ui.menu.subtitle.${key}`));

  expect(names).toEqual([...labels, player.t('plugin.desktop-ui.menu.reset')]);
  expect(new Set(names).size).toBe(10);
});

// subtitles/srt
it('preserves fractional timing and emphasis in the native SubRip track', async () => {
  const file = '/bay.srt';
  const source = '1\r\n00:00:01,125 --> 00:00:02,875\r\n<i>Bay</i>\r\n';

  answers.set(file, Promise.resolve(source));
  await start({}, 'native');
  const blobs: Blob[] = [];

  vi.spyOn(URL, 'createObjectURL').mockImplementation((object) => {
    if (object instanceof Blob) {
      blobs.push(object);
    }

    return 'blob:bay';
  });

  player.addSubtitleTrack({
    url: file,
    language: 'fr',
    label: 'French',
  });

  await player.subtitle(2);

  expect(video.querySelector('track')?.getAttribute('src')).toBe('blob:bay');
  const text = await blobs[0]?.text();

  expect(parseVttSubtitles(text ?? '').cues).toMatchObject([{
    start: 1.125,
    end: 2.875,
    payload: { markup: '<i>Bay</i>', text: 'Bay' },
  }]);
});

async function beginPlayback() {
  await video.play();
  tick(1);
  expect(player.playState()).toBe('playing');
  expect(player.time()).toBe(1);
}

function verifyContinuedPlayback() {
  expect(video.paused).toBe(false);
  tick(3);
  expect(player.playState()).toBe('playing');
  expect(player.time()).toBe(3);
  expect(player.item()?.id).toBe('shore');
}

// subtitles/optional-failure subtitles/load-failure
it.each([
  [404, 'subtitle:sidecar-load-failed'],
  [200, 'subtitle:sidecar-parse-failed'],
])('warns which caption file failed and keeps playing after HTTP %i', async (response, code) => {
  status = response;
  answers.set(second, Promise.resolve('Broken file'));
  await start();
  const warnings: object[] = [];
  const errors: string[] = [];

  player.on('warning', ({ error }) =>
    warnings.push(error));

  player.on('error', ({ error }) =>
    errors.push(error.code));

  await beginPlayback();
  await player.subtitle(1);

  await vi.waitFor(() => expect(warnings).toMatchObject([{
    code,
    context: { url: second, language: 'nl' },
  }]));

  verifyContinuedPlayback();
  expect(errors).toEqual([]);
  expect(words()).toEqual([]);
});

// subtitles/load-failure
it('reports a failed styled caption request while the film keeps moving', async () => {
  await start({}, 'styled');
  const plugin = player.getPlugin(AssSubtitlesPlugin);

  if (!plugin)
    throw new Error('Missing subtitle renderer');

  const reports: string[] = [];

  player.on('warning', ({ error }) =>
    reports.push(error.code));

  player.on('error', ({ error }) =>
    reports.push(error.code));

  reading.on = true;
  status = 404;
  await beginPlayback();
  await plugin.subtitle('https://example.com/bay.ass');

  expect(requests).toContain('/bay.ass');
  expect(reports).toContain('libass:track/invalid');
  expect(plugin.subtitle()).toBeNull();
  verifyContinuedPlayback();
});

async function streamPlayer() {
  const sources: FakeHls[] = [];

  FakeHls.onLoadSource = (stream) => {
    sources.push(stream);
  };

  await start({}, 'stream');
  const [stream] = sources;

  if (!stream)
    throw new Error('Missing stream');

  return stream;
}

// subtitles/reattach
it.each([true, false])('keeps external captions after reconnect (on = %s)', async (enabled) => {
  const stream = await streamPlayer();
  const reopened: string[] = [];

  await showFirst();

  if (!enabled) {
    await player.subtitle(null);
  }

  FakeHls.onLoadSource = (next, url) => {
    if (next !== stream) {
      reopened.push(url);
    }
  };

  stream.fire('hlsError', {
    type: 'muxError',
    details: 'fragParsingError',
    fatal: true,
  });

  await vi.waitUntil(() => reopened.length > 0 && backend.state() === 'paused');
  const selected = enabled
    ? 'shore'
    : undefined;
  const visible = enabled
    ? ['Shore']
    : [];

  expect(reopened).toEqual(['https://example.com/shore.m3u8']);
  expect(tick(5)).toEqual([]);
  expect(player.subtitles().map((track) => track.id)).toEqual(['shore', 'coast']);
  expect(player.subtitle()?.track.id).toBe(selected);
  expect(tick(2)).toEqual(visible);
});

function captionTrack(text: string) {
  const cues = [{ text }];

  return Object.assign(new EventTarget(), {
    kind: 'captions',
    language: 'fr',
    label: 'French',
    mode: 'disabled',
    cues,
    activeCues: cues,
    removeCue(cue: { text: string }) {
      const index = cues.indexOf(cue);

      if (index >= 0) {
        cues.splice(index, 1);
      }
    },
  });
}

// subtitles/repeated-segment
it('updates replaced active text on the next tick without a cue change event', async () => {
  await start();
  const track = captionTrack('Harbor');

  Object.defineProperty(video, 'textTracks', { value: [track] });
  await player.subtitle(0);
  expect(tick(2)).toEqual(['Harbor']);

  track.cues.splice(0, 1, { text: 'Pier' });
  expect(tick(3)).toEqual(['Pier']);
});

// subtitles/bad-embedded
it('continues playback past malformed markup in an embedded caption', async () => {
  await start();
  const track = captionTrack('<b><i>Bay</b></i><broken');

  Object.defineProperty(video, 'textTracks', { value: [track] });
  await beginPlayback();
  await player.subtitle(0);
  verifyContinuedPlayback();
  const emphasized = player.container.querySelector('.subtitle-text b');

  expect(emphasized?.textContent).toBe('Bay');
});

// subtitles/return-track
it('preserves an embedded track with no reload URL across a streamed selection', async () => {
  const stream = await streamPlayer();
  const local = captionTrack('Harbor');
  const streamed = captionTrack('Boat');

  streamed.language = 'de';
  streamed.kind = 'subtitles';
  streamed.label = 'German';

  stream.subtitleTracks = [
    { lang: local.language, name: local.label },
    {
      lang: streamed.language,
      name: streamed.label,
      url: '/stream.m3u8',
    },
  ];

  Object.defineProperty(video, 'textTracks', { value: [local, streamed] });
  await player.subtitle(0);
  expect(player.subtitle()?.track.url).toBe('');
  expect(words()).toEqual(['Harbor']);
  await player.subtitle(1);
  expect(player.subtitle()?.track.url).toBe('/stream.m3u8');
  expect(words()).toEqual(['Boat']);
  await player.subtitle(0);
  expect(words()).toEqual(['Harbor']);
  expect(requests).toEqual([]);
});
