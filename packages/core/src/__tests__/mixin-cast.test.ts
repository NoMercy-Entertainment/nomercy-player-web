// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * castMethods (cast mixin) behavioral tests.
 *
 * Covers: castState() returns UNAVAILABLE when no APIs, AVAILABLE when
 * any API present, stored _castState overrides; transferTo('cast') when
 * SDK absent + autoLoad false throws castUnavailable; transferTo('cast')
 * with autoLoad + fake SDK fires CONNECTING→CONNECTED; transferTo('cast')
 * requestSession failure rolls back to AVAILABLE; transferTo('airplay')
 * without WebKitPlaybackTargetAvailabilityEvent throws; transferTo('airplay')
 * calls webkitShowPlaybackTargetPicker; transferTo('remote-playback') without
 * API throws; transferTo('remote-playback') fires CONNECTING; transferTo
 * ('local') sets DISCONNECTED; unknown target throws; castState event emitted
 * on each transition.
 */

import type { PluginCtorWithId } from '../types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserPolicyError } from '../errors';
import {
  composeMixins,
  playerCoreMethods,
} from '../index';
import { CastState } from '../types';
import { MockPlayerBase } from './helpers/mock-player-base';

// ─────────────────────────────────────────────────────────────────────────────
// MockPlayer
// ─────────────────────────────────────────────────────────────────────────────

class MockPlayer extends MockPlayerBase {
  declare options: Record<string, unknown>;
  declare setup: (config: Record<string, unknown>) => this;
  declare ready: () => Promise<void>;
  declare dispose: () => void;
  declare phase: () => string;
  declare dispatching: () => ReadonlyArray<string>;
  declare baseUrl: { (): string | undefined; (url: string): void };
  declare audioContext: () => AudioContext | undefined;
  declare experimental: unknown;
  declare t: {
    (key: string, vars?: Record<string, string>): string;
    (PluginClass: PluginCtorWithId, key: string, vars?: Record<string, string>): string;
  };

  declare language: { (): string; (lang: string): Promise<void> };
  declare addTranslations: (bundle: unknown) => void;
  declare translation: (lang: string, key: string, value: string) => void;
  declare removeTranslations: (prefix: string, lang?: string) => void;
  declare registerCueParser: (parser: unknown, prepend?: boolean) => void;
  declare unregisterCueParser: (id: string) => void;
  declare play: (opts?: unknown) => Promise<void>;
  declare pause: (opts?: unknown) => Promise<void>;
  declare stop: (opts?: unknown) => Promise<void>;
  declare togglePlayback: (opts?: unknown) => Promise<void>;
  declare next: (opts?: unknown) => Promise<void>;
  declare previous: (opts?: unknown) => Promise<void>;
  declare rewind: (seconds?: number, opts?: unknown) => Promise<void>;
  declare forward: (seconds?: number, opts?: unknown) => Promise<void>;
  declare restart: (opts?: unknown) => Promise<void>;
  declare time: { (): number; (seconds: number, opts?: unknown): Promise<void> };
  declare duration: () => number;
  declare buffered: () => number;
  declare timeData: () => unknown;
  declare playbackRate: { (): number; (rate: number): void };
  declare playbackRates: () => number[];
  declare volume: { (): number; (level: number): void };
  declare mute: () => void;
  declare unmute: () => void;
  declare toggleMute: () => void;
  declare volumeUp: (step?: number) => void;
  declare volumeDown: (step?: number) => void;
  declare playState: () => string;
  declare volumeState: () => string;
  declare repeatState: { (): string; (state: unknown): void };
  declare shuffleState: { (): string; (state: unknown): void };
  declare queue: { (): ReadonlyArray<unknown>; (items: unknown[], opts?: unknown): void };
  declare queueAppend: (item: unknown, opts?: unknown) => void;
  declare queuePrepend: (item: unknown, opts?: unknown) => void;
  declare queueInsert: (item: unknown, index: number, opts?: unknown) => void;
  declare queueRemove: (id: unknown, opts?: unknown) => void;
  declare queueRemoveAt: (index: number, opts?: unknown) => void;
  declare queueMove: (from: number, to: number, opts?: unknown) => void;
  declare queueClear: (opts?: unknown) => void;
  declare queueShuffle: (opts?: unknown) => void;
  declare queueSort: (compare: unknown, opts?: unknown) => void;
  declare peekNext: () => unknown;
  declare peekPrevious: () => unknown;
  declare queueLength: () => number;
  declare queueIndexOf: (id: unknown) => number;
  declare item: { (): unknown; (target: unknown, opts?: unknown): void };
  declare index: () => number;
  declare backlog: { (): ReadonlyArray<unknown>; (items: unknown[]): void };
  declare backlogAppend: (item: unknown) => void;
  declare backlogRemove: (id: unknown) => void;
  declare backlogClear: () => void;
  declare addPlugin: (PluginClass: unknown, opts?: unknown) => this;
  declare getPlugin: (PluginClass: unknown) => unknown;
  declare getPluginById: (id: string) => unknown;
  declare removePlugin: (PluginClass: unknown) => void;
  declare removePluginById: (id: string) => void;
  declare plugins: () => ReadonlyArray<unknown>;
  declare enabledPlugins: () => ReadonlyArray<unknown>;

  // cast surface
  declare castState: () => CastState;
  declare transferTo: (target: string) => Promise<void>;

  // video element for AirPlay/RemotePlayback tests
  videoElement?: (HTMLVideoElement & { webkitShowPlaybackTargetPicker?: () => void; remote?: { prompt: () => Promise<void> } }) | undefined;
}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function setupPlayer(opts: Record<string, unknown> = {}): MockPlayer {
  const div = document.createElement('div');

  div.id = 'cast-mock';
  document.body.appendChild(div);

  return new MockPlayer('cast-mock').setup(opts);
}

interface CastGlobal {
  cast?: {
    framework?: {
      CastContext?: {
        getInstance: () => { requestSession: () => Promise<void>; setOptions: (options: unknown) => void };
      };
    };
    chrome?: {
      cast?: {
        AutoJoinPolicy?: Record<string, string>;
        media?: { DEFAULT_MEDIA_RECEIVER_APP_ID?: string };
      };
    };
  } | undefined;
}

// ─────────────────────────────────────────────────────────────────────────────
// castState()
// ─────────────────────────────────────────────────────────────────────────────

describe('castState()', () => {
  let _savedRemote: PropertyDescriptor | undefined;

  beforeEach(() => {
    MockPlayer._resetRegistry();
    // happy-dom ships with `remote` on HTMLMediaElement.prototype, which would
    // cause _isRemotePlaybackAvailable() to return true in every test.
    // Temporarily delete it so "UNAVAILABLE" tests see the expected state.
    _savedRemote = Object.getOwnPropertyDescriptor(window.HTMLMediaElement.prototype, 'remote');
    delete (window.HTMLMediaElement.prototype as unknown as { remote?: unknown }).remote;
  });

  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';

    // Restore remote on the prototype
    if (_savedRemote) {
      Object.defineProperty(window.HTMLMediaElement.prototype, 'remote', _savedRemote);
    }

    // Clean up globals
    delete (globalThis as CastGlobal).cast;
    delete (window as unknown as { WebKitPlaybackTargetAvailabilityEvent?: unknown }).WebKitPlaybackTargetAvailabilityEvent;
  });

  it('returns UNAVAILABLE when no cast APIs are present', () => {
    const player = setupPlayer();

    expect(player.castState()).toBe(CastState.UNAVAILABLE);
  });

  it('returns AVAILABLE when the Cast SDK (cast.framework) is present', () => {
    (globalThis as CastGlobal).cast = { framework: {} } as CastGlobal['cast'];
    const player = setupPlayer();

    expect(player.castState()).toBe(CastState.AVAILABLE);
  });

  it('returns UNAVAILABLE when window.cast is only a page element with id="cast"', () => {
    // A named element becomes a window global in a browser.
    (globalThis as unknown as { cast: unknown }).cast = document.createElement('div');
    const player = setupPlayer();

    expect(player.castState()).toBe(CastState.UNAVAILABLE);
  });

  it('returns AVAILABLE when WebKitPlaybackTargetAvailabilityEvent is present', () => {
    (window as unknown as { WebKitPlaybackTargetAvailabilityEvent: unknown }).WebKitPlaybackTargetAvailabilityEvent = {};
    const player = setupPlayer();

    expect(player.castState()).toBe(CastState.AVAILABLE);
  });

  it('returns stored _castState when it has been set', () => {
    const player = setupPlayer();

    (player as unknown as { _castState: CastState })._castState = CastState.CONNECTED;
    expect(player.castState()).toBe(CastState.CONNECTED);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// transferTo('cast')
// ─────────────────────────────────────────────────────────────────────────────

describe('transferTo("cast")', () => {
  beforeEach(() => MockPlayer._resetRegistry());

  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
    delete (globalThis as CastGlobal).cast;
  });

  it('throws BrowserPolicyError with core:policy/castUnavailable when SDK absent + autoLoad false', async () => {
    const player = setupPlayer({ cast: { autoLoad: false } });

    await expect(player.transferTo('cast')).rejects.toBeInstanceOf(BrowserPolicyError);
  });

  it('error code is core:policy/castUnavailable', async () => {
    const player = setupPlayer({ cast: { autoLoad: false } });

    await expect(player.transferTo('cast')).rejects.toMatchObject({ code: 'core:policy/castUnavailable' });
  });

  it('emits castState CONNECTING → CONNECTED on successful session', async () => {
    const requestSession = vi.fn().mockResolvedValue(undefined);
    const setOptions = vi.fn();

    (globalThis as CastGlobal).cast = {
      framework: {
        CastContext: {
          getInstance: () => ({ requestSession, setOptions }),
        },
      },
    };

    const player = setupPlayer({ cast: { autoLoad: false } });
    const stateEvents: CastState[] = [];

    player.on('castState' as never, (data: { state: CastState }) =>
      stateEvents.push(data.state));

    await player.transferTo('cast');

    expect(stateEvents).toContain(CastState.CONNECTING);
    expect(stateEvents).toContain(CastState.CONNECTED);
    expect(stateEvents[stateEvents.length - 1]).toBe(CastState.CONNECTED);
  });

  // casting/device-gone
  it('leaves the player without a session when the picker finds no receiver', async () => {
    const context = {
      getCastState: () => 'NO_DEVICES_AVAILABLE',
      getCurrentSession: () => null,
      requestSession: () => Promise.reject(new Error('receiver_unavailable')),
      setOptions: vi.fn(),
    };

    vi.stubGlobal('cast', { framework: { CastContext: { getInstance: () => context } } });

    const player = setupPlayer({ cast: { autoLoad: false } });

    try {
      await expect(player.transferTo('cast')).rejects.toThrow('receiver_unavailable');
      expect(player.castState()).toBe(CastState.AVAILABLE);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('rolls back to AVAILABLE when requestSession throws', async () => {
    const requestSession = vi.fn().mockRejectedValue(new Error('user cancelled'));
    const setOptions = vi.fn();

    (globalThis as CastGlobal).cast = {
      framework: {
        CastContext: {
          getInstance: () => ({ requestSession, setOptions }),
        },
      },
    };

    const player = setupPlayer({ cast: { autoLoad: false } });
    const stateEvents: CastState[] = [];

    player.on('castState' as never, (data: { state: CastState }) =>
      stateEvents.push(data.state));

    await expect(player.transferTo('cast')).rejects.toThrow('user cancelled');

    expect(stateEvents).toContain(CastState.CONNECTING);
    expect(stateEvents[stateEvents.length - 1]).toBe(CastState.AVAILABLE);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// transferTo('airplay')
// ─────────────────────────────────────────────────────────────────────────────

describe('transferTo("airplay")', () => {
  beforeEach(() => MockPlayer._resetRegistry());

  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
    delete (window as unknown as { WebKitPlaybackTargetAvailabilityEvent?: unknown }).WebKitPlaybackTargetAvailabilityEvent;
  });

  it('throws BrowserPolicyError when WebKitPlaybackTargetAvailabilityEvent is absent', async () => {
    const player = setupPlayer();

    await expect(player.transferTo('airplay')).rejects.toBeInstanceOf(BrowserPolicyError);
  });

  it('error code is core:policy/airplayUnavailable', async () => {
    const player = setupPlayer();

    await expect(player.transferTo('airplay')).rejects.toMatchObject({ code: 'core:policy/airplayUnavailable' });
  });

  it('emits castState CONNECTING and calls webkitShowPlaybackTargetPicker when AirPlay available', async () => {
    (window as unknown as { WebKitPlaybackTargetAvailabilityEvent: unknown }).WebKitPlaybackTargetAvailabilityEvent = {};

    const player = setupPlayer();
    const pickerSpy = vi.fn();

    player.videoElement = {
      webkitShowPlaybackTargetPicker: pickerSpy,
    } as unknown as MockPlayer['videoElement'];

    const stateEvents: CastState[] = [];

    player.on('castState' as never, (data: { state: CastState }) =>
      stateEvents.push(data.state));

    await player.transferTo('airplay');

    expect(stateEvents).toContain(CastState.CONNECTING);
    expect(pickerSpy).toHaveBeenCalledOnce();
  });

  // casting/route-active
  it('reopens the route picker while the video is playing wirelessly', async () => {
    const player = setupPlayer();
    const video = document.createElement('video');
    let open = false;

    Object.defineProperty(window, 'WebKitPlaybackTargetAvailabilityEvent', {
      configurable: true,
      value: Event,
    });

    player.videoElement = Object.assign(video, {
      webkitCurrentPlaybackTargetIsWireless: false,
      webkitShowPlaybackTargetPicker() {
        open = true;
      },
    });

    await player.transferTo('airplay');
    expect(open).toBe(true);

    open = false;
    Object.assign(video, { webkitCurrentPlaybackTargetIsWireless: true });
    video.dispatchEvent(new Event('webkitcurrentplaybacktargetiswirelesschanged'));
    await player.transferTo('airplay');

    expect(open).toBe(true);
    expect(player.castState()).toBe(CastState.CONNECTING);
  });

  it('sets CONNECTING even when no videoElement is present', async () => {
    (window as unknown as { WebKitPlaybackTargetAvailabilityEvent: unknown }).WebKitPlaybackTargetAvailabilityEvent = {};
    const player = setupPlayer();

    player.videoElement = undefined;

    const stateEvents: CastState[] = [];

    player.on('castState' as never, (data: { state: CastState }) =>
      stateEvents.push(data.state));

    await player.transferTo('airplay');
    expect(stateEvents).toContain(CastState.CONNECTING);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// transferTo('remote-playback')
// ─────────────────────────────────────────────────────────────────────────────

describe('transferTo("remote-playback")', () => {
  beforeEach(() => MockPlayer._resetRegistry());

  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
  });

  it('throws BrowserPolicyError when RemotePlayback API absent', async () => {
    const player = setupPlayer();

    await expect(player.transferTo('remote-playback')).rejects.toBeInstanceOf(BrowserPolicyError);
  });

  it('error code is core:policy/remotePlaybackUnavailable', async () => {
    const player = setupPlayer();

    await expect(player.transferTo('remote-playback')).rejects.toMatchObject({ code: 'core:policy/remotePlaybackUnavailable' });
  });

  it('throws remotePlaybackUnavailable when RemotePlayback available but no video element', async () => {
    // Install the RemotePlayback API presence check
    Object.defineProperty(HTMLMediaElement.prototype, 'remote', {
      configurable: true,
      get: () => ({ prompt: vi.fn() }),
    });

    const player = setupPlayer();

    // no videoElement set
    player.videoElement = undefined;

    await expect(player.transferTo('remote-playback')).rejects.toBeInstanceOf(BrowserPolicyError);

    delete (HTMLMediaElement.prototype as unknown as { remote?: unknown }).remote;
  });

  it('emits CONNECTING → CONNECTED when remote.prompt() resolves', async () => {
    Object.defineProperty(HTMLMediaElement.prototype, 'remote', {
      configurable: true,
      get: () => undefined,
    });

    const promptSpy = vi.fn().mockResolvedValue(undefined);
    const player = setupPlayer();

    player.videoElement = {
      remote: { prompt: promptSpy },
    } as unknown as MockPlayer['videoElement'];

    // Make _isRemotePlaybackAvailable() return true by installing the API
    Object.defineProperty(HTMLMediaElement.prototype, 'remote', {
      configurable: true,
      get: () => ({ prompt: promptSpy }),
    });

    const stateEvents: CastState[] = [];

    player.on('castState' as never, (data: { state: CastState }) =>
      stateEvents.push(data.state));

    await player.transferTo('remote-playback');

    expect(stateEvents).toContain(CastState.CONNECTING);
    expect(stateEvents).toContain(CastState.CONNECTED);
    expect(promptSpy).toHaveBeenCalledOnce();

    delete (HTMLMediaElement.prototype as unknown as { remote?: unknown }).remote;
  });

  it('rolls back to AVAILABLE when remote.prompt() throws', async () => {
    Object.defineProperty(HTMLMediaElement.prototype, 'remote', {
      configurable: true,
      get: () => undefined,
    });

    const promptSpy = vi.fn().mockRejectedValue(new Error('user dismissed'));
    const player = setupPlayer();

    player.videoElement = {
      remote: { prompt: promptSpy },
    } as unknown as MockPlayer['videoElement'];

    Object.defineProperty(HTMLMediaElement.prototype, 'remote', {
      configurable: true,
      get: () => ({ prompt: promptSpy }),
    });

    const stateEvents: CastState[] = [];

    player.on('castState' as never, (data: { state: CastState }) =>
      stateEvents.push(data.state));

    await expect(player.transferTo('remote-playback')).rejects.toThrow('user dismissed');
    expect(stateEvents[stateEvents.length - 1]).toBe(CastState.AVAILABLE);

    delete (HTMLMediaElement.prototype as unknown as { remote?: unknown }).remote;
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// transferTo('local') + unknown target
// ─────────────────────────────────────────────────────────────────────────────

describe('transferTo("local") and unknown targets', () => {
  beforeEach(() => MockPlayer._resetRegistry());

  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
  });

  it('transferTo("local") emits DISCONNECTED state', async () => {
    const player = setupPlayer();
    const stateEvents: CastState[] = [];

    player.on('castState' as never, (data: { state: CastState }) =>
      stateEvents.push(data.state));

    await player.transferTo('local');

    expect(stateEvents).toContain(CastState.DISCONNECTED);
    expect(player.castState()).toBe(CastState.DISCONNECTED);
  });

  it('unknown target throws BrowserPolicyError with core:policy/transferTargetUnknown', async () => {
    const player = setupPlayer();

    const transfer = player.transferTo('unknown-target' as never);

    await expect(transfer).rejects.toBeInstanceOf(BrowserPolicyError);
    await expect(transfer).rejects.toMatchObject({ code: 'core:policy/transferTargetUnknown' });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// _initCastContext — covers lines 170-195
// ─────────────────────────────────────────────────────────────────────────────

describe('_initCastContext via transferTo("cast") with full Cast global', () => {
  beforeEach(() => MockPlayer._resetRegistry());

  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
    delete (globalThis as CastGlobal).cast;
    // Reset the module-level _castContextConfigured flag by re-importing
    // the module — not directly accessible, so just ensure Cast global is
    // fully mocked and let the test verify setOptions was called.
  });

  it('gives the SDK the library default receiver and join policy before the session', async () => {
    const setOptions = vi.fn();
    const requestSession = vi.fn().mockResolvedValue(undefined);

    (globalThis as CastGlobal).cast = {
      framework: {
        CastContext: {
          getInstance: () => ({ requestSession, setOptions }),
        },
      },
    } as CastGlobal['cast'];

    vi.stubGlobal('chrome', { cast: { AutoJoinPolicy: { ORIGIN_SCOPED: 'origin-scoped-value' } } });

    const player = setupPlayer({ cast: { autoLoad: false } });

    await player.transferTo('cast');

    expect(setOptions).toHaveBeenCalledExactlyOnceWith({
      receiverApplicationId: '67363BCF',
      autoJoinPolicy: 'origin-scoped-value',
      resumeSavedSession: true,
      androidReceiverCompatible: false,
    });

    expect(setOptions.mock.invocationCallOrder[0]).toBeLessThan(requestSession.mock.invocationCallOrder[0]!);
    vi.unstubAllGlobals();
  });

  it('passes receiverApplicationId from config to setOptions', async () => {
    const setOptions = vi.fn();
    const requestSession = vi.fn().mockResolvedValue(undefined);

    (globalThis as CastGlobal).cast = {
      framework: {
        CastContext: {
          getInstance: () => ({ requestSession, setOptions }),
        },
      },
    } as CastGlobal['cast'];

    const player = setupPlayer({
      cast: {
        autoLoad: false,
        receiverApplicationId: 'MY-APP-ID',
      },
    });

    await player.transferTo('cast');
    expect(setOptions).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ receiverApplicationId: 'MY-APP-ID' }));
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// transferTo('cast') with autoLoad: true — covers _ensureCastLoaded path
// ─────────────────────────────────────────────────────────────────────────────

describe('transferTo("cast") with autoLoad: true', () => {
  beforeEach(() => MockPlayer._resetRegistry());

  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
    delete (globalThis as CastGlobal).cast;
  });

  it('succeeds when Cast SDK is already loaded (short-circuit path in _ensureCastLoaded)', async () => {
    // Cast SDK already on the page — _ensureCastLoaded() returns immediately.
    const requestSession = vi.fn().mockResolvedValue(undefined);
    const setOptions = vi.fn();

    (globalThis as CastGlobal).cast = {
      framework: {
        CastContext: {
          getInstance: () => ({ requestSession, setOptions }),
        },
      },
    } as CastGlobal['cast'];

    const player = setupPlayer({ cast: { autoLoad: true } });

    await player.transferTo('cast');

    expect(requestSession).toHaveBeenCalledOnce();
  });

  it('rejects with castScriptLoadFailed when the Cast SDK script fails to load', async () => {
    // happy-dom fires onerror immediately on appended scripts with external URLs.
    // This exercises the script.onerror path in _ensureCastLoaded.
    const player = setupPlayer({ cast: { autoLoad: true } });

    await expect(player.transferTo('cast')).rejects.toMatchObject({
      code: 'core:policy/castScriptLoadFailed',
    });
  });

  it('loads the SDK script when window.cast is only a page element with id="cast"', async () => {
    (globalThis as unknown as { cast: unknown }).cast = document.createElement('div');
    const player = setupPlayer({ cast: { autoLoad: true } });

    // happy-dom fails the appended script at once: the failure proves the load was tried.
    await expect(player.transferTo('cast')).rejects.toMatchObject({
      code: 'core:policy/castScriptLoadFailed',
    });
  });

  it('resets _castLoadPromise after script load failure (dedup promise not stuck)', async () => {
    document.head.innerHTML = '';
    vi.resetModules();
    const { ensureCastSdkLoaded } = await import('../core/mixins/cast');
    // A browser reports a failed script later, happy-dom at once: keep it from loading, fail it by hand.
    const elements = {
      create: <K extends keyof HTMLElementTagNameMap>(type: K): HTMLElementTagNameMap[K] => {
        const element = document.createElement(type);

        element.setAttribute('type', 'text/plain');

        return element;
      },
      createSvg: () => document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
    };
    const injected = (): HTMLScriptElement => document.head.querySelector<HTMLScriptElement>('script[src*="cast_sender.js"]')!;

    const first = ensureCastSdkLoaded({ autoLoad: true }, elements);
    const failedScript = injected();

    failedScript.onerror!(new Event('error'));
    await expect(first).rejects.toMatchObject({ code: 'core:policy/castScriptLoadFailed' });

    const second = ensureCastSdkLoaded({ autoLoad: true }, elements);
    const retryScript = injected();

    expect(retryScript).not.toBe(failedScript);

    retryScript.onerror!(new Event('error'));
    await expect(second).rejects.toMatchObject({ code: 'core:policy/castScriptLoadFailed' });
  });
});

describe('the Cast SDK ready callback', () => {
  type SdkWindow = Window & { __onGCastApiAvailable?: (loaded: boolean, errorInfo?: string) => void };

  /** A fresh module, so no earlier load is shared, and a script tag that never reaches the page. */
  async function startLoad(): Promise<{ load: Promise<void> }> {
    vi.resetModules();
    const { ensureCastSdkLoaded } = await import('../core/mixins/cast');

    vi.spyOn(document.head, 'appendChild').mockImplementation((node) => node);

    // Wrapped, so that awaiting this function does not await the load.
    return {
      load: ensureCastSdkLoaded({
        autoLoad: true,
        loadTimeoutMs: 5000,
      }),
    };
  }

  afterEach(() => {
    delete (window as SdkWindow).__onGCastApiAvailable;
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('resolves when __onGCastApiAvailable is called with loaded=true', async () => {
    const { load } = await startLoad();

    (window as SdkWindow).__onGCastApiAvailable!(true);

    await expect(load).resolves.toBeUndefined();
  });

  it('rejects with castLoadFailed and the SDK reason when the callback says not loaded', async () => {
    const { load } = await startLoad();

    (window as SdkWindow).__onGCastApiAvailable!(false, 'no extension');

    await expect(load).rejects.toMatchObject({
      code: 'core:policy/castLoadFailed',
      message: expect.stringContaining('no extension'),
    });
  });

  it('rejects with castLoadTimeout when the SDK never calls back', async () => {
    vi.useFakeTimers();
    const { load } = await startLoad();
    const rejected = expect(load).rejects.toMatchObject({ code: 'core:policy/castLoadTimeout' });

    await vi.advanceTimersByTimeAsync(5000);
    await rejected;
  });
});
