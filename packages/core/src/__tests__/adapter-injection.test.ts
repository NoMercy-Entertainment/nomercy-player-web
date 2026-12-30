// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Slice 04 — Adapter-injection DI proof.
 *
 * Every setup() option that accepts an injected adapter is proven here to route
 * through the INJECTED object, not the default. Tests assert call counts / spy
 * results — not just that setup ran without throwing.
 *
 * Each test MUST fail if the injection is silently bypassed (i.e. if the `??`
 * fallback fires instead of using the provided adapter).
 */

import type { IPreloadStrategy, ITransitionStrategy } from '../adapters/preload/default';
import type { BasePlaylistItem, PluginCtorWithId } from '../types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  composeMixins,
  EventEmitter,
  playerCoreMethods,
  Plugin,
} from '../index';
import { DrmPlugin } from '../plugins/drm';
import { makeFakeLogger } from './helpers/fake-logger';
import { makeFakePlatform } from './helpers/fake-platform';
import { makeFakePreloadStrategy } from './helpers/fake-preload-strategy';
import { makeFakeShuffleStrategy } from './helpers/fake-shuffle-strategy';
import { makeFakeTransitionStrategy } from './helpers/fake-transition-strategy';
import { makeFakeTranslator } from './helpers/fake-translator';
import { makeFakeUrlResolver } from './helpers/fake-url-resolver';
import { MockPlayerBase } from './helpers/mock-player-base';
import {
  RecordingCueParserRegistry,
  RecordingEventBus,
  RecordingLifecycleRegistry,
  RecordingMediaList,
  RecordingPluginRegistry,
  RecordingStreamRegistry,
} from './helpers/recording-registries';

// ── MockPlayer (same minimal shape used in base-player.test.ts) ───────────────

class MockPlayer extends MockPlayerBase {
  declare setup: (config: any) => this;
  declare ready: () => Promise<void>;
  declare dispose: () => void;
  declare phase: () => string;
  declare dispatching: () => ReadonlyArray<string>;
  declare setupState: () => any;
  declare baseUrl: { (): string | undefined; (url: string): void };
  declare audioContext: () => AudioContext | undefined;
  declare experimental: any;
  declare t: {
    (key: string, vars?: Record<string, string>): string;
    (PluginClass: PluginCtorWithId, key: string, vars?: Record<string, string>): string;
  };

  declare language: { (): string; (lang: string): Promise<void> };
  declare addTranslations: (bundle: any) => void;
  declare translation: { (lang: string, key: string): string | undefined; (lang: string, key: string, value: string): void };
  declare removeTranslations: (prefix: string, lang?: string) => void;
  declare registerCueParser: (parser: any, prepend?: boolean) => void;
  declare unregisterCueParser: (id: string) => void;
  declare resolveCueParser: (url: string) => unknown;
  declare resolveUrl: (url: string, category?: string) => Promise<any>;
  declare urlResolver: { (): any; (fn: any): void };
  declare play: (opts?: any) => Promise<void>;
  declare pause: (opts?: any) => Promise<void>;
  declare stop: (opts?: any) => Promise<void>;
  declare togglePlayback: (opts?: any) => Promise<void>;
  declare next: (opts?: any) => Promise<void>;
  declare previous: (opts?: any) => Promise<void>;
  declare rewind: (seconds?: number, opts?: any) => Promise<void>;
  declare forward: (seconds?: number, opts?: any) => Promise<void>;
  declare restart: (opts?: any) => Promise<void>;
  declare time: { (): number; (seconds: number, opts?: any): Promise<void> };
  declare duration: () => number;
  declare buffered: () => number;
  declare bufferedRanges: () => TimeRanges;
  declare seekable: () => TimeRanges;
  declare timeData: () => any;
  declare seekByPercentage: (pct: number, opts?: any) => void;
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
  declare repeatState: { (): string; (state: any): void };
  declare shuffleState: { (): string; (state: any): void };
  declare queue: { (): ReadonlyArray<any>; (items: any[], opts?: any): void };
  declare queueAppend: (item: any, opts?: any) => void;
  declare queuePrepend: (item: any, opts?: any) => void;
  declare queueInsert: (item: any, index: number, opts?: any) => void;
  declare queueRemove: (id: any, opts?: any) => void;
  declare queueRemoveAt: (index: number, opts?: any) => void;
  declare queueMove: (from: number, to: number, opts?: any) => void;
  declare queueClear: (opts?: any) => void;
  declare queueShuffle: (opts?: any) => void;
  declare queueSort: (compare: any, opts?: any) => void;
  declare peekNext: () => any;
  declare peekPrevious: () => any;
  declare queueLength: () => number;
  declare queueIndexOf: (id: any) => number;
  declare item: { (): any; (target: any, opts?: any): void };
  declare index: () => number;
  declare backlog: { (): ReadonlyArray<any>; (items: any[]): void };
  declare backlogAppend: (item: any) => void;
  declare backlogRemove: (id: any) => void;
  declare backlogClear: () => void;
  declare device: () => { hdrDisplay: boolean };
  declare addPlugin: (PluginClass: any, opts?: any) => this;
  declare getPlugin: (PluginClass: any) => any;
  declare getPluginById: (id: string) => any;
  declare removePlugin: (PluginClass: any) => void;
  declare removePluginById: (id: string) => void;
  declare plugins: () => ReadonlyArray<any>;
  declare enabledPlugins: () => ReadonlyArray<any>;
  declare setPreloadStrategy: (strategy: IPreloadStrategy) => void;
  declare setTransitionStrategy: (strategy: ITransitionStrategy) => void;
  declare preloadStrategy: () => IPreloadStrategy;
  declare transitionStrategy: () => ITransitionStrategy;
  declare platform: () => any;
  declare auth: any;
  declare hasAuth: () => boolean;
  declare refreshAuth: () => Promise<void>;
  declare baseImageUrl: { (): string | undefined; (url: string): void };
  declare cueParsers: () => any[];
  declare load: (url: string, opts?: any) => Promise<void>;
  declare registerStream: (factory: any) => void;
  declare streams: () => ReadonlyArray<string>;
  declare pushDispatch: (name: string) => void;
  declare popDispatch: () => string | undefined;
}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

// ── Helpers ───────────────────────────────────────────────────────────────────

class ProbePlugin extends Plugin {
  static override readonly id = 'probe';
  static override readonly version = '1.0.0';

  override use(): void {}
}

class TextPlugin extends Plugin {
  static override readonly id = 'text';
  static override readonly version = '1.0.0';
  static override readonly translations = { fy: { 'plugin.text.bye': 'Oant sjen' } };

  override use(): void {}
}

class DomPlugin extends Plugin {
  static override readonly id = 'dom';
  static override readonly version = '1.0.0';

  override use(): void {
    this.createElement('span', 'own-span').get();
    this.createButton('own-button', 'Own', () => {});
    this.createSVG('own-svg', '0 0 1 1');
    this.mount('layer');
    this.appendInlineStyles('.own {}', 'own-style');
  }
}

function frisianFirst(tag: string): string[] {
  return tag === 'nl'
    ? ['nl', 'fy']
    : [tag];
}

function failingTwice(): () => Promise<Response> {
  let calls = 0;

  return vi.fn(async () => {
    calls += 1;

    return calls <= 2
      ? new Response('', { status: 500 })
      : new Response('[{"id":"one"}]', { status: 200 });
  });
}

function nativeSource(): never {
  throw new Error('The probe factory never creates a source.');
}

let divCounter = 0;

function makeDiv(id: string): HTMLDivElement {
  const div = document.createElement('div');

  div.id = id;
  document.body.appendChild(div);

  return div;
}

function makeItem(id: string): BasePlaylistItem {
  return { id };
}

function buildPlayer(config: Record<string, unknown> = {}): MockPlayer {
  const divId = `di-test-${++divCounter}`;

  makeDiv(divId);

  return new MockPlayer(divId).setup(config);
}

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('adapter-injection', () => {
  beforeEach(() => { MockPlayer._resetRegistry(); });

  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
    divCounter = 0;
  });

  it('logger injection — setup routes log calls through the injected logger', async () => {
    const fakeLogger = makeFakeLogger();
    const player = buildPlayer({ logger: fakeLogger, logLevel: 'debug' });

    await player.ready();

    expect(fakeLogger.calls.length).toBeGreaterThan(0);
  });

  it('platform injection — visibility.subscribe called on the injected platform when pauseWhenHidden is true', async () => {
    const fakePlatform = makeFakePlatform();
    const player = buildPlayer({ platform: fakePlatform, pauseWhenHidden: true });

    await player.ready();

    expect(fakePlatform.visibilitySubscribeCalls).toBe(1);
  });

  it('translator injection — t() routes through the injected translator', async () => {
    const fakeTranslator = makeFakeTranslator();
    const player = buildPlayer({ translator: fakeTranslator });

    await player.ready();

    const result = player.t('hello');

    expect(result).toBe('FAKE:hello');
    expect(fakeTranslator.translateCalls).toContain('hello');
  });

  it('urlResolver injection — resolveUrl() calls the injected resolver', async () => {
    const fakeResolver = makeFakeUrlResolver();
    const player = buildPlayer({ urlResolver: fakeResolver });

    await player.ready();

    const resolved = await player.resolveUrl('/asset.mp4', 'media');

    expect(resolved.href).toBe('RESOLVED');
    expect(fakeResolver.resolveCalls).toContain('/asset.mp4');
  });

  it('shuffleStrategy injection — queueShuffle() calls the injected strategy', async () => {
    const fakeStrategy = makeFakeShuffleStrategy();
    const player = buildPlayer({ shuffleStrategy: fakeStrategy });

    await player.ready();

    const itemA = makeItem('a');
    const itemB = makeItem('b');
    const itemC = makeItem('c');

    player.queue([itemA, itemB, itemC]);

    player.queueShuffle();

    expect(fakeStrategy.shuffleCalled).toBe(true);

    const ids = (player.queue() as ReadonlyArray<BasePlaylistItem>).map((i) => i.id);

    expect(ids).toEqual(['c', 'b', 'a']);
  });

  it('preloadStrategy injection — injected shouldPreload is called on a time tick', async () => {
    const fakeStrategy = makeFakePreloadStrategy();
    const player = buildPlayer({ preloadStrategy: fakeStrategy });

    await player.ready();

    player.queue([makeItem('current'), makeItem('next')]);
    player.item('current');

    const internals = player as any;

    internals._internalDuration = 60;

    player.emit('time', { time: 55 });

    expect(fakeStrategy.shouldPreloadCalls).toBeGreaterThanOrEqual(1);
  });

  it('transitionStrategy injection — injected shouldTransition is called on a time tick', async () => {
    const fakeStrategy = makeFakeTransitionStrategy();
    const player = buildPlayer({
      transitionStrategy: fakeStrategy,
      crossfadeEnabled: true,
    });

    await player.ready();

    player.queue([makeItem('current'), makeItem('next')]);
    player.item('current');

    const internals = player as any;

    internals._internalDuration = 60;

    player.emit('time', { time: 55 });

    expect(fakeStrategy.shouldTransitionCalls).toBeGreaterThanOrEqual(1);
  });

  it('eventBus injection — the given bus carries events, earlier listeners included', async () => {
    const bus = new RecordingEventBus();
    const divId = `di-test-${++divCounter}`;

    makeDiv(divId);

    const player = new MockPlayer(divId);
    const heard: string[] = [];

    player.on('early', () =>
      heard.push('early'));

    player.once('single', () =>
      heard.push('single'));

    player.setup({ eventBus: () => bus });
    await player.ready();

    player.emit('early');
    player.emit('single');
    player.emit('single');

    expect(heard).toEqual(['early', 'single']);
    expect(bus.emitted).toContain('early');
    expect(player).toBeInstanceOf(EventEmitter);
  });

  it('mediaList injection — queue and backlog are the given lists', async () => {
    const lists: RecordingMediaList<BasePlaylistItem>[] = [];
    const divId = `di-test-${++divCounter}`;

    makeDiv(divId);

    const player = new MockPlayer(divId);

    player.queue([makeItem('early')]);

    player.setup({
      mediaList: () => {
        const list = new RecordingMediaList<BasePlaylistItem>();

        lists.push(list);

        return list;
      },
    });

    await player.ready();

    const queueEvents: number[] = [];

    player.on('queue', (items: ReadonlyArray<BasePlaylistItem>) =>
      queueEvents.push(items.length));

    player.queueAppend(makeItem('late'));

    expect(lists).toHaveLength(2);
    expect(lists[0]?.appended.map((item) => item.id)).toEqual(['late']);

    expect((player.queue() as ReadonlyArray<BasePlaylistItem>).map((item) => item.id))
      .toEqual(['early', 'late']);

    expect(queueEvents).toEqual([2]);
  });

  it('cueParserRegistry injection — holds earlier parsers and the built-ins', async () => {
    const registry = new RecordingCueParserRegistry();
    const divId = `di-test-${++divCounter}`;

    makeDiv(divId);

    const player = new MockPlayer(divId);

    player.registerCueParser({
      id: 'mine',
      canParse: () => false,
      parse: () => [],
    });

    player.setup({ cueParserRegistry: () => registry });
    await player.ready();

    expect(registry.list()[0]).toBe('mine');
    expect(registry.list().length).toBeGreaterThan(1);
    const lateParser = {
      id: 'late',
      canParse: (url: string) => url.endsWith('.late'),
      parse: () => [],
    };

    player.registerCueParser(lateParser);

    expect(player.resolveCueParser('file.late')).toBe(lateParser);
    expect(registry.list()[0]).toBe('late');
  });

  it('streamRegistry injection — holds earlier factories above the built-ins', async () => {
    const registry = new RecordingStreamRegistry();
    const divId = `di-test-${++divCounter}`;

    makeDiv(divId);

    const player = new MockPlayer(divId);

    player.registerStream({
      id: 'mine',
      canPlay: () => false,
      create: () => nativeSource(),
    });

    player.setup({ streamRegistry: () => registry });
    await player.ready();

    expect(registry.list()).toEqual(['mine', 'hls', 'native']);
    expect(player.streams()).toEqual(registry.list());
  });

  it('lifecycleRegistry injection — every plugin gets one and it is disposed', async () => {
    const made: RecordingLifecycleRegistry[] = [];
    const player = buildPlayer({
      plugins: [ProbePlugin],
      lifecycleRegistry: () => {
        const registry = new RecordingLifecycleRegistry();

        made.push(registry);

        return registry;
      },
    });

    await player.ready();
    player.removePlugin(ProbePlugin);

    expect(made).toHaveLength(1);
    expect(made[0]?.disposeCalls).toBe(1);
  });

  it('pluginRegistry injection — registration, lookup and removal go through it', async () => {
    const registry = new RecordingPluginRegistry();
    const player = buildPlayer({ plugins: [ProbePlugin], pluginRegistry: () => registry });

    await player.ready();

    expect(player.getPlugin(ProbePlugin)).toBeInstanceOf(ProbePlugin);
    expect(player.plugins()).toHaveLength(1);

    player.removePlugin(ProbePlugin);

    expect(registry.added).toEqual(['probe']);
    expect(registry.removed).toEqual(['probe']);
  });

  it('languageMatcher injection — player and plugin texts follow its chain', async () => {
    const player = buildPlayer({
      language: 'nl',
      translations: { fy: { hello: 'Goeie' } },
      plugins: [TextPlugin],
      languageMatcher: frisianFirst,
    });

    await player.ready();

    expect(player.t('hello')).toBe('Goeie');
    expect(player.t(TextPlugin, 'bye')).toBe('Oant sjen');
  });

  it('signs the transformed license request before reading the reply', async () => {
    const sent: string[] = [];
    const player = buildPlayer({
      fetch: async (input: RequestInfo | URL, options?: RequestInit) => {
        const request = new Request(input, options);

        sent.push(request.headers.get('x-challenge') ?? '');

        return new Response(new Uint8Array([8]));
      },
    });

    player.addPlugin(DrmPlugin, {
      scheme: 'example',
      licenseUrl: 'https://example.com/license',
      transformLicenseRequest: () => new Uint8Array([7]).buffer,
      signRequest: async (request: Request) => {
        request.headers.set('x-challenge', String(new Uint8Array(await request.clone().arrayBuffer())[0]));

        return request;
      },
      transformLicenseResponse: (bytes: ArrayBuffer) => new Uint8Array([...new Uint8Array(bytes), 9]).buffer,
    });

    await player.ready();
    const plugin: DrmPlugin = player.getPlugin(DrmPlugin);

    expect(new Uint8Array(await plugin.fetchLicense(new ArrayBuffer(1)))).toEqual(new Uint8Array([8, 9]));
    expect(sent).toEqual(['7']);
  });

  it.each(['playlist', 'playlistUrl'])('retryPolicy retries a failed %s request', async (option) => {
    const fetch = failingTwice();
    const player = buildPlayer({
      [option]: 'https://media.test/list.json',
      fetch,
      retryPolicy: { '5xx': { attempts: 2, baseMs: 0 } },
    });

    await player.ready();

    expect(fetch).toHaveBeenCalledTimes(3);
    expect(player.queue().map((item) => item.id)).toEqual(['one']);
  });

  it('retryPolicy — the exact code wins over the range, and no policy means one try', async () => {
    const exact = failingTwice();
    const none = failingTwice();
    const list = 'https://media.test/list.json';

    await buildPlayer({
      playlist: list,
      fetch: exact,
      retryPolicy: {
        'core:network/server-error': { attempts: 0 },
        '5xx': { attempts: 2, baseMs: 0 },
      },
    }).ready();

    await buildPlayer({ playlist: list, fetch: none }).ready();

    expect(exact).toHaveBeenCalledTimes(1);
    expect(none).toHaveBeenCalledTimes(1);
  });

  it('elementFactory injection — plugin elements are made by it', async () => {
    const made: string[] = [];
    const player = buildPlayer({
      plugins: [DomPlugin],
      elementFactory: {
        create: <K extends keyof HTMLElementTagNameMap>(type: K) => {
          made.push(type);

          return document.createElement(type);
        },
        createSvg: () => {
          made.push('svg');

          return document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        },
      },
    });

    await player.ready();

    expect(made).toEqual(['span', 'button', 'svg', 'div', 'style']);
  });

  it('displayRangeProbe injection — device() answers from it', async () => {
    const player = buildPlayer({ displayRangeProbe: { matches: () => true } });

    await player.ready();

    expect(player.device().hdrDisplay).toBe(true);
  });
});
