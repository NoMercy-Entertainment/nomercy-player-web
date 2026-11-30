// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * The plugin loads the Cast SDK itself in Chromium and reports availability
 * and the connected device name, so an app can show and label a cast button.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CAST_RECEIVER_NAMESPACE, CastSenderPlugin, DEFAULT_CAST_RECEIVER_APP_ID } from '../../plugins/cast-sender';
import { StubPlayer } from '../../testing/stub-player';

type Listener = (data: Record<string, unknown>) => void;

const globalScope = globalThis as unknown as Record<string, unknown>;

function lifecycle(): Record<string, unknown> {
  return {
    addCleanup: vi.fn(),
    listen: vi.fn(),
    timeout: vi.fn(),
    interval: vi.fn(),
    frame: vi.fn(),
    abortable: vi.fn(),
  };
}

function makeFramework(castState: string): {
  framework: Record<string, unknown>;
  contextEvent: (event: string, data: Record<string, unknown>) => void;
  setOptions: ReturnType<typeof vi.fn>;
  sendMessage: ReturnType<typeof vi.fn>;
} {
  const handlers = new Map<string, Set<Listener>>();
  const setOptions = vi.fn();
  const sendMessage = vi.fn(() => Promise.resolve(undefined));
  const context = {
    setOptions,
    requestSession: vi.fn(() => Promise.resolve(undefined)),
    getCurrentSession: () => ({
      loadMedia: vi.fn(() => Promise.resolve(undefined)),
      getCastDevice: () => ({ friendlyName: 'Test TV' }),
      sendMessage,
    }),
    getCastState: () => castState,
    addEventListener: (event: string, fn: Listener) => {
      const set = handlers.get(event) ?? new Set<Listener>();

      set.add(fn);
      handlers.set(event, set);
    },
    removeEventListener: (event: string, fn: Listener) => {
      handlers.get(event)?.delete(fn);
    },
  };

  return {
    setOptions,
    sendMessage,
    framework: {
      CastContext: { getInstance: () => context },
      CastContextEventType: { CAST_STATE_CHANGED: 'caststatechanged', SESSION_STATE_CHANGED: 'sessionstatechanged' },
      CastState: {
        NO_DEVICES_AVAILABLE: 'NO_DEVICES_AVAILABLE',
        NOT_CONNECTED: 'NOT_CONNECTED',
        CONNECTING: 'CONNECTING',
        CONNECTED: 'CONNECTED',
      },
      SessionState: {
        SESSION_STARTED: 'SESSION_STARTED',
        SESSION_RESUMED: 'SESSION_RESUMED',
        SESSION_ENDED: 'SESSION_ENDED',
      },
    },
    contextEvent(event: string, data: Record<string, unknown>) {
      for (const fn of [...handlers.get(event) ?? []]) {
        fn(data);
      }
    },
  };
}

function mount(opts: Record<string, unknown> = {}): { plugin: CastSenderPlugin; player: StubPlayer & Record<string, unknown> } {
  const player = new StubPlayer() as StubPlayer & Record<string, unknown>;

  player['item'] = () => undefined;

  const plugin = new CastSenderPlugin();

  plugin.initialize(player as never, opts, lifecycle() as never);
  plugin.use();

  return { plugin, player };
}

async function flush(): Promise<void> {
  for (let i = 0; i < 5; i++) {
    await Promise.resolve();
  }
}

describe('CastSenderPlugin loads the Cast SDK and reports availability', () => {
  beforeEach(() => {
    // Other files set `cast = undefined`; the core SDK probe reads `'cast' in globalThis`.
    delete globalScope['cast'];
    delete globalScope['chrome'];
  });

  afterEach(() => {
    delete globalScope['cast'];
    delete globalScope['chrome'];
    delete globalScope['__onGCastApiAvailable'];
    vi.restoreAllMocks();
    document.head.querySelectorAll('script[src*="cast_sender.js"]').forEach((node) => node.remove());
  });

  it('injects the SDK script in Chromium and reports a found device as available', async () => {
    globalScope['chrome'] = {};
    // Keep happy-dom from fetching the script; its load error would end the wait.
    const append = vi.spyOn(document.head, 'appendChild').mockImplementation((node) => node);
    const { player, plugin } = mount();
    const availability: unknown[] = [];

    player.on('plugin:cast-sender:cast:availability' as never, (data: unknown) => { availability.push(data); });

    expect((append.mock.calls[0]?.[0] as HTMLScriptElement | undefined)?.src).toContain('cast_sender.js');

    const fake = makeFramework('NOT_CONNECTED');

    globalScope['cast'] = { framework: fake.framework };
    globalScope['chrome'] = { cast: { media: { DEFAULT_MEDIA_RECEIVER_APP_ID: 'CC1AD845' }, AutoJoinPolicy: { ORIGIN_SCOPED: 'origin_scoped' } } };
    (globalScope['__onGCastApiAvailable'] as (loaded: boolean) => void)(true);
    await flush();

    expect(availability.at(-1)).toEqual({ available: true });
    expect(plugin.isAvailable()).toBe(true);

    fake.contextEvent('caststatechanged', { castState: 'NO_DEVICES_AVAILABLE' });
    expect(availability.at(-1)).toEqual({ available: false });
    expect(plugin.isAvailable()).toBe(false);
  });

  it('applies the receiver app id from the options', async () => {
    const fake = makeFramework('NOT_CONNECTED');

    globalScope['cast'] = { framework: fake.framework };
    globalScope['chrome'] = { cast: { media: { DEFAULT_MEDIA_RECEIVER_APP_ID: 'CC1AD845' }, AutoJoinPolicy: { ORIGIN_SCOPED: 'origin_scoped' } } };
    mount({ chromecastAppId: 'ABCD1234' });
    await flush();

    expect(fake.setOptions.mock.calls.at(-1)?.[0]).toMatchObject({ receiverApplicationId: 'ABCD1234' });
  });

  it('reports the device name when a session starts from the browser cast menu', async () => {
    const fake = makeFramework('NOT_CONNECTED');

    globalScope['cast'] = { framework: fake.framework };
    globalScope['chrome'] = { cast: { media: {}, AutoJoinPolicy: {} } };
    const { player, plugin } = mount();
    const connected: unknown[] = [];

    player.on('plugin:cast-sender:cast:connected' as never, (data: unknown) => { connected.push(data); });
    await flush();

    fake.contextEvent('sessionstatechanged', { sessionState: 'SESSION_STARTED' });
    await flush();

    expect(connected).toEqual([{ deviceName: 'Test TV' }]);
    expect(plugin.isConnected()).toBe(true);
    expect(plugin.deviceName()).toBe('Test TV');

    fake.contextEvent('sessionstatechanged', { sessionState: 'SESSION_ENDED' });
    expect(plugin.isConnected()).toBe(false);
    expect(plugin.deviceName()).toBeNull();
  });

  it('uses the library default receiver app id when no option names one', async () => {
    const fake = makeFramework('NOT_CONNECTED');

    globalScope['cast'] = { framework: fake.framework };
    globalScope['chrome'] = { cast: { media: { DEFAULT_MEDIA_RECEIVER_APP_ID: 'SDK-DEFAULT' }, AutoJoinPolicy: {} } };
    mount();
    await flush();

    expect(fake.setOptions.mock.calls.at(-1)?.[0]).toMatchObject({ receiverApplicationId: DEFAULT_CAST_RECEIVER_APP_ID });
  });

  it('asks the receiver for its screen on the library namespace, and on a custom one', async () => {
    const fake = makeFramework('NOT_CONNECTED');

    globalScope['cast'] = { framework: fake.framework };
    globalScope['chrome'] = { cast: { media: {}, AutoJoinPolicy: {} } };
    const { plugin } = mount();
    const custom = mount({ customReceiverNamespace: 'urn:x-cast:example.screen' }).plugin;

    await flush();
    plugin.screen(true);
    expect(fake.sendMessage).not.toHaveBeenCalled();

    fake.contextEvent('sessionstatechanged', { sessionState: 'SESSION_STARTED' });
    await flush();
    plugin.screen(true);
    custom.screen(false);

    expect(fake.sendMessage).toHaveBeenNthCalledWith(1, CAST_RECEIVER_NAMESPACE, { type: 'screen', on: true });
    expect(fake.sendMessage).toHaveBeenNthCalledWith(2, 'urn:x-cast:example.screen', { type: 'screen', on: false });
  });

  it('sends the screen request when a session starts with the screen option set', async () => {
    const fake = makeFramework('NOT_CONNECTED');

    globalScope['cast'] = { framework: fake.framework };
    globalScope['chrome'] = { cast: { media: {}, AutoJoinPolicy: {} } };
    mount({ screen: true });
    await flush();
    fake.contextEvent('sessionstatechanged', { sessionState: 'SESSION_STARTED' });
    await flush();

    expect(fake.sendMessage).toHaveBeenCalledWith(CAST_RECEIVER_NAMESPACE, { type: 'screen', on: true });
  });

  it('survives a receiver that rejects the screen message', async () => {
    const fake = makeFramework('NOT_CONNECTED');

    fake.sendMessage.mockRejectedValue(new Error('unknown namespace'));
    globalScope['cast'] = { framework: fake.framework };
    globalScope['chrome'] = { cast: { media: {}, AutoJoinPolicy: {} } };
    const { plugin } = mount();

    await flush();
    fake.contextEvent('sessionstatechanged', { sessionState: 'SESSION_STARTED' });
    await flush();

    expect(() => plugin.screen(true)).not.toThrow();
    await flush();
  });

  it('loads nothing outside Chromium', () => {
    mount();

    expect(document.head.querySelector('script[src*="cast_sender.js"]')).toBeNull();
  });

  it('loads nothing when autoLoad is off', () => {
    globalScope['chrome'] = {};
    mount({ autoLoad: false });

    expect(document.head.querySelector('script[src*="cast_sender.js"]')).toBeNull();
  });
});
