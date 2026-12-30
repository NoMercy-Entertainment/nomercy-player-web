import type { CastLike } from './receiver';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { dominantColor, groundColor } from './color';
import { activeEntry, parseFeedMessage } from './feed';
import { SCREEN_NAMESPACE } from './protocol';
import { startReceiver } from './receiver';

type Handler = (data: any) => any;

interface MockCast {
  audio: {
    played: number[];
    tracks: Array<{
      language: string;
      trackId: number;
      name: string;
    }>;
    active: number;
  };
  command: (name: string, request: object) => void;
  signal: (name: string) => void;
  cast: CastLike;
  load: (media: Record<string, unknown>) => void;
  request: (request: Record<string, unknown>) => Promise<unknown>;
  queueUpdate: (items: unknown[]) => void;
  time: (seconds: number) => void;
  message: (namespace: string, data: unknown) => void;
  started: () => any;
  setDuration: (seconds: number) => void;
  error: (event: Record<string, unknown>) => void;
  /** The media commands the receiver told its senders it takes. */
  commands: () => number;
  sent: Array<{
    namespace: string;
    senderId: unknown;
    message: any;
  }>;
}

function mockCast(capabilities: Record<string, boolean> = { DISPLAY_SUPPORTED: true }): MockCast {
  const interceptors = new Map<string, Handler>();
  const listeners = new Map<string, Handler>();
  const custom = new Map<string, Handler>();
  let startOptions: any;
  let duration = 0;
  let commands = 0;
  const sent: MockCast['sent'] = [];
  const audio: MockCast['audio'] = {
    played: [],
    tracks: [],
    active: 0,
  };
  const playerManager = {
    play: () => { audio.played.push(audio.active); },
    getAudioTracksManager: () => ({
      getTracks: () => audio.tracks,
      setActiveById: (id: number) => { audio.active = id; },
    }),
    addSupportedMediaCommands: (mask: number) => {
      commands |= mask;
    },
    setMessageInterceptor: (type: string, handler: Handler) => void interceptors.set(type, handler),
    addEventListener: (type: string, handler: Handler) => void listeners.set(type, handler),
    getDurationSec: () => duration,
  };
  const context = {
    getPlayerManager: () => playerManager,
    addCustomMessageListener: (ns: string, handler: Handler) => void custom.set(ns, handler),
    getDeviceCapabilities: () => capabilities,
    sendCustomMessage: (namespace: string, senderId: unknown, message: unknown) => void sent.push({
      namespace,
      senderId,
      message,
    }),
    start: (options: unknown) => {
      startOptions = options;
    },
  };
  const cast = {
    framework: {
      CastReceiverContext: { getInstance: () => context },
      CastReceiverOptions: class {},
      messages: {
        MessageType: {
          SEEK: 'SEEK',
          STOP: 'STOP',
          LOAD: 'LOAD',
          QUEUE_UPDATE: 'QUEUE_UPDATE',
        },
        Command: {
          EDIT_TRACKS: 4096,
          PLAYBACK_RATE: 8192,
        },
      },
      events: {
        EventType: {
          PLAYER_LOAD_COMPLETE: 'PLAYER_LOAD_COMPLETE',
          TIME_UPDATE: 'TIME_UPDATE',
          ERROR: 'ERROR',
        },
      },
      system: {
        MessageType: { JSON: 'JSON' },
        DeviceCapabilities: { DISPLAY_SUPPORTED: 'DISPLAY_SUPPORTED' },
      },
    },
  } as unknown as CastLike;

  return {
    cast,
    audio,
    command: (name, request) => void interceptors.get(name)?.(request),
    signal: (name) => void listeners.get(name)?.({}),
    load: (media) => void interceptors.get('LOAD')?.({ media }),
    request: async (request) => interceptors.get('LOAD')?.(request),
    queueUpdate: (items) => void interceptors.get('QUEUE_UPDATE')?.({ items }),
    time: (seconds) => void listeners.get('TIME_UPDATE')?.({ currentMediaTime: seconds }),
    message: (namespace, data) => void custom.get(namespace)?.({ data }),
    started: () => startOptions,
    setDuration: (seconds) => {
      duration = seconds;
    },
    error: (event) => void listeners.get('ERROR')?.(event),
    commands: () => commands,
    sent,
  };
}

const track = {
  contentId: 'https://media.example.com/a/one.mp3',
  contentType: 'audio/mpeg',
  duration: 200,
  metadata: {
    metadataType: 3,
    title: 'First Song',
    artist: 'Example Artist',
    albumName: 'Example Album',
    images: [{ url: 'https://media.example.com/cover-one.jpg' }],
  },
};

function text(root: HTMLElement, part: string): string {
  return root.querySelector(`[data-part="${part}"]`)?.textContent ?? '';
}

describe('cast receiver', () => {
  let root: HTMLElement;

  beforeEach(() => {
    root = document.createElement('div');
    root.innerHTML = '<cast-media-player></cast-media-player>';
  });

  const episodes = [1, 2, 3].map((itemId) => ({
    itemId,
    media: {
      contentId: `https://example.com/${itemId}.mp4`,
      contentType: 'video/mp4',
      metadata: { title: `Episode ${itemId}` },
    },
  }));

  it('N052 N075 keeps swaps covered until frames advance and retries a stuck decoder once', async () => {
    vi.useFakeTimers();
    const mock = mockCast();
    const video = document.createElement('video');
    let frames = 0;
    let retries = 0;

    Object.defineProperties(video, {
      paused: { value: false },
      getVideoPlaybackQuality: {
        value: () => ({
          totalVideoFrames: frames,
          droppedVideoFrames: 0,
        }),
      },
      load: { value: () => { retries++; } },
      play: { value: () => Promise.resolve() },
    });

    root.append(video);
    startReceiver(mock.cast, root);

    try {
      for (const episode of episodes) {
        await mock.request(episode);
        frames++;
        await vi.advanceTimersByTimeAsync(100);
        expect(video.style.opacity).toBe('0');
      }

      await vi.advanceTimersByTimeAsync(3000);
      expect(retries).toBe(1);
      frames++;
      await vi.advanceTimersByTimeAsync(200);
      frames++;
      await vi.advanceTimersByTimeAsync(200);
      expect(video.style.opacity).toBe('');
      mock.command('STOP', {});
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('N126 reports a failed render and ignores late messages after disposal', async () => {
    const mock = mockCast();
    const receiver = startReceiver(mock.cast, root, {
      pickColor: () => Promise.reject(new Error('render')),
    });

    mock.load(track);
    await Promise.resolve();
    await Promise.resolve();

    expect(mock.sent.map((entry) => entry.message)).toEqual([{
      type: 'error',
      reason: 'cover-failed',
    }]);

    receiver.dispose();

    mock.message(SCREEN_NAMESPACE, {
      type: 'live',
      entry: { title: 'Late' },
    });

    expect(root.querySelector('[data-part="title"]')).toBeNull();
  });

  it('N070 N074 selects the first episode by queue id and keeps both neighbors on a new pick', async () => {
    const mock = mockCast();

    startReceiver(mock.cast, root);

    await mock.request({
      queueData: {
        items: episodes,
        startIndex: 1,
      },
    });

    mock.command('QUEUE_UPDATE', { currentItemId: 1 });
    expect(text(root, 'title')).toBe('Episode 1');
    const result = await mock.request({ media: episodes[1]?.media });

    expect(result).toMatchObject({
      queueData: {
        items: episodes,
        startIndex: 1,
      },
    });
  });

  it('N071 saves the furthest position on exit and restores across receiver restarts', async () => {
    let saved = {
      index: 0,
      seconds: 0,
    };
    const progress = {
      read: () => saved,
      write: (place: typeof saved) => { saved = place; },
    };

    for (const seconds of [43, 62, 70]) {
      const mock = mockCast();

      startReceiver(mock.cast, root, { progress });
      const result = await mock.request({
        queueData: { items: episodes },
        customData: { resume: true },
      });

      expect(result).toMatchObject({
        queueData: { startIndex: saved.index },
        currentTime: saved.seconds,
      });

      mock.command('QUEUE_UPDATE', { currentItemId: 2 });
      mock.time(seconds);
      mock.time(seconds - 10);
      mock.command('STOP', {});

      expect(saved).toEqual({
        index: 1,
        seconds,
      });
    }
  });

  it('N072 N285 previews a seek before the decoder clock changes', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root);

    mock.load({
      ...episodes[0]?.media,
      duration: 200,
    });

    mock.command('SEEK', { currentTime: 50 });
    expect(root.querySelector('progress')?.value).toBe(50);
    mock.time(50);
    expect(root.querySelector('progress')).toBeNull();
  });

  it('N069 N240 uses the new stream clock immediately and replaces live titles without loading', async () => {
    const mock = mockCast();

    startReceiver(mock.cast, root);
    mock.load(track);
    mock.time(120);

    await mock.request({
      media: {
        ...track,
        contentId: 'live',
      },
      currentTime: 4,
    });

    mock.message(SCREEN_NAMESPACE, {
      type: 'feed',
      entries: [{
        at: 0,
        title: 'Opening',
      }, {
        at: 90,
        title: 'Closing',
      }],
    });

    expect(text(root, 'title')).toBe('Opening');
    mock.time(92);
    expect(text(root, 'title')).toBe('Closing');
    mock.time(4);
    expect(text(root, 'title')).toBe('Opening');

    for (const title of ['First', 'Second']) {
      mock.message(SCREEN_NAMESPACE, {
        type: 'live',
        entry: { title },
      });

      expect(text(root, 'title')).toBe(title);
    }
  });

  it.each(['', 'other'])('N161 authorizes the sender server before playback over %s', async (initial) => {
    let selected = initial;
    const mock = mockCast();

    startReceiver(mock.cast, root, {
      selectServer: (serverId: string) => {
        selected = serverId;

        return serverId === 'allowed';
      },
    });

    await mock.request({
      media: track,
      customData: { server_id: 'allowed' },
    });

    expect(selected).toBe('allowed');
    const refused = await mock.request({
      media: track,
      customData: { server_id: 'other' },
    });

    expect(refused).toBeNull();
  });

  it('plays a load that names a server when the app has no choice of servers', async () => {
    const mock = mockCast();

    startReceiver(mock.cast, root);

    const request = {
      media: track,
      customData: { server_id: 'allowed' },
    };

    expect(await mock.request(request)).toBe(request);
  });

  it('N133 N474 selects language, variant and format before autoplay on a reordered TV', async () => {
    const mock = mockCast();
    const audio = {
      language: 'nl',
      label: 'Surround',
      codec: 'aac',
    };
    const chosen = {
      type: 'AUDIO',
      language: 'nl',
      name: audio.label,
      trackContentType: 'audio/aac',
      trackId: 9,
    };
    const tracks = [
      {
        ...chosen,
        trackId: 1,
        language: 'en',
      },
      {
        ...chosen,
        trackId: 2,
        name: 'Stereo',
      },
      {
        ...chosen,
        trackId: 3,
        trackContentType: 'audio/opus',
      },
      chosen,
    ];

    startReceiver(mock.cast, root);
    const request = await mock.request({
      media: {
        ...episodes[0]?.media,
        tracks,
      },
      activeTrackIds: [1, 17],
      customData: { audio },
    });

    expect(request).toMatchObject({ activeTrackIds: [17, 9] });
  });

  it('N160 sends exit only on stop and keeps the remote through an episode gap', async () => {
    const mock = mockCast();

    startReceiver(mock.cast, root);
    await mock.request({ queueData: { items: episodes } });
    mock.command('QUEUE_UPDATE', { currentItemId: 2 });
    expect(mock.sent).toEqual([]);
    mock.command('STOP', {});
    expect(mock.sent.map((entry) => entry.message)).toEqual([{ type: 'exit' }]);
  });

  it('N133 holds autoplay until the manifest provides the selected audio', async () => {
    const mock = mockCast();
    const audio = {
      language: 'nl',
      label: 'Surround',
    };

    startReceiver(mock.cast, root);
    const request = await mock.request({
      media: episodes[0]?.media,
      autoplay: true,
      customData: { audio },
    });

    expect(request).toMatchObject({ autoplay: false });

    mock.audio.tracks.push({
      language: 'en',
      trackId: 3,
      name: 'Stereo',
    }, {
      language: 'nl',
      trackId: 5,
      name: 'Surround',
    });

    mock.signal('PLAYER_LOAD_COMPLETE');
    expect(mock.audio.active).toBe(5);
    mock.signal('PLAYER_LOAD_COMPLETE');
    expect(mock.audio.played).toEqual([5]);
  });

  it('N071 N160 flushes on page exit and ignores stale load answers', async () => {
    const mock = mockCast();
    const writes: number[] = [];
    let accept = (): void => {};
    const signIn = () => new Promise<boolean>((resolve) => { accept = () => resolve(true); });

    const receiver = startReceiver(mock.cast, root, {
      signIn,
      progress: {
        read: () => null,
        write: (place) => { writes.push(place.seconds); },
      },
    });
    const late = mock.request({
      credentials: 'example',
      media: episodes[0]?.media,
    });

    await mock.request({ queueData: { items: episodes } });
    mock.time(37);
    accept();
    await expect(late).resolves.toBeNull();
    window.dispatchEvent(new Event('pagehide'));
    expect(writes).toEqual([37]);
    receiver.dispose();
    expect(writes).toEqual([37]);
  });

  it('cast-behavior 19: tells its senders it takes a track change and a speed change', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: true });

    expect(mock.commands()).toBe(4096 | 8192);
  });

  it('N290 routes remote focus inside the credits and releases it on a new load', () => {
    const mock = mockCast();
    const actions: string[] = [];

    document.body.append(root);

    startReceiver(mock.cast, root, {
      credits: () => ({
        start: 10,
        end: 20,
        skip: (end: number) => actions.push(String(end)),
        next: () => actions.push('next'),
      }),
    });

    mock.load({ contentType: 'video/mp4' });
    mock.time(12);

    const skip = root.querySelector<HTMLButtonElement>('#skip-credits');
    const next = root.querySelector<HTMLButtonElement>('#next-episode');

    expect(skip?.hidden).toBe(false);
    expect(document.activeElement).toBe(skip);

    const right = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key: 'ArrowRight',
    });

    skip?.dispatchEvent(right);
    expect(right.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(next);
    next?.click();
    mock.time(5);
    expect(skip?.hidden).toBe(true);
    mock.time(13);
    skip?.click();
    expect(actions).toEqual(['next', '20']);
    mock.load(track);
    expect(next?.hidden).toBe(true);
    root.remove();
  });

  it('renders title, artist, cover and progress after a LOAD of an audio item', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: true });
    mock.load(track);
    mock.time(50);

    expect(text(root, 'title')).toBe('First Song');
    expect(text(root, 'artist')).toBe('Example Artist');
    expect(text(root, 'album')).toBe('Example Album');
    expect(root.querySelector<HTMLImageElement>('[data-part="cover"]')?.getAttribute('src')).toBe('https://media.example.com/cover-one.jpg');
    expect(root.querySelector<HTMLElement>('[data-part="fill"]')?.style.width).toBe('25%');
    expect(text(root, 'time')).toBe('0:50 / 3:20');
  });

  it('changes title and cover on a QUEUE_UPDATE for the current item without a reload', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: true });
    mock.load(track);

    const before = root.querySelector('[data-part="title"]');

    mock.queueUpdate([{
      itemId: 7,
      media: {
        contentId: track.contentId,
        metadata: {
          metadataType: 3,
          title: 'Renamed Song',
          images: [{ url: 'https://media.example.com/cover-two.jpg' }],
        },
      },
    }]);

    expect(text(root, 'title')).toBe('Renamed Song');
    expect(root.querySelector('[data-part="cover"]')?.getAttribute('src')).toBe('https://media.example.com/cover-two.jpg');
    expect(root.querySelector('[data-part="title"]')).toBe(before);
  });

  it('shows the backdrop and uses the theme color as the accent after a LOAD', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: true });

    mock.load({
      ...track,
      customData: {
        backdrop: 'https://media.example.com/back-one.jpg',
        themeColor: '#3366aa',
      },
    });

    const backdrop = root.querySelector<HTMLImageElement>('[data-part="backdrop"]')!;

    expect(backdrop.getAttribute('src')).toBe('https://media.example.com/back-one.jpg');
    expect(backdrop.hidden).toBe(false);
    expect(root.style.getPropertyValue('--accent')).toBe('#3366aa');
  });

  it('blurs a backdrop that is the cover itself, and only that one', () => {
    const mock = mockCast();
    const backdrop = () => root.querySelector<HTMLImageElement>('[data-part="backdrop"]')!;

    startReceiver(mock.cast, root, { screen: true });

    mock.load({
      ...track,
      customData: { backdrop: 'https://media.example.com/cover-one.jpg' },
    });

    expect(backdrop().hasAttribute('data-blur')).toBe(true);

    mock.load({
      ...track,
      customData: { backdrop: 'https://media.example.com/back-one.jpg' },
    });

    expect(backdrop().hasAttribute('data-blur')).toBe(false);
  });

  it('hides an image that fails to load and shows it again for a new url', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: true });

    mock.load({
      ...track,
      customData: { backdrop: 'https://media.example.com/gone.jpg' },
    });

    const backdrop = root.querySelector<HTMLImageElement>('[data-part="backdrop"]')!;

    backdrop.dispatchEvent(new Event('error'));
    expect(backdrop.hidden).toBe(true);

    mock.queueUpdate([{
      itemId: 7,
      media: {
        contentId: track.contentId,
        customData: { backdrop: 'https://media.example.com/back-two.jpg' },
      },
    }]);

    expect(backdrop.hidden).toBe(false);
  });

  it('changes backdrop and theme color on a QUEUE_UPDATE without a reload', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: true });

    mock.load({
      ...track,
      customData: {
        backdrop: 'https://media.example.com/back-one.jpg',
        themeColor: '#3366aa',
      },
    });

    mock.queueUpdate([{
      itemId: 7,
      media: {
        contentId: track.contentId,
        customData: {
          backdrop: 'https://media.example.com/back-two.jpg',
          themeColor: 'rgb(170, 51, 102)',
        },
      },
    }]);

    expect(root.querySelector('[data-part="backdrop"]')?.getAttribute('src')).toBe('https://media.example.com/back-two.jpg');
    expect(root.style.getPropertyValue('--accent')).toBe('rgb(170, 51, 102)');
    expect(text(root, 'title')).toBe('First Song');
  });

  it('falls back to the dark default when backdrop and theme color are missing or invalid', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: true });

    mock.load({
      ...track,
      customData: {
        backdrop: 'https://media.example.com/back-one.jpg',
        themeColor: '#3366aa',
      },
    });

    mock.load(track);

    const backdrop = root.querySelector<HTMLImageElement>('[data-part="backdrop"]')!;

    expect(backdrop.hidden).toBe(true);
    expect(backdrop.hasAttribute('src')).toBe(false);
    expect(root.style.getPropertyValue('--accent')).toBe('');

    mock.load({
      ...track,
      customData: { themeColor: 'red; background: url(x)' },
    });

    expect(root.style.getPropertyValue('--accent')).toBe('');
  });

  it('ignores a QUEUE_UPDATE for another item', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: true });
    mock.load(track);

    mock.queueUpdate([{
      itemId: 8,
      media: {
        contentId: 'https://media.example.com/other.mp3',
        metadata: { title: 'Other' },
      },
    }]);

    expect(text(root, 'title')).toBe('First Song');
  });

  it('shows the now-playing view by default on a device with a display', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root);
    mock.load(track);

    expect(root.dataset['screen']).toBe('on');
    expect(text(root, 'title')).toBe('First Song');
  });

  it('keeps the screen dark with screen: false until the screen message turns it on, and off again', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: false });
    mock.load(track);

    expect(root.dataset['screen']).toBe('off');

    mock.message(SCREEN_NAMESPACE, {
      type: 'screen',
      on: true,
    });

    expect(root.dataset['screen']).toBe('on');

    mock.message(SCREEN_NAMESPACE, {
      type: 'screen',
      on: false,
    });

    expect(root.dataset['screen']).toBe('off');
  });

  it('ignores a screen message with a wrong shape', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: false });

    mock.message(SCREEN_NAMESPACE, {
      type: 'screen',
      on: 'yes',
    });

    mock.message(SCREEN_NAMESPACE, 'screen');

    expect(root.dataset['screen']).toBe('off');
  });

  it('registers the screen namespace before the context starts', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root);

    expect(mock.started().customNamespaces).toEqual({ [SCREEN_NAMESPACE]: 'JSON' });
  });

  it('plays a video item through the full-screen player, whatever the screen flag says', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root);

    mock.load({
      contentId: 'https://media.example.com/v/one.mp4',
      contentType: 'video/mp4',
      metadata: { title: 'Film' },
    });

    expect(root.dataset['kind']).toBe('video');
    expect(root.querySelector<HTMLElement>('cast-media-player')?.hidden).toBe(false);
    expect(root.querySelector<HTMLElement>('[data-part="now-playing"]')?.hidden).toBe(true);

    mock.load(track);

    expect(root.dataset['kind']).toBe('audio');
    expect(root.querySelector<HTMLElement>('cast-media-player')?.hidden).toBe(true);
  });

  it('draws nothing on a device without a display', () => {
    const mock = mockCast({ DISPLAY_SUPPORTED: false });

    startReceiver(mock.cast, root, { screen: true });
    mock.load(track);

    expect(text(root, 'title')).toBe('');
    expect(root.dataset['screen']).toBe('off');
  });

  // seek/jitter
  it('the TV bar ignores clock jitter across a second but follows a backward jump', () => {
    const mock = mockCast();
    const fill = () => root.querySelector<HTMLElement>('[data-part="fill"]')?.style.width;

    startReceiver(mock.cast, root, { screen: true });
    mock.load(track);
    mock.time(10.12);
    expect(fill()).toBe('5.1%');
    mock.time(9.98);
    expect.soft(fill()).toBe('5.1%');
    mock.time(8);
    expect(fill()).toBe('4%');
  });

  it('redraws the progress at most once per second', () => {
    const mock = mockCast();
    const fill = () => root.querySelector<HTMLElement>('[data-part="fill"]')!;

    startReceiver(mock.cast, root, { screen: true });
    mock.load(track);
    mock.time(10);
    mock.time(10.6);

    expect(fill().style.width).toBe('5%');

    mock.time(11);

    expect(fill().style.width).toBe('5.5%');
  });
});

const entries = [
  {
    at: 0,
    title: 'Song A',
    artist: 'Artist A',
    cover: 'https://media.example.com/a.jpg',
    range: {
      start: 0,
      end: 100,
    },
    next: {
      title: 'Song B',
      cover: 'https://media.example.com/b.jpg',
    },
  },
  {
    at: 100,
    title: 'Song B',
    artist: 'Artist B',
    backdrop: 'https://media.example.com/b-back.jpg',
    themeColor: '#aa3366',
    range: {
      start: 100,
      end: 250,
    },
  },
  {
    at: 250,
    title: 'Song C',
  },
];

const long = {
  ...track,
  duration: 600,
};

function freshRoot(): HTMLElement {
  const root = document.createElement('div');

  root.innerHTML = '<cast-media-player></cast-media-player>';

  return root;
}

describe('cast receiver metadata feed', () => {
  let root: HTMLElement;

  beforeEach(() => {
    root = freshRoot();
  });

  // events-and-options/timed-metadata
  it('applies each entry on the media clock, forward and after a seek back', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: true });
    mock.load(long);

    mock.message(SCREEN_NAMESPACE, {
      type: 'feed',
      entries,
    });

    mock.time(5);
    expect(text(root, 'title')).toBe('Song A');
    mock.time(99.99);
    expect(text(root, 'title')).toBe('Song A');
    mock.time(100);
    expect(text(root, 'title')).toBe('Song B');
    mock.time(120);
    expect(text(root, 'title')).toBe('Song B');
    expect(text(root, 'artist')).toBe('Artist B');
    expect(root.querySelector('[data-part="backdrop"]')?.getAttribute('src')).toBe('https://media.example.com/b-back.jpg');
    expect(root.style.getPropertyValue('--accent')).toBe('#aa3366');
    mock.time(300);
    expect(text(root, 'title')).toBe('Song C');
    mock.time(10);
    expect(text(root, 'title')).toBe('Song A');
  });

  it('keeps a feed that arrives before the first load for that load', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: true });

    mock.message(SCREEN_NAMESPACE, {
      type: 'feed',
      entries,
    });

    mock.load(long);
    mock.time(120);
    expect(text(root, 'title')).toBe('Song B');
  });

  it('applies a live entry at once and keeps it while the media clock runs', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: true });
    mock.load(long);

    mock.message(SCREEN_NAMESPACE, {
      type: 'live',
      entry: {
        title: 'Now On Air',
        artist: 'Host',
      },
    });

    expect(text(root, 'title')).toBe('Now On Air');
    mock.time(30);
    mock.time(31);
    expect(text(root, 'title')).toBe('Now On Air');

    mock.message(SCREEN_NAMESPACE, {
      type: 'live',
      entry: { title: 'Next Show' },
    });

    expect(text(root, 'title')).toBe('Next Show');
  });

  it('shows the up next line of the entry, and hides it when the entry has none', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: true });
    mock.load(long);

    mock.message(SCREEN_NAMESPACE, {
      type: 'feed',
      entries,
    });

    mock.time(5);
    expect(text(root, 'next-title')).toBe('Song B');
    expect(root.querySelector<HTMLElement>('[data-part="next"]')?.hidden).toBe(false);
    expect(root.querySelector('[data-part="next-cover"]')?.getAttribute('src')).toBe('https://media.example.com/b.jpg');
    mock.time(120);
    expect(root.querySelector<HTMLElement>('[data-part="next"]')?.hidden).toBe(true);
  });

  it('draws the range of the entry in the progress bar and the media time without a range', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: true });
    mock.load(long);

    mock.message(SCREEN_NAMESPACE, {
      type: 'feed',
      entries,
    });

    mock.time(150);
    expect(root.querySelector<HTMLElement>('[data-part="fill"]')?.style.width).toBe('33.3%');
    expect(text(root, 'time')).toBe('0:50 / 2:30');
    mock.time(300);
    expect(root.querySelector<HTMLElement>('[data-part="fill"]')?.style.width).toBe('50%');
    expect(text(root, 'time')).toBe('5:00 / 10:00');
  });

  it('ignores malformed feed messages and sorts the entries', () => {
    expect(parseFeedMessage({
      type: 'feed',
      entries: 'x',
    })).toBeNull();

    expect(parseFeedMessage({
      type: 'live',
      entry: 3,
    })).toBeNull();

    expect(parseFeedMessage({
      type: 'feed',
      entries: [{ at: 'x' }, {
        at: 5,
        title: 'Five',
      }, {
        at: 1,
        title: 'One',
      }],
    })).toEqual({
      type: 'feed',
      entries: [{
        at: 1,
        title: 'One',
      }, {
        at: 5,
        title: 'Five',
      }],
    });

    expect(activeEntry([{
      at: 5,
      title: 'Five',
    }], 2)).toBe(-1);

    expect(activeEntry([{ at: 1 }, { at: 5 }], 5)).toBe(1);
  });

  it('forgets the feed on a load of another item', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: true });
    mock.load(long);

    mock.message(SCREEN_NAMESPACE, {
      type: 'feed',
      entries,
    });

    mock.load({
      ...track,
      contentId: 'https://media.example.com/other.mp3',
    });

    mock.time(120);
    expect(text(root, 'title')).toBe('First Song');
  });
});

describe('cast receiver colors and branding', () => {
  let root: HTMLElement;

  beforeEach(() => {
    root = freshRoot();
  });

  it('darkens a light theme color into the ground and keeps a dark one', () => {
    expect(groundColor('#ffffff')).toBe('77, 77, 77');
    expect(groundColor('#331122')).toBe('51, 17, 34');
    expect(groundColor('rgb(170, 51, 102)')).toBe('118, 35, 71');
    expect(groundColor('#abc')).toBe('57, 76, 96');
    expect(groundColor('tomato')).toBe('');
  });

  it('sets the ground from the theme color and clears it with the accent', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: true });

    mock.load({
      ...track,
      customData: { themeColor: '#331122' },
    });

    expect(root.style.getPropertyValue('--ground')).toBe('51, 17, 34');

    mock.load(track);
    expect(root.style.getPropertyValue('--ground')).toBe('');
  });

  it('picks the accent from the cover when no color was sent', async () => {
    const mock = mockCast();
    const pickColor = vi.fn(() => Promise.resolve('#336699'));

    startReceiver(mock.cast, root, {
      screen: true,
      pickColor,
    });

    mock.load(track);
    await Promise.resolve();
    await Promise.resolve();
    expect(pickColor).toHaveBeenCalledWith('https://media.example.com/cover-one.jpg');
    expect(root.style.getPropertyValue('--accent')).toBe('#336699');
  });

  it('keeps the sent theme color and keeps the default when the cover cannot be read', async () => {
    const mock = mockCast();
    const pickColor = vi.fn(() => Promise.resolve(null));

    startReceiver(mock.cast, root, {
      screen: true,
      pickColor,
    });

    mock.load({
      ...track,
      customData: { themeColor: '#112233' },
    });

    await Promise.resolve();
    expect(pickColor).not.toHaveBeenCalled();
    mock.load(track);
    await Promise.resolve();
    await Promise.resolve();
    expect(root.style.getPropertyValue('--accent')).toBe('');
  });

  it('computes a dominant color from pixels and gives null for a blocked canvas', async () => {
    const red = new Uint8ClampedArray([200, 20, 20, 255, 210, 30, 25, 255, 10, 10, 10, 255]);

    expect(dominantColor.fromPixels(red)).toBe('rgb(205, 25, 23)');
    expect(dominantColor.fromPixels(new Uint8ClampedArray([0, 0, 0, 0]))).toBeNull();

    await expect(dominantColor.fromUrl('https://media.example.com/blocked.jpg', () => {
      throw new Error('tainted');
    })).resolves.toBeNull();
  });

  it('shows the brand small and uses its accent when no theme color is set', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: true });

    mock.load({
      ...track,
      customData: {
        brand: {
          name: 'Example FM',
          logoUrl: 'https://media.example.com/logo.png',
          accent: '#cc5500',
        },
      },
    });

    expect(text(root, 'brand-name')).toBe('Example FM');
    expect(root.querySelector('[data-part="brand-logo"]')?.getAttribute('src')).toBe('https://media.example.com/logo.png');
    expect(root.style.getPropertyValue('--accent')).toBe('#cc5500');

    mock.load({
      ...track,
      customData: {
        themeColor: '#112233',
        brand: {
          name: 'Example FM',
          accent: '#cc5500',
        },
      },
    });

    expect(root.style.getPropertyValue('--accent')).toBe('#112233');
    mock.load(track);
    expect(root.querySelector<HTMLElement>('[data-part="brand"]')?.hidden).toBe(true);
  });
});

describe('cast receiver burn-in guard', () => {
  let root: HTMLElement;

  beforeEach(() => {
    vi.useFakeTimers();
    root = freshRoot();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('drifts the block and dims after idle while the view is lit', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, {
      screen: true,
      burnIn: {
        driftMs: 1000,
        dimAfterMs: 5000,
      },
    });

    mock.load(track);
    const start = root.style.getPropertyValue('--drift-x') + root.style.getPropertyValue('--drift-y');

    vi.advanceTimersByTime(1000);
    expect(root.style.getPropertyValue('--drift-x') + root.style.getPropertyValue('--drift-y')).not.toBe(start);
    expect(root.dataset['dim']).toBe('off');
    vi.advanceTimersByTime(5000);
    expect(root.dataset['dim']).toBe('on');

    mock.load({
      ...track,
      contentId: 'https://media.example.com/next.mp3',
    });

    expect(root.dataset['dim']).toBe('off');
  });

  it('does nothing in the dark screen-less state, and stops when the screen goes off', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root, {
      screen: false,
      burnIn: {
        driftMs: 1000,
        dimAfterMs: 5000,
      },
    });

    mock.load(track);
    vi.advanceTimersByTime(20000);
    expect(root.style.getPropertyValue('--drift-x')).toBe('');
    expect(root.dataset['dim']).toBe('off');

    mock.message(SCREEN_NAMESPACE, {
      type: 'screen',
      on: true,
    });

    vi.advanceTimersByTime(6000);
    expect(root.dataset['dim']).toBe('on');

    mock.message(SCREEN_NAMESPACE, {
      type: 'screen',
      on: false,
    });

    expect(root.dataset['dim']).toBe('off');
    expect(root.style.getPropertyValue('--drift-x')).toBe('');
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('cast receiver errors', () => {
  it('sends a play failure back to the senders on the namespace', () => {
    const root = freshRoot();
    const mock = mockCast();

    startReceiver(mock.cast, root, { screen: true });

    mock.error({
      detailedErrorCode: 311,
      reason: 'MEDIA_SRC_NOT_SUPPORTED',
    });

    expect(mock.sent).toEqual([{
      namespace: SCREEN_NAMESPACE,
      senderId: undefined,
      message: {
        type: 'error',
        reason: 'MEDIA_SRC_NOT_SUPPORTED',
        code: 311,
      },
    }]);
  });

  it('cast-behavior 42: writes the recorded error message of the shared file', () => {
    const file = resolve(__dirname, '../../core/scenarios/cast-messages.json');
    const recorded = JSON.parse(readFileSync(file, 'utf8')) as { messages: Array<{ data: object }> };
    const mock = mockCast();

    startReceiver(mock.cast, freshRoot(), { screen: true });

    mock.error({
      detailedErrorCode: 905,
      reason: 'cannot-play',
    });

    expect(mock.sent.map((entry) => entry.message)).toEqual([recorded.messages[3]!.data]);
  });

  it('cast-behavior 46: takes the recorded load with subtitle tracks as it is', async () => {
    const file = resolve(__dirname, '../../core/scenarios/cast-messages.json');
    const { subtitled } = JSON.parse(readFileSync(file, 'utf8')) as { subtitled: object };
    const mock = mockCast();

    startReceiver(mock.cast, freshRoot(), { signIn: () => true });

    await expect(mock.request(subtitled as never)).resolves.toBe(subtitled);
    expect(mock.sent).toEqual([]);
  });

  const song = (number: number, token = 'first'): Record<string, unknown> => ({
    ...track,
    contentId: `https://media.example.com/a/${number}.mp3?token=${token}`,
    metadata: {
      ...track.metadata,
      title: `Song ${number}`,
    },
  });

  const listOfSongs = (startIndex: number): Record<string, unknown> => ({
    queueData: {
      items: [{ media: song(1) }, { media: song(2) }, { media: song(3) }],
      startIndex,
    },
  });

  function queueReceiver(): { mock: MockCast; screen: HTMLElement } {
    const mock = mockCast();
    const screen = freshRoot();

    startReceiver(mock.cast, screen, { screen: true });

    return {
      mock,
      screen,
    };
  }

  // protection/markup
  it('renders a title without creating embedded elements or event handlers', async () => {
    const { mock, screen } = queueReceiver();
    const title = '<svg onload="this.remove()"></svg><b onclick="this.remove()">Song</b>';

    await mock.request({
      media: {
        ...track,
        metadata: {
          ...track.metadata,
          title,
        },
      },
    });

    const label = screen.querySelector('[data-part="title"]');

    expect(label?.textContent).toBe(title);
    expect(label?.childElementCount).toBe(0);
  });

  const unavailable = {
    media: {
      ...song(1),
      contentId: '',
    },
  };

  // casting/unplayable-items
  it('removes unplayable entries and keeps the selected song at its new index', async () => {
    const { mock, screen } = queueReceiver();
    const playable = [{ media: song(2) }, { media: song(3) }];
    const request = await mock.request({
      queueData: {
        items: [unavailable, ...playable, {}],
        startIndex: 2,
      },
    });

    expect(text(screen, 'title')).toBe('Song 3');

    expect(request).toMatchObject({
      queueData: {
        items: playable,
        startIndex: 1,
      },
    });
  });

  // casting/empty-transfer
  it('leaves no song selected when every new entry lacks an address', async () => {
    const { mock, screen } = queueReceiver();

    await mock.request(listOfSongs(1));
    expect(text(screen, 'title')).toBe('Song 2');

    await mock.request({
      queueData: {
        items: [unavailable, {}],
        startIndex: 0,
      },
    });

    expect(text(screen, 'title')).toBe('');
  });

  it('cast-behavior 20: shows the item a load with only a queue starts at', async () => {
    const { mock, screen } = queueReceiver();

    await mock.request(listOfSongs(1));

    expect(text(screen, 'title')).toBe('Song 2');
  });

  it('cast-behavior 20: a load of an item of the queue keeps the queue and moves in it', async () => {
    const { mock } = queueReceiver();

    await mock.request(listOfSongs(0));
    const again = await mock.request({
      media: song(3),
      activeTrackIds: [2],
    }) as { queueData?: { items: Array<{ media: unknown; activeTrackIds?: number[] }>; startIndex: number } };

    expect(again.queueData?.startIndex).toBe(2);
    expect(again.queueData?.items.map((item) => item.media)).toEqual([song(1), song(2), song(3)]);
    expect(again.queueData?.items[2]?.activeTrackIds).toEqual([2]);
  });

  it('cast-behavior 20: a renewed address of a queued item takes its place', async () => {
    const { mock } = queueReceiver();

    await mock.request(listOfSongs(0));
    const again = await mock.request({ media: song(2, 'second') }) as { queueData?: { items: Array<{ media: unknown }>; startIndex: number } };

    expect(again.queueData?.startIndex).toBe(1);
    expect(again.queueData?.items.map((item) => item.media)).toEqual([song(1), song(2, 'second'), song(3)]);
  });

  it('cast-behavior 20: a load of another item is a queue of one', async () => {
    const { mock } = queueReceiver();

    await mock.request(listOfSongs(0));
    const other = await mock.request({ media: track });
    const old = await mock.request({ media: song(2) });

    expect(other).toEqual({ media: track });
    expect(old).toEqual({ media: song(2) });
  });
});

describe('cast receiver sign-in', () => {
  const signInData = {
    credentials: 'first-sign-in',
    credentialsType: 'bearer',
  };

  function root(): HTMLElement {
    const element = document.createElement('div');

    element.innerHTML = '<cast-media-player></cast-media-player>';

    return element;
  }

  it('cast-behavior 3: loads after the app signed in with the data of the load', async () => {
    const mock = mockCast();
    const signIn = vi.fn(() => true);

    startReceiver(mock.cast, root(), { signIn });

    const request = {
      media: track,
      ...signInData,
    };

    await expect(mock.request(request)).resolves.toBe(request);
    expect(signIn).toHaveBeenCalledWith(signInData, request);
    expect(mock.sent).toEqual([]);
  });

  it('cast-behavior 3: refuses a load and says sign-in-failed when the app cannot sign in', async () => {
    const mock = mockCast();

    startReceiver(mock.cast, root(), { signIn: () => Promise.reject(new Error('server said no')) });

    await expect(mock.request({
      media: track,
      ...signInData,
    })).resolves.toBeNull();

    expect(mock.sent.map((entry) => entry.message)).toEqual([{
      type: 'error',
      reason: 'sign-in-failed',
    }]);
  });

  it('cast-behavior 3: asks the senders for credentials and signs in with the answer, with no display too', () => {
    const mock = mockCast({ DISPLAY_SUPPORTED: false });
    const signIn = vi.fn(() => true);
    const receiver = startReceiver(mock.cast, root(), { signIn });

    receiver.requestCredentials();

    expect(mock.sent.map((entry) => entry.message)).toEqual([{ type: 'credentials' }]);

    mock.message(SCREEN_NAMESPACE, {
      type: 'credentials',
      ...signInData,
    });

    expect(signIn).toHaveBeenCalledWith(signInData, undefined);
  });

  it('cast-behavior 3: tells an error the app reports', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root()).reportError('not-allowed', 403);

    expect(mock.sent.map((entry) => entry.message)).toEqual([{
      type: 'error',
      reason: 'not-allowed',
      code: 403,
    }]);
  });
});
