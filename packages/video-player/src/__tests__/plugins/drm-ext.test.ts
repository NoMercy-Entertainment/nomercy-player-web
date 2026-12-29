// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Extended DrmPlugin tests.
 *
 * The existing drm.test.ts covers:
 *   - plugin:drm:unsupported fires in jsdom (no EME)
 *   - fetchLicense() throws DrmError when licenseUrl missing
 *
 * New coverage (33% → target ~85%+):
 *   - DrmPlugin.id, version, description are correct static values
 *   - use() sets supported=false and does not throw when navigator is missing EME
 *   - mediaKeys() returns null when not supported
 *   - dispose() resets state
 *   - item event with drm data triggers tryHandshake (mocked requestMediaKeySystemAccess)
 *   - item event without drm data is a no-op
 *   - fetchLicense applies transformLicenseRequest + transformLicenseResponse
 *   - tryHandshake emits key:error when requestMediaKeySystemAccess rejects
 *   - fetchLicense with customSignRequest signs the request before calling fetch
 *   - FairPlay key system uses skd initDataType in handshake config
 */

import { PlayerError } from '@nomercy-entertainment/nomercy-player-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NMVideoPlayer } from '../../index';
import { DrmPlugin, drmPlugin } from '../../plugins/drm';

// The plugin tests drive arbitrary `plugin:*` event names that fall outside the
// player's typed event overloads, so they reach the event bus through this
// minimal callable surface instead of an `unknown`-valued index signature.
interface EventBusLike {
  on: (event: string, fn: (data: unknown) => void) => void;
  emit: (event: string, data?: unknown) => void;
}

describe('DrmPlugin — static properties', () => {
  it('has correct id', () => {
    expect(DrmPlugin.id).toBe('drm');
  });

  it('has correct version', () => {
    expect(DrmPlugin.version).toBe('2.0.0');
  });

  it('description mentions DRM/EME keywords', () => {
    expect(DrmPlugin.description.toLowerCase()).toMatch(/drm|eme|widevine/i);
  });
});

describe('DrmPlugin — lifecycle in jsdom (no EME)', () => {
  beforeEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    const div = document.createElement('div');

    div.id = 'test';
    document.body.appendChild(div);
  });

  afterEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  const setup = (): NMVideoPlayer<any> => new NMVideoPlayer('test').setup({});

  it('mediaKeys() returns null when EME is not supported', async () => {
    const player = setup();

    player.addPlugin(drmPlugin, { keySystem: 'com.widevine.alpha', licenseUrl: 'https://x/license' });
    await player.ready();

    const inst = player.getPlugin(DrmPlugin)!;

    expect(inst.mediaKeys()).toBeNull();
  });

  it('dispose() does not throw', async () => {
    const player = setup();

    player.addPlugin(drmPlugin, { keySystem: 'com.widevine.alpha', licenseUrl: 'https://x/license' });
    await player.ready();

    const dispose = vi.spyOn(player.getPlugin(DrmPlugin)!, 'dispose');

    player.removePlugin(DrmPlugin);

    expect(dispose).toHaveReturned();
    expect(player.getPlugin(DrmPlugin)).toBeUndefined();
  });

  it('item event without drm field does not emit key:error', async () => {
    const player = setup();

    player.addPlugin(drmPlugin, { keySystem: 'com.widevine.alpha', licenseUrl: 'https://x/license' });
    await player.ready();

    const errors: unknown[] = [];

    (player as unknown as EventBusLike).on('plugin:drm:key:error', (payload: unknown) =>
      errors.push(payload));

    (player as unknown as EventBusLike).emit('item', { item: { id: 'ep1', url: '/ep1.m3u8' } });
    await Promise.resolve();

    expect(errors).toHaveLength(0);
  });
});

describe('DrmPlugin — tryHandshake with mocked EME', () => {
  beforeEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    const div = document.createElement('div');

    div.id = 'test';
    document.body.appendChild(div);
  });

  afterEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    // Clean up the mocked navigator method if set
    const nav = navigator as Navigator & { requestMediaKeySystemAccess?: unknown };

    if ('_nmtest_rmskaOrig' in nav) {
      nav.requestMediaKeySystemAccess = (nav as any)._nmtest_rmskaOrig;
      delete (nav as any)._nmtest_rmskaOrig;
    }
  });

  it('item with drm triggers handshake attempt when EME is mocked', async () => {
    const handshakeCalls: unknown[] = [];
    const nav = navigator as Navigator & { requestMediaKeySystemAccess?: unknown };

    (nav as any)._nmtest_rmskaOrig = nav.requestMediaKeySystemAccess;

    nav.requestMediaKeySystemAccess = vi.fn(async (keySystem: string) => {
      handshakeCalls.push(keySystem);

      return { getConfiguration: () => ({}) };
    }) as unknown as typeof navigator.requestMediaKeySystemAccess;

    const player = new NMVideoPlayer('test').setup({});

    player.addPlugin(drmPlugin, { keySystem: 'com.widevine.alpha', licenseUrl: 'https://x/license' });
    await player.ready();

    (player as unknown as EventBusLike).emit('item', {
      item: {
        id: 'ep1',
        url: '/ep1.m3u8',
        drm: { keySystem: 'com.widevine.alpha' },
      },
    });

    // Let the async handshake run
    await new Promise<void>((resolve) => setImmediate(resolve));

    expect(handshakeCalls).toContain('com.widevine.alpha');
  });

  it('emits plugin:drm:key:error when requestMediaKeySystemAccess rejects', async () => {
    const nav = navigator as Navigator & { requestMediaKeySystemAccess?: unknown };

    (nav as any)._nmtest_rmskaOrig = nav.requestMediaKeySystemAccess;

    nav.requestMediaKeySystemAccess = vi.fn(async () => {
      throw new Error('NotSupportedError');
    }) as unknown as typeof navigator.requestMediaKeySystemAccess;

    const errors: unknown[] = [];
    const player = new NMVideoPlayer('test').setup({});

    player.addPlugin(drmPlugin, { keySystem: 'com.widevine.alpha', licenseUrl: 'https://x/license' });
    await player.ready();

    (player as unknown as EventBusLike).on('plugin:drm:key:error', (payload: unknown) =>
      errors.push(payload));

    (player as unknown as EventBusLike).emit('item', {
      item: {
        id: 'ep1',
        url: '/ep1.m3u8',
        drm: { keySystem: 'com.widevine.alpha' },
      },
    });

    await new Promise<void>((resolve) => setImmediate(resolve));

    expect(errors.length).toBeGreaterThan(0);
    const err = errors[0] as { error: Error; sessionId: string };

    expect(err.error.message).toMatch(/NotSupportedError/);
    expect(err.sessionId).toBe('init');
  });
});

describe('DrmPlugin — fetchLicense transformers', () => {
  beforeEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    const div = document.createElement('div');

    div.id = 'test';
    document.body.appendChild(div);
  });

  afterEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('posts the transformed challenge and returns the license bytes', async () => {
    const transformedChallenge = new ArrayBuffer(4);
    const license = new Uint8Array([9, 9]).buffer;
    const fetch = vi.fn(async () => license);
    const licenseUrl = 'https://example.test/license';

    const player = new NMVideoPlayer('test').setup({});

    player.addPlugin(drmPlugin, {
      keySystem: 'com.widevine.alpha',
      licenseUrl,
      transformLicenseRequest: async () => transformedChallenge,
    });

    await player.ready();

    const inst = player.getPlugin(DrmPlugin)!;

    Object.assign(inst, { fetch });
    const result = await inst.fetchLicense(new ArrayBuffer(16));

    expect(fetch).toHaveBeenCalledWith(licenseUrl, {
      method: 'POST',
      body: transformedChallenge,
      responseType: 'arrayBuffer',
    });

    expect(result).toBe(license);
  });

  it('fetchLicense applies transformLicenseResponse after receiving', async () => {
    const finalResponse = new ArrayBuffer(8);
    let transformCalled = false;

    const player = new NMVideoPlayer('test').setup({});

    player.addPlugin(drmPlugin, {
      keySystem: 'com.widevine.alpha',
      licenseUrl: 'https://example.test/license',
      transformLicenseResponse: async (_r: ArrayBuffer) => {
        transformCalled = true;

        return finalResponse;
      },
    });

    await player.ready();

    const inst = player.getPlugin(DrmPlugin)!;

    Object.assign(inst, {
      fetch: async () => new ArrayBuffer(8),
    });

    const result = await inst.fetchLicense(new ArrayBuffer(4));

    expect(transformCalled).toBe(true);
    expect(result).toBe(finalResponse);
  });
});

describe('DrmPlugin — FairPlay handshake config', () => {
  beforeEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    const div = document.createElement('div');

    div.id = 'test';
    document.body.appendChild(div);
  });

  afterEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    const nav = navigator as Navigator & { requestMediaKeySystemAccess?: unknown };

    if ('_nmtest_rmskaOrig' in nav) {
      nav.requestMediaKeySystemAccess = (nav as any)._nmtest_rmskaOrig;
      delete (nav as any)._nmtest_rmskaOrig;
    }
  });

  it('FairPlay handshake uses skd initDataType', async () => {
    const configsCapture: MediaKeySystemConfiguration[][] = [];
    const nav = navigator as Navigator & { requestMediaKeySystemAccess?: unknown };

    (nav as any)._nmtest_rmskaOrig = nav.requestMediaKeySystemAccess;

    nav.requestMediaKeySystemAccess = vi.fn(async (_ks: string, configs: MediaKeySystemConfiguration[]) => {
      configsCapture.push(configs);

      return { getConfiguration: () => ({}) };
    }) as unknown as typeof navigator.requestMediaKeySystemAccess;

    const player = new NMVideoPlayer('test').setup({});

    player.addPlugin(drmPlugin, { keySystem: 'com.apple.fps.1_0', licenseUrl: 'https://fps.example.test/cert' });
    await player.ready();

    (player as unknown as EventBusLike).emit('item', {
      item: {
        id: 'ep1',
        url: '/ep1.m3u8',
        drm: { keySystem: 'com.apple.fps.1_0' },
      },
    });

    await new Promise<void>((resolve) => setImmediate(resolve));

    // The FairPlay branch uses 'skd' initDataType
    const config = configsCapture[0]?.[0];

    expect(config?.initDataTypes).toContain('skd');
  });
});

describe('DrmPlugin — MediaKeys binding and license exchange', () => {
  beforeEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    const div = document.createElement('div');

    div.id = 'test';
    document.body.appendChild(div);
  });

  afterEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    const nav = navigator as Navigator & { requestMediaKeySystemAccess?: unknown };

    if ('_nmtest_rmskaOrig' in nav) {
      nav.requestMediaKeySystemAccess = (nav as any)._nmtest_rmskaOrig;
      delete (nav as any)._nmtest_rmskaOrig;
    }
  });

  interface FakeSession extends EventTarget {
    generateRequest: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    keyStatuses: Map<number, MediaKeyStatus>;
  }

  async function setupEme(opts: { updateFails?: boolean } = {}): Promise<{
    player: NMVideoPlayer<any>;
    video: HTMLVideoElement;
    session: FakeSession;
    keys: { createSession: ReturnType<typeof vi.fn> };
    createMediaKeys: ReturnType<typeof vi.fn>;
    setMediaKeys: ReturnType<typeof vi.fn>;
    fetchLicense: ReturnType<typeof vi.spyOn>;
  }> {
    const session = Object.assign(new EventTarget(), {
      keyStatuses: new Map<number, MediaKeyStatus>(),
      generateRequest: vi.fn(async () => {}),
      update: vi.fn(async () => {
        if (opts.updateFails)
          throw new Error('update rejected');
      }),
    }) as FakeSession;
    const keys = { createSession: vi.fn(() => session) };
    const createMediaKeys = vi.fn(async () => keys);
    const nav = navigator as Navigator & { requestMediaKeySystemAccess?: unknown };

    (nav as any)._nmtest_rmskaOrig = nav.requestMediaKeySystemAccess;
    nav.requestMediaKeySystemAccess = vi.fn(async () => ({ createMediaKeys })) as unknown as typeof navigator.requestMediaKeySystemAccess;

    const player = new NMVideoPlayer('test').setup({});

    player.addPlugin(drmPlugin, { keySystem: 'com.widevine.alpha', licenseUrl: 'https://x/license' });
    await player.ready();
    player.backend();
    const video = player.videoElement!;
    const setMediaKeys = vi.fn(async () => {});

    (video as any).setMediaKeys = setMediaKeys;
    const fetchLicense = vi.spyOn(player.getPlugin(DrmPlugin)!, 'fetchLicense').mockResolvedValue(new Uint8Array([9, 9]).buffer);

    return {
      player,
      video,
      session,
      keys,
      createMediaKeys,
      setMediaKeys,
      fetchLicense,
    };
  }

  const PLAIN_ITEM = {
    id: 'ep2',
    url: '/ep2.m3u8',
  } as const;

  const PROTECTED_ITEM = {
    id: 'ep1',
    url: '/ep1.m3u8',
    drm: { keySystem: 'com.widevine.alpha' },
  } as const;

  const tellItem = (
    player: NMVideoPlayer<any>,
    item: typeof PLAIN_ITEM | typeof PROTECTED_ITEM,
  ): void =>
    (player as unknown as EventBusLike).emit('item', { item });

  const loadDrmItem = async (player: NMVideoPlayer<any>): Promise<void> => {
    tellItem(player, PROTECTED_ITEM);

    await new Promise<void>((resolve) => setImmediate(resolve));
  };

  it('creates MediaKeys and binds them to the video element', async () => {
    const { player, createMediaKeys, setMediaKeys } = await setupEme();

    await loadDrmItem(player);
    expect(createMediaKeys).toHaveBeenCalledTimes(1);
    expect(setMediaKeys).toHaveBeenCalledTimes(1);
  });

  it('answers an encrypted event with a license request and updates the session', async () => {
    const { player, video, session, keys, fetchLicense } = await setupEme();

    await loadDrmItem(player);

    const initData = new Uint8Array([1, 2, 3]).buffer;

    video.dispatchEvent(Object.assign(new Event('encrypted'), { initDataType: 'cenc', initData }));
    await new Promise<void>((resolve) => setImmediate(resolve));
    expect(keys.createSession).toHaveBeenCalledTimes(1);
    expect(session.generateRequest).toHaveBeenCalledWith('cenc', initData);

    const challenge = new Uint8Array([7]).buffer;

    session.dispatchEvent(Object.assign(new Event('message'), { message: challenge, messageType: 'license-request' }));
    await new Promise<void>((resolve) => setImmediate(resolve));
    expect(fetchLicense).toHaveBeenCalledWith(challenge);
    expect(session.update).toHaveBeenCalledWith(new Uint8Array([9, 9]).buffer);
  });

  it('reports an empty license without updating the key session', async () => {
    const { player, video, session, fetchLicense } = await setupEme();
    const onError = vi.fn();

    (player as EventBusLike).on('plugin:drm:key:error', onError);
    fetchLicense.mockResolvedValue(new ArrayBuffer(0));
    await loadDrmItem(player);

    const initData = new Uint8Array([1, 2, 3]).buffer;
    const challenge = new Uint8Array([7]).buffer;

    video.dispatchEvent(Object.assign(new Event('encrypted'), { initDataType: 'cenc', initData }));
    session.dispatchEvent(Object.assign(new Event('message'), { message: challenge }));
    await new Promise<void>((resolve) => setImmediate(resolve));

    expect(session.update).not.toHaveBeenCalled();

    const emptyLicense = expect.objectContaining({ code: 'core:drm/license-empty' });

    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ error: emptyLicense }));
  });

  describe('when the screen refuses protected video', () => {
    interface StoppedWith {
      code: PlayerError['code'];
      reason: PlayerError['reason'];
    }

    async function openProtected(): Promise<{
      video: HTMLVideoElement;
      stops: StoppedWith[];
      tell: (...statuses: MediaKeyStatus[]) => void;
      session: FakeSession;
      player: NMVideoPlayer<any>;
      fetchLicense: ReturnType<typeof vi.spyOn>;
    }> {
      const { player, video, session, fetchLicense } = await setupEme();
      const stops: StoppedWith[] = [];

      vi.spyOn(player.backend(), 'stopSource').mockImplementation((cause) => {
        if (cause instanceof PlayerError) {
          stops.push({
            code: cause.code,
            reason: cause.reason,
          });
        }
      });

      await loadDrmItem(player);
      video.dispatchEvent(Object.assign(new Event('encrypted'), { initDataType: 'cenc', initData: new ArrayBuffer(1) }));

      return {
        player,
        video,
        session,
        stops,
        fetchLicense,
        tell: (...statuses) => {
          session.keyStatuses = new Map(statuses.map((status, index) => [index, status]));
          session.dispatchEvent(new Event('keystatuseschange'));
        },
      };
    }

    const SCREEN_REFUSES = {
      code: 'core:drm/output-not-protected',
      reason: 'screen_hdcp_missing',
    } as const satisfies StoppedWith;

    it('stops the item one time, with the screen as the reason', async () => {
      const { stops, tell } = await openProtected();

      tell('output-restricted');
      tell('output-restricted');

      expect(stops).toEqual([SCREEN_REFUSES]);
    });

    it.each(['usable', 'output-downscaled', 'status-pending'] as const)(
      'plays on while another key is %s',
      async (status) => {
        const { stops, tell } = await openProtected();

        tell('output-restricted', status);

        expect(stops).toEqual([]);
      },
    );

    it('names no screen for a key that is only expired', async () => {
      const { stops, tell } = await openProtected();

      tell('expired');

      expect(stops).toEqual([]);
    });

    it('stops when the picture waits for the key that the screen refuses', async () => {
      const { stops, tell, video } = await openProtected();

      tell('output-restricted', 'usable');
      video.dispatchEvent(new Event('waitingforkey'));

      expect(stops).toEqual([SCREEN_REFUSES]);
    });

    it('waits for a license that is still on its way', async () => {
      const { stops, tell, video, session, fetchLicense } = await openProtected();

      fetchLicense.mockReturnValue(new Promise(() => {}));
      tell('output-restricted', 'usable');
      session.dispatchEvent(Object.assign(new Event('message'), { message: new ArrayBuffer(1) }));
      video.dispatchEvent(new Event('waitingforkey'));

      expect(stops).toEqual([]);
    });

    it('plays the next item on when only the keys of the previous one are refused', async () => {
      const { stops, tell, player } = await openProtected();

      tellItem(player, PLAIN_ITEM);
      tell('output-restricted');

      expect(stops).toEqual([]);
    });

    it('stops the next item too', async () => {
      const { stops, tell, player, video } = await openProtected();

      tell('output-restricted');
      await loadDrmItem(player);
      video.dispatchEvent(Object.assign(new Event('encrypted'), { initDataType: 'cenc', initData: new ArrayBuffer(1) }));
      tell('output-restricted');

      expect(stops).toEqual([SCREEN_REFUSES, SCREEN_REFUSES]);
    });
  });

  it('opens the session of the next item on its own keys', async () => {
    const { player, video, session, createMediaKeys, keys } = await setupEme();
    const nextKeys = { createSession: vi.fn(() => session) };

    await loadDrmItem(player);
    createMediaKeys.mockResolvedValue(nextKeys);
    await loadDrmItem(player);
    video.dispatchEvent(Object.assign(new Event('encrypted'), { initDataType: 'cenc', initData: new ArrayBuffer(1) }));

    expect([keys.createSession.mock.calls.length, nextKeys.createSession.mock.calls.length])
      .toEqual([0, 1]);
  });

  it('emits plugin:drm:key:error when the license update fails', async () => {
    const { player, video, session } = await setupEme({ updateFails: true });
    const errors: Array<{ error: Error }> = [];

    (player as unknown as EventBusLike).on('plugin:drm:key:error', (payload) =>
      errors.push(payload as { error: Error }));

    await loadDrmItem(player);

    video.dispatchEvent(Object.assign(new Event('encrypted'), { initDataType: 'cenc', initData: new ArrayBuffer(1) }));
    await new Promise<void>((resolve) => setImmediate(resolve));
    session.dispatchEvent(Object.assign(new Event('message'), { message: new ArrayBuffer(1), messageType: 'license-request' }));
    await new Promise<void>((resolve) => setImmediate(resolve));

    expect(errors.map((payload) => payload.error.message)).toContain('update rejected');
  });
});
