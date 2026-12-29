// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** The shared cases of which address gets the bearer token, for both ways the player asks. */

import { createHash } from 'node:crypto';

import { afterEach, describe, expect, it } from 'vitest';

import lock from '../../scenarios/cases.lock.json';
import shared from '../../scenarios/media-origins.json';
import { authFetch, composeMixins, playerCoreMethods } from '../index';
import { MockPlayerBase } from './helpers/mock-player-base';

interface OriginCase {
  id: string;
  listed?: string | string[] | null;
  listedBy?: string;
  base?: string;
  page?: string;
  url: string;
  sends: boolean;
}

class MockPlayer extends MockPlayerBase {
  declare setup: (config: Record<string, unknown>) => this;
  declare resolveUrl: (url: string) => Promise<{ href: string }>;
  declare _mediaAuthorization: (url: string) => string | undefined;
}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

const raw = import.meta.glob<string>('../../scenarios/media-origins.json', {
  eager: true,
  query: '?raw',
  import: 'default',
});

// Where web differs from the file on purpose. Without `mediaOrigins`, media requests
// send no token at all: the list is how an app opts them in.
const MEDIA_DIFFERS: Record<string, boolean> = { 'no-list': false };

const cases: OriginCase[] = shared.cases;

let made = 0;

function authOf(one: OriginCase): object {
  const listed = one.listed ?? undefined;
  const auth: { bearerToken: string; mediaOrigins?: unknown } = { bearerToken: shared.token };

  if (one.listedBy === 'function') {
    auth.mediaOrigins = () => listed;
  } else if (listed !== undefined) {
    auth.mediaOrigins = listed;
  }

  return auth;
}

/** The address the player would ask: relative ones are joined with `baseUrl` first. */
async function addressOf(player: MockPlayer, url: string): Promise<string> {
  try {
    return (await player.resolveUrl(url)).href;
  } catch {
    return url;
  }
}

async function setUp(one: OriginCase): Promise<{ player: MockPlayer; address: string }> {
  (window as unknown as { happyDOM: { setURL: (url: string) => void } }).happyDOM
    .setURL(one.page ?? 'http://localhost:3000/');

  const div = document.createElement('div');

  made += 1;
  div.id = `origin-case-${made}`;
  document.body.appendChild(div);

  const player = new MockPlayer(div.id).setup({
    auth: authOf(one),
    ...(one.base === undefined
      ? {}
      : { baseUrl: one.base }),
  });

  return {
    player,
    address: await addressOf(player, one.url),
  };
}

describe('the shared media origin cases', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('are the file of the last sync', () => {
    const content = Object.values(raw)[0]!.replaceAll('\r\n', '\n');

    expect(createHash('sha256').update(content).digest('hex')).toBe(lock.files['media-origins.json']);
  });

  it.each(cases)('own fetch: $id', async (one) => {
    const { address } = await setUp(one);
    let sent = false;

    await authFetch({
      url: address,
      auth: authOf(one),
      signal: new AbortController().signal,
      ...(one.base === undefined
        ? {}
        : { baseUrl: one.base }),
      fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
        const request = new Request(input, init);

        sent = request.headers.get('Authorization') === `Bearer ${shared.token}`;

        return new Response('');
      },
      // An address nothing can be asked at sends nothing either.
    }).catch(() => {});

    expect(sent).toBe(one.sends);
  });

  it.each(cases)('media request: $id', async (one) => {
    const { player, address } = await setUp(one);

    expect(player._mediaAuthorization(address) === `Bearer ${shared.token}`)
      .toBe(MEDIA_DIFFERS[one.id] ?? one.sends);
  });
});
