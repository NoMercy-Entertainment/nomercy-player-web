// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * With `auth.mediaOrigins` set, the player's own fetches send the bearer token
 * to those origins and to the origin of `baseUrl`, and nowhere else.
 */

import type { BasePlaylistItem } from '../types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  authFetch,
  composeMixins,
  playerCoreMethods,
  Plugin,
} from '../index';
import { MockPlayerBase } from './helpers/mock-player-base';

class MockPlayer extends MockPlayerBase {
  declare setup: (config: Record<string, unknown>) => this;
  declare ready: () => Promise<void>;
  declare queue: (items: unknown[]) => void;
  declare item: (target: unknown) => void;
  declare subtitle: (idx: number | null) => Promise<void>;
  declare load: (item: BasePlaylistItem) => Promise<void>;
  declare addPlugin: (plugin: unknown) => unknown;
  declare getPlugin: <T>(plugin: unknown) => T | undefined;
  declare _resolveAndEmitChapters: (itemId: string) => Promise<void>;
}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

const OWN = 'https://server.example.test';
const API = 'https://api.example.test';
const FOREIGN = 'https://files.example.invalid';

it('sends bodyBytes unchanged through the request transport', async () => {
  const bytes = new Uint8Array([0, 255, 13, 128]);
  const reply = await authFetch<ArrayBuffer>({
    url: OWN,
    signal: new AbortController().signal,
    method: 'POST',
    bodyBytes: bytes,
    responseType: 'arrayBuffer',
    fetch: async (url, options) => new Response(await new Request(url, options).arrayBuffer()),
  });

  if (!(reply instanceof ArrayBuffer))
    throw new TypeError('Expected binary response');

  expect(new Uint8Array(reply)).toEqual(bytes);
});

interface Sent {
  url: string;
  authorization: string | null;
}

function recorder(status = 200, answeredBy?: string): { sent: Sent[]; fetch: typeof fetch } {
  const sent: Sent[] = [];

  const fake = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const request = input instanceof Request
      ? input
      : new Request(input, init);

    sent.push({
      url: request.url,
      authorization: request.headers.get('Authorization'),
    });

    const answer = new Response('WEBVTT\n\n00:00:00.000 --> 00:00:05.000\nHello\n', { status });

    if (answeredBy !== undefined) {
      Object.defineProperty(answer, 'url', { value: answeredBy });
    }

    return answer;
  };

  return {
    sent,
    fetch: fake,
  };
}

function auth(mediaOrigins: unknown = [OWN]): Record<string, unknown> {
  return {
    bearerToken: 'test-token',
    ...(mediaOrigins === null
      ? {}
      : { mediaOrigins }),
  };
}

function makePlayer(config: Record<string, unknown>): MockPlayer {
  const div = document.createElement('div');

  div.id = 'origins-mock';
  document.body.appendChild(div);

  return new MockPlayer('origins-mock').setup(config);
}

async function send(url: string, authConfig: Record<string, unknown>, baseUrl?: string): Promise<string | null> {
  const { sent, fetch } = recorder();

  await authFetch({
    url,
    auth: authConfig,
    fetch,
    signal: new AbortController().signal,
    ...(baseUrl === undefined
      ? {}
      : { baseUrl }),
  });

  return sent[0]!.authorization;
}

class FetchingPlugin extends Plugin {
  static override readonly id: string = 'fetching';
  static override readonly description: string = 'fetches for a test';

  read(url: string): Promise<string> {
    return this.fetch<string>(url);
  }
}

describe('the bearer token on the fetches of the player', () => {
  beforeEach(() => MockPlayer._resetRegistry());

  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it.each([
    ['a listed origin', `${OWN}/a.vtt`, [OWN], true],
    ['a foreign host', `${FOREIGN}/a.vtt`, [OWN], false],
    ['a host that begins like a listed one', 'https://server.example.test.evil.test/a.vtt', [OWN], false],
    ['a relative address of an unlisted page', 'a.vtt', [OWN], false],
    ['a function that returns nothing', `${OWN}/a.vtt`, () => undefined, false],
    ['no list at all', `${FOREIGN}/a.vtt`, null, true],
  ])('%s', async (_name, url, listed, isSent) => {
    const header = await send(url, auth(listed));

    expect(header).toBe(isSent
      ? 'Bearer test-token'
      : null);
  });

  it('counts the origin of baseUrl, also when the list function returns nothing', async () => {
    expect(await send(`${API}/items`, auth(() => undefined), `${API}/v1`)).toBe('Bearer test-token');
  });

  it('decides on the address that transformUrl made', async () => {
    const header = await send(`${OWN}/a.vtt`, {
      ...auth(),
      transformUrl: () => `${FOREIGN}/a.vtt`,
    });

    expect(header).toBeNull();
  });

  it('leaves auth.headers and the headers of the call as the app set them', async () => {
    const { sent, fetch } = recorder();

    await authFetch({
      url: `${FOREIGN}/a.vtt`,
      auth: {
        ...auth(),
        headers: { Authorization: 'Key chosen', 'X-Tenant': 'one' },
      },
      fetch,
      signal: new AbortController().signal,
    });

    expect(sent[0]!.authorization).toBe('Key chosen');
  });

  it.each([
    ['a foreign host', `${FOREIGN}/a.vtt`, undefined, 0],
    ['a listed origin', `${OWN}/a.vtt`, undefined, 1],
    ['a listed origin that redirected to a foreign host', `${OWN}/a.vtt`, `${FOREIGN}/a.vtt`, 0],
  ])('asks for a new token or not on a 401 of %s', async (_name, url, answeredBy, times) => {
    const { fetch } = recorder(401, answeredBy);
    const refresh = vi.fn(async () => {});

    await expect(authFetch({
      url,
      auth: {
        ...auth(),
        refreshOnUnauthenticated: refresh,
      },
      fetch,
      signal: new AbortController().signal,
    })).rejects.toMatchObject({ code: 'core:auth/unauthenticated' });

    expect(refresh).toHaveBeenCalledTimes(times);
  });

  it.each([
    ['a foreign subtitle file', FOREIGN, null],
    ['an own subtitle file', OWN, 'Bearer test-token'],
    ['a subtitle file under baseUrl', API, 'Bearer test-token'],
  ])('%s', async (_name, host, header) => {
    const { sent, fetch } = recorder();
    const player = makePlayer({
      auth: auth(),
      baseUrl: API,
      fetch,
    });
    const item = {
      id: 'item-1',
      title: 'Test',
      url: '/test.mp4',
      tracks: [{
        id: 'sub-en',
        kind: 'subtitles',
        file: `${host}/en.vtt`,
        language: 'eng',
        label: 'English',
      }],
    };

    player.queue([item]);
    player.item(item);
    await player.subtitle(0);
    await vi.waitFor(() => expect(sent.some((one) => one.url.endsWith('/en.vtt'))).toBe(true));

    expect(sent.find((one) => one.url.endsWith('/en.vtt'))!.authorization).toBe(header);
  });

  it('keeps the token from a foreign chapter file', async () => {
    const { sent, fetch } = recorder();
    const player = makePlayer({
      auth: auth(),
      fetch,
    });
    const item = {
      id: 'item-1',
      title: 'Test',
      url: '/test.mp4',
      tracks: [{ kind: 'chapters', file: `${FOREIGN}/chapters.vtt` }],
    };

    player.queue([item]);
    player.item(item);
    await player._resolveAndEmitChapters('item-1');

    const asked = sent.filter((one) => one.url.endsWith('/chapters.vtt'));

    expect(asked.length).toBeGreaterThan(0);
    expect(asked.map((one) => one.authorization)).toEqual(asked.map(() => null));
  });

  // protection/fallback-origin
  it('drops the bearer token when a retry switches to a foreign host', async () => {
    const { sent, fetch } = recorder();
    const backup = 'https://backup.example.com/movie.mp4';

    await authFetch({
      url: `${OWN}/movie.mp4`,
      signal: new AbortController().signal,
      retry: { attempts: 1, baseMs: 0 },
      auth: {
        ...auth(),
        signRequest: (request) =>
          sent.length === 0
            ? request
            : new Request(backup, request),
      },
      fetch: async (url, options) => {
        const response = await fetch(url, options);

        return sent.length === 1
          ? new Response(null, { status: 503 })
          : response;
      },
    });

    expect(sent).toEqual([
      { url: `${OWN}/movie.mp4`, authorization: 'Bearer test-token' },
      { url: backup, authorization: null },
    ]);
  });

  it('keeps the token from a plugin fetch of a foreign host', async () => {
    const { sent, fetch } = recorder();
    const player = makePlayer({
      auth: auth(),
      fetch,
    });

    player.addPlugin(FetchingPlugin);
    await player.ready();

    const plugin = player.getPlugin<FetchingPlugin>(FetchingPlugin)!;

    await plugin.read(`${FOREIGN}/data.txt`);
    await plugin.read(`${OWN}/data.txt`);

    expect(sent.map((one) => one.authorization)).toEqual([null, 'Bearer test-token']);
  });

  // The token in the ADDRESS follows the media rule, which the file probe after a refusal uses.
  it.each([
    ['a foreign host', `${FOREIGN}/film.mp4`, false],
    ['a listed origin', `${OWN}/film.mp4`, true],
  ])('puts the token in the address of %s: %s', async (_name, url, isSent) => {
    const { sent, fetch } = recorder();
    const player = makePlayer({
      auth: auth(),
      fetch,
    });

    (player as unknown as { backend: () => unknown }).backend = (): unknown => ({
      load: async (): Promise<void> => { throw Object.assign(new Error('refused'), { code: 4 }); },
    });

    const item = {
      id: 'a',
      title: 'A',
      url,
    };

    player.queue([item]);
    await player.ready();
    await player.load(item).catch(() => undefined);
    await vi.waitFor(() => expect(sent.length).toBeGreaterThan(0));

    expect(sent[0]!.url.includes('test-token')).toBe(isSent);
  });
});
