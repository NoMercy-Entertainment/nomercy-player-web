import type { CastLike } from './receiver';
import {
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import { SCREEN_NAMESPACE } from './protocol';
import { startReceiver } from './receiver';

type Handler = (data: any) => any;

interface MockCast {
  cast: CastLike;
  load: (media: Record<string, unknown>) => void;
  queueUpdate: (items: unknown[]) => void;
  time: (seconds: number) => void;
  message: (namespace: string, data: unknown) => void;
  started: () => any;
  setDuration: (seconds: number) => void;
}

function mockCast(capabilities: Record<string, boolean> = { DISPLAY_SUPPORTED: true }): MockCast {
  const interceptors = new Map<string, Handler>();
  const listeners = new Map<string, Handler>();
  const custom = new Map<string, Handler>();
  let startOptions: any;
  let duration = 0;
  const playerManager = {
    setMessageInterceptor: (type: string, handler: Handler) => void interceptors.set(type, handler),
    addEventListener: (type: string, handler: Handler) => void listeners.set(type, handler),
    getDurationSec: () => duration,
  };
  const context = {
    getPlayerManager: () => playerManager,
    addCustomMessageListener: (ns: string, handler: Handler) => void custom.set(ns, handler),
    getDeviceCapabilities: () => capabilities,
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
          LOAD: 'LOAD',
          QUEUE_UPDATE: 'QUEUE_UPDATE',
        },
      },
      events: { EventType: { TIME_UPDATE: 'TIME_UPDATE' } },
      system: {
        MessageType: { JSON: 'JSON' },
        DeviceCapabilities: { DISPLAY_SUPPORTED: 'DISPLAY_SUPPORTED' },
      },
    },
  } as unknown as CastLike;

  return {
    cast,
    load: (media) => void interceptors.get('LOAD')?.({ media }),
    queueUpdate: (items) => void interceptors.get('QUEUE_UPDATE')?.({ items }),
    time: (seconds) => void listeners.get('TIME_UPDATE')?.({ currentMediaTime: seconds }),
    message: (namespace, data) => void custom.get(namespace)?.({ data }),
    started: () => startOptions,
    setDuration: (seconds) => {
      duration = seconds;
    },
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

  it('keeps the screen dark until the screen message turns it on, and off again', () => {
    const mock = mockCast();

    startReceiver(mock.cast, root);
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

    startReceiver(mock.cast, root);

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
