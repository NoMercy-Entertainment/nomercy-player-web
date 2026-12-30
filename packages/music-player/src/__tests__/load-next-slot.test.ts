/**
 * `load(item, { slot: 'next' })` prepares the following track beside the playing one,
 * and the normal advance at the end takes it over without a second load.
 * Both real backends run on faked decoders.
 */

import type { MusicPlaylistItem } from '../types';
import { MockAnalyserNode, MockSourceNode } from '@nomercy-entertainment/test-support/web-audio';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NMMusicPlayer } from '../index';
import { autoAdvancePlugin } from '../plugins/auto-advance';

const HAVE_ENOUGH_DATA = 4;
const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml';
const BASE_URL = 'https://media.example.test';

const TOLD_EVENTS = [
  'ended',
  'next',
  'item',
  'duration',
  'mediaReady',
  'play',
  'pause',
  'firstFrame',
  'phase',
] as const;

class FakeGainNode {
  gain = {
    value: 1,
    setTargetAtTime: (level: number): void => {
      this.gain.value = level;
    },
  };

  connect = vi.fn();
  disconnect = vi.fn();
}

class FakeAudioContext {
  state = 'running';
  currentTime = 0;
  destination = {};
  createGain = (): FakeGainNode => new FakeGainNode();
  createAnalyser = (): MockAnalyserNode => new MockAnalyserNode();
  createMediaElementSource = (): MockSourceNode => new MockSourceNode();
}

interface Decoder {
  element: HTMLAudioElement;
  loads: string[];
  playing: boolean;
}

let decoders: Decoder[] = [];
let brokenFile: string | undefined;
let player: NMMusicPlayer;

function fakeDecoder(element: HTMLAudioElement): void {
  const decoder: Decoder = {
    element,
    loads: [],
    playing: false,
  };

  decoders.push(decoder);

  Object.defineProperties(element, {
    duration: { get: () => 100 },
    readyState: { get: () => HAVE_ENOUGH_DATA },
  });

  element.load = () => {
    decoder.loads.push(element.src);
    decoder.playing = false;

    const outcome = brokenFile !== undefined && element.src.includes(brokenFile)
      ? ['loadstart', 'error']
      : ['loadstart', 'loadedmetadata', 'canplay'];

    queueMicrotask(() => {
      for (const name of outcome) {
        element.dispatchEvent(new Event(name));
      }
    });
  };

  element.play = async () => {
    decoder.playing = true;
    element.dispatchEvent(new Event('play'));
  };

  element.pause = () => {
    if (!decoder.playing) return;

    decoder.playing = false;
    element.dispatchEvent(new Event('pause'));
  };
}

function track(id: string): MusicPlaylistItem {
  return {
    id,
    name: `track ${id}`,
    url: `/${id}.mp3`,
  };
}

function fileOf(url: string): string {
  return new URL(url).pathname;
}

function loads(): string[] {
  return decoders.flatMap((decoder) => decoder.loads).map(fileOf);
}

function sounding(): string[] {
  return decoders.filter((decoder) => decoder.playing).map((decoder) => fileOf(decoder.element.src));
}

function attachedElements(): number {
  return decoders.filter((decoder) => decoder.element.isConnected).length;
}

async function settle(): Promise<void> {
  for (let turn = 0; turn < 6; turn++) {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });
  }
}

/** The playing file reaches its end: an element reports `pause` first, then `ended`. */
async function endTrack(): Promise<void> {
  const element = player.backend().mediaElement();

  element.pause();
  element.dispatchEvent(new Event('ended'));
  await settle();
}

describe.each(['webaudio', 'audio-element'] as const)('load into the next slot on the %s backend', (backend) => {
  beforeEach(async () => {
    decoders = [];
    brokenFile = undefined;
    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 200 })));

    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const element = document.createElementNS(HTML_NAMESPACE, tag) as HTMLElement;

      if (element instanceof HTMLAudioElement) {
        fakeDecoder(element);
      }

      return element;
    });

    const mount = document.createElement('div');

    mount.id = 'next-slot';
    document.body.appendChild(mount);
    player = new NMMusicPlayer('next-slot');

    player.setup({
      backend,
      baseUrl: BASE_URL,
      crossfadeEnabled: false,
      auth: { bearerToken: () => 'made-up-token' },
    });

    player.addPlugin(autoAdvancePlugin);
    await player.ready();
    player.queue(['a', 'b', 'c'].map(track));
    player.item('a');
    await settle();
  });

  afterEach(async () => {
    await player.dispose();
    NMMusicPlayer._resetRegistry();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('takes over the prepared track once when the playing track is removed', async () => {
    await player.load(track('b'), { slot: 'next' });
    player.queueRemove('a');
    await settle();

    expect(sounding()).toEqual(['/b.mp3']);
    expect(loads()).toEqual(['/a.mp3', '/b.mp3']);
    expect(player.playState()).toBe('playing');
  });

  it('opens only the surviving track after two immediate removals', async () => {
    player.queueRemove('a');
    player.queueRemove('b');

    await vi.waitFor(() => expect(sounding()).toEqual(['/c.mp3']));
    expect(loads()).toEqual(['/a.mp3', '/c.mp3']);
  });

  it('skips a removed partner at the end of the playing track', async () => {
    await player.load(track('b'), { slot: 'next' });
    player.queueRemoveAt(1);
    expect(sounding()).toEqual(['/a.mp3']);
    await endTrack();

    expect(sounding()).toEqual(['/c.mp3']);
  });

  // start/preload-idle
  it('the prepared song waits silently at zero until it starts', async () => {
    await player.load(track('b'), { slot: 'next' });

    const prepared = decoders.find(({ element }) => element.src.includes('/b.mp3'));

    expect(loads()).toEqual(['/a.mp3', '/b.mp3']);
    expect(sounding()).toEqual(['/a.mp3']);
    expect(player.item()?.id).toBe('a');
    expect(player.playState()).toBe('playing');
    expect(prepared?.element.currentTime).toBe(0);
    await player.time(42);
    expect(prepared?.playing).toBe(false);
    expect(prepared?.element.currentTime).toBe(0);
    await endTrack();
    expect(prepared?.playing).toBe(true);
    expect(player.backend().mediaElement()).toBe(prepared?.element);
  });

  // queue/reorder
  it('a move after preparation changes which song plays next', async () => {
    await player.load(track('b'), { slot: 'next' });
    player.queueMove(2, 1);
    await endTrack();

    expect(player.item()?.id).toBe('c');
    expect(sounding()).toEqual(['/c.mp3']);
  });

  // queue/stale-events
  it('the retired decoder cannot change the title or report playback', async () => {
    const retired = player.backend().mediaElement();

    await player.load(track('b'), { slot: 'next' });
    await endTrack();
    expect(player.backend().mediaElement()).not.toBe(retired);
    const events: string[] = [];

    for (const name of ['playing', 'pause', 'ended', 'item', 'time'] as const) {
      player.on(name, () =>
        events.push(name));
    }

    for (const name of ['loadedmetadata', 'timeupdate', 'playing', 'pause', 'ended']) {
      retired.dispatchEvent(new Event(name));
    }

    await settle();
    expect(events).toEqual([]);
    expect(player.item()?.name).toBe('track b');
    expect(sounding()).toEqual(['/b.mp3']);
  });

  // queue/next-error
  it('a failed automatic advance reports the failed song once', async () => {
    const failed: string[] = [];

    player.on('itemFailed', ({ item }) =>
      failed.push(String(item.id)));

    brokenFile = '/b.mp3';
    await endTrack();

    expect(failed).toEqual(['b']);
    expect(sounding()).toEqual([]);
  });

  // queue/preload-fallback
  it('selecting a song after a failed preload fetches it again and plays it', async () => {
    brokenFile = '/b.mp3';
    await expect(player.load(track('b'), { slot: 'next' })).rejects.toBeDefined();
    const before = loads().filter((file) => file === '/b.mp3').length;

    brokenFile = undefined;
    player.item('b');
    await settle();
    expect(loads().filter((file) => file === '/b.mp3')).toHaveLength(before + 1);
    expect(sounding()).toEqual(['/b.mp3']);
  });

  // start/music-pause
  it('pause and resume keep the same passage of the song', async () => {
    await player.time(37.25);
    await player.pause();
    expect(sounding()).toEqual([]);
    expect(player.time()).toBe(37.25);
    expect(player.backend().mediaElement().currentTime).toBe(37.25);
    await player.play();
    expect(sounding()).toEqual(['/a.mp3']);
    expect(player.time()).toBe(37.25);
    expect(player.backend().mediaElement().currentTime).toBe(37.25);
  });

  // start/stop-replay
  it('play after stop starts the same song at zero', async () => {
    await player.time(37.25);
    expect(player.time()).toBe(37.25);
    await player.stop();
    expect(sounding()).toEqual([]);
    await player.play();
    expect(sounding()).toEqual(['/a.mp3']);
    expect(player.backend().mediaElement().currentTime).toBe(0);
    expect(player.time()).toBe(0);
  });

  // queue/replace-position
  it('replacing the list keeps the playing song at its exact time', async () => {
    await player.time(37.25);
    player.queue(['c', 'a', 'd'].map(track));
    await settle();

    expect(player.index()).toBe(1);
    expect(player.item()?.id).toBe('a');
    expect(sounding()).toEqual(['/a.mp3']);
    expect(player.time()).toBe(37.25);
  });

  it('starts the prepared track at the end without a second load, at the level of the old one', async () => {
    await player.volume(50);
    const level = player.backend().volume();

    await player.load(track('b'), { slot: 'next' });
    await endTrack();

    expect(loads()).toEqual(['/a.mp3', '/b.mp3']);
    expect(sounding()).toEqual(['/b.mp3']);
    expect(player.item()?.id).toBe('b');
    expect(player.backend().volume()).toBe(level);
  });

  it('tells the listeners the same as an advance that loads', async () => {
    const told: string[] = [];

    for (const name of TOLD_EVENTS) {
      player.on(name, () => {
        told.push(name);
      });
    }

    await endTrack();
    const plain = told.splice(0);

    await player.load(track('c'), { slot: 'next' });
    expect(told).toEqual([]);
    await endTrack();
    expect(told).toEqual(plain);
  });

  it('a paused player takes the prepared track over in silence', async () => {
    await player.load(track('b'), { slot: 'next' });
    await player.pause();
    player.item('b', { autoplay: false });
    await settle();

    expect(loads()).toEqual(['/a.mp3', '/b.mp3']);
    expect(sounding()).toEqual([]);
  });

  it('another track than the prepared one loads as always and releases the slot', async () => {
    await player.load(track('b'), { slot: 'next' });
    player.item('c');
    await settle();

    expect(loads()).toEqual(['/a.mp3', '/c.mp3', '/b.mp3']);
    expect(sounding()).toEqual(['/c.mp3']);
    expect(attachedElements()).toBe(1);
  });

  it('a failed preparation leaves the playing track alone and the end loads the next one', async () => {
    brokenFile = '/b.mp3';

    await expect(player.load(track('b'), { slot: 'next' })).rejects.toBeDefined();
    expect(sounding()).toEqual(['/a.mp3']);

    brokenFile = undefined;
    await endTrack();
    expect(sounding()).toEqual(['/b.mp3']);
  });

  it('tells that the next track could not be fetched ahead', async () => {
    const failed: unknown[] = [];
    const warned: string[] = [];

    player.on('preloadError', (data) =>
      failed.push(data.item));

    player.on('warning', (data) =>
      warned.push(data.error.code));

    brokenFile = '/b.mp3';
    await expect(player.load(track('b'), { slot: 'next' })).rejects.toBeDefined();

    expect(failed).toMatchObject([{ id: 'b' }]);
    expect(warned).toContain('core:media/preload-failed');
  });

  it('a stop releases the prepared track', async () => {
    await player.load(track('b'), { slot: 'next' });
    expect(attachedElements()).toBe(2);
    await player.stop();
    expect(attachedElements()).toBe(1);
  });
});
