// Copyright (c) NoMercy Entertainment
// SPDX-License-Identifier: Apache-2.0

import type { MusicPlayerConfig } from '../types';
import { FakeCastSender } from '@nomercy-entertainment/test-support/cast-sender';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NMMusicPlayer } from '../index';
import { CastSenderPlugin } from '../plugins/cast-sender';
import { MediaSessionPlugin } from '../plugins/media-session';

const server = 'https://media.example.com';
const haveEnoughData = 4;
const baseUrl = `${server}/library`;
const first = {
  id: 'one',
  name: 'One',
  url: '/one.mp3',
  image: '/images/music/one.jpg',
};
const second = {
  id: 'two',
  name: 'Two',
  url: '/two.mp3',
};

let player: NMMusicPlayer;
let receiver: FakeCastSender;

function decode(this: HTMLMediaElement): void {
  if (!this.hasAttribute('src')) return;

  Object.defineProperties(this, {
    duration: { value: 100, configurable: true },
    readyState: { value: haveEnoughData, configurable: true },
  });

  this.dispatchEvent(new Event('loadedmetadata'));
  this.dispatchEvent(new Event('canplay'));
}

beforeEach(() => {
  vi.useFakeTimers();

  vi.stubGlobal('fetch', async () =>
    new Response(''));

  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(decode);
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  receiver = new FakeCastSender();
  receiver.install();

  const mount = document.createElement('div');

  mount.id = 'requests';
  document.body.appendChild(mount);
  player = new NMMusicPlayer(mount.id);
});

afterEach(async () => {
  await player.dispose();
  receiver.uninstall();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.replaceChildren();
});

async function setup(options: MusicPlayerConfig = {}): Promise<void> {
  player.setup({ backend: 'audio-element', ...options });
  await player.ready();
}

// system-setup/url-warning-reaches-logger
it('warns through the default player logger about a relative poster', async () => {
  await setup({ logLevel: 'warn' });
  const warnings = vi.spyOn(console, 'warn').mockImplementation(() => {});

  await player.resolveUrl(first.image, 'poster');

  expect(warnings.mock.calls).toContainEqual([
    '[nmplayer]',
    expect.stringContaining(first.image),
  ]);
});

// system-setup/plugin-stream-url-as-given
it('loads an absolute plugin stream without changing its address', async () => {
  const url = 'https://stream.example.com/live.mp3?channel=2&quality=high';

  await setup({ baseUrl });
  await player.load({ ...first, url });

  expect(player.backend().mediaElement().src).toBe(url);
});

// sound-queue/fade-relative-url-not-resolved
it('uses the normal media base for the incoming fade track', async () => {
  await setup({ baseUrl });
  player.queue([first, second]);
  await player.load(first);
  expect(player.backend().mediaElement().src).toBe(`${baseUrl}/one.mp3`);

  await player.crossfadeTo(second, { duration: 0 });

  expect(player.item()?.id).toBe(second.id);
  expect(player.backend().mediaElement().src).toBe(`${baseUrl}/two.mp3`);
});

async function publishArtwork(options: MusicPlayerConfig): Promise<void> {
  vi.stubGlobal('navigator', {
    mediaSession: { setActionHandler() {}, setPositionState() {} },
    userAgent: navigator.userAgent,
  });

  vi.stubGlobal('MediaMetadata', class {
    constructor(data: MediaMetadataInit) {
      Object.assign(this, data);
    }
  });

  player.addPlugin(MediaSessionPlugin);
  player.addPlugin(CastSenderPlugin);
  await setup(options);
  player.queue([first]);
  await player.load(first);
  await vi.advanceTimersByTimeAsync(0);
}

// system-setup/artwork-url-once
it('keeps a single music image folder on the system cover', async () => {
  await publishArtwork({ baseUrl, baseImageUrl: server });

  expect(navigator.mediaSession.metadata?.artwork[0]?.src).toBe(`${server}${first.image}`);
});

// picture/artwork-base
it('shares an authorized image address with the system and receiver', async () => {
  const imageBase = 'https://images.example.com/account';
  const expected = `${imageBase}${first.image}?access=example`;

  await publishArtwork({
    baseUrl,
    baseImageUrl: imageBase,
    auth: { transformUrl: (path) =>
      path === first.image
        ? `${path}?access=example`
        : path },
  });

  const poster = await player.resolveUrl(first.image, 'poster');

  expect(poster.href).toBe(expected);
  expect(navigator.mediaSession.metadata?.artwork[0]?.src).toBe(expected);
  await player.getPlugin(CastSenderPlugin)?.connect();
  await vi.advanceTimersByTimeAsync(0);
  expect(receiver.loads[0]?.media.metadata).toMatchObject({ images: [{ url: expected }] });
});

function tick(time: number): void {
  player.emit('time', {
    ...player.timeData(),
    time,
    position: time,
  });
}

function recordPreload() {
  const locks: string[] = [];
  const requests: string[] = [];

  vi.stubGlobal('navigator', {
    userAgent: navigator.userAgent,
    wakeLock: {
      async request(kind: string) {
        locks.push(kind);

        return { released: false, async release() {} };
      },
    },
  });

  vi.stubGlobal('fetch', async (input: RequestInfo | URL, options?: RequestInit) => {
    const request = new Request(input, options);

    requests.push(`${request.method} ${request.url}`);

    return new Response('');
  });

  return { locks, requests };
}

async function attemptAutoplay() {
  const refusals: string[] = [];

  await setup({ baseUrl });

  player.on('playPrevented', ({ reason }) =>
    refusals.push(reason));

  player.queue([first]);
  player.item(first, { autoplay: true });
  await vi.advanceTimersByTimeAsync(0);

  return { refusals, audio: player.backend().mediaElement() };
}

// start/silent-refusal
it('reports blocked autoplay when the ready decoder silently stays paused', async () => {
  const { audio, refusals } = await attemptAutoplay();

  expect(audio.readyState).toBe(haveEnoughData);
  expect(audio.paused).toBe(true);
  await vi.advanceTimersByTimeAsync(10000);
  expect(refusals).toEqual(['backend-refused']);
  expect(player.playState()).toBe('paused');
});

// start/late-autoplay
it('a short wait for sound after buffering raises no autoplay warning', async () => {
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });

  vi.mocked(HTMLMediaElement.prototype.play).mockReturnValueOnce(pending);
  const { audio, refusals } = await attemptAutoplay();
  const heard: string[] = [];

  player.on('playing', () =>
    heard.push('playing'));

  audio.dispatchEvent(new Event('waiting'));
  audio.dispatchEvent(new Event('canplay'));
  await vi.advanceTimersByTimeAsync(250);
  Object.defineProperty(audio, 'paused', { value: false, configurable: true });
  audio.dispatchEvent(new Event('playing'));
  release();
  await vi.advanceTimersByTimeAsync(10000);
  expect(heard).toEqual(['playing']);
  expect(refusals).toEqual([]);
  expect(player.playState()).toBe('playing');
});

// queue/preload-events
it('reports the upcoming song as prepared only after its request finishes', async () => {
  const completed: string[] = [];
  const requests: string[] = [];
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });

  await setup({ baseUrl, preloadLeadSeconds: 6 });
  player.queue([first, second]);
  await player.load(first);

  player.on('preloadComplete', ({ item }) =>
    completed.push(String(item.id)));

  vi.stubGlobal('fetch', async (request: Request) => {
    requests.push(request.url);
    await pending;

    return new Response('');
  });

  tick(94);
  await vi.advanceTimersByTimeAsync(0);
  expect(requests).toEqual([`${baseUrl}/two.mp3`]);
  expect(completed).toEqual([]);
  release();
  await vi.advanceTimersByTimeAsync(0);
  expect(completed).toEqual(['two']);
  expect(player.item()?.id).toBe('one');
});

// system-setup/preload-resolved-url
it('preloads at the configured lead with a resolved URL and one screen lock', async () => {
  const { locks, requests } = recordPreload();

  await setup({
    baseUrl,
    preloadLeadSeconds: 6,
    wakeLock: 'auto',
  });

  player.queue([first, second]);
  await player.load(first);
  player.emit('phase', { from: 'paused', to: 'starting' });
  player.emit('phase', { from: 'starting', to: 'playing' });
  tick(93);
  await vi.advanceTimersByTimeAsync(0);
  expect(requests).toEqual([]);
  tick(94);
  await vi.advanceTimersByTimeAsync(0);
  expect(requests).toEqual([`HEAD ${baseUrl}/two.mp3`]);
  expect(locks).toEqual(['screen']);
});
