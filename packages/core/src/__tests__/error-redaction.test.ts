// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { describe, expect, it } from 'vitest';
import {
  composeMixins,
  makePlayerErrorEvent,
  playerCoreMethods,
  PlayerError,
} from '../index';
import { MockPlayerBase } from './helpers/mock-player-base';

class MockPlayer extends MockPlayerBase {}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

const TOKEN = 'made-up-token-123';
const SIGNED = `https://viewer:${TOKEN}@media.example.test/film.mp4?token=${TOKEN}&sig=${TOKEN}#access_token=${TOKEN}`;
const HEADERS = {
  Authorization: TOKEN,
  Cookie: `session=${TOKEN}; other=${TOKEN}`,
  'X-Api-Key': TOKEN,
  accept: 'text/plain',
};
const TEXT = `Bearer ${TOKEN}, api_key=${TOKEN}, Authorization: ${TOKEN}, then /film.m3u8?sig=${TOKEN}`;

let made = 0;

function makePlayer(): MockPlayer {
  made += 1;
  const div = document.createElement('div');

  div.id = `redaction-${made}`;
  document.body.appendChild(div);

  return new MockPlayer(div.id);
}

function dirtyError(): PlayerError {
  return new PlayerError({
    code: 'core:network/failed',
    scope: { kind: 'network' },
    message: `Could not load ${SIGNED} now. ${TEXT}`,
    suggestion: `Open ${SIGNED}`,
    cause: new TypeError(`fetch ${SIGNED} failed`),
    context: {
      url: SIGNED,
      headers: HEADERS,
      tried: [SIGNED],
    },
  });
}

function everything(value: unknown): string {
  if (value instanceof Error)
    return `${value.message} ${value.stack} ${everything({ ...value })} ${everything(value.cause)}`;

  return JSON.stringify(value, errorsAsText) ?? '';
}

function errorsAsText(_key: string, inner: unknown): unknown {
  return inner instanceof Error
    ? `${inner.message} ${inner.stack}`
    : inner;
}

describe('sign-in data in error events', () => {
  it('is left out of an error and everything it carries', () => {
    const error = dirtyError();

    expect(everything(error)).not.toContain(TOKEN);
    expect(error.message).toContain('https://media.example.test/film.mp4?***#***');
    expect(error.context?.['headers']).toMatchObject({ accept: 'text/plain' });
  });

  it('is left out of every error event a listener gets', () => {
    const player = makePlayer();
    const heard: unknown[] = [];

    for (const name of ['error', 'warning', 'fatal', 'preloadError', 'cast:error', 'plugin:x:error']) {
      player.on(name, (data: unknown) =>
        heard.push(data));
    }

    player.emit('error', makePlayerErrorEvent(dirtyError(), 'error', { kind: 'network' }));
    player.emit('preloadError', { item: { id: 1 }, error: new Error(`${SIGNED} ${TEXT}`) });
    player.emit('cast:error', { message: TEXT, context: { headers: HEADERS } });
    player.emit('plugin:x:error', { error: `${SIGNED} ${TEXT}`, url: SIGNED });
    player.emit('warning', { error: { message: TEXT, response: { url: SIGNED } } });

    // A preloadError also tells the preload-failed warning, so six for five emits.
    expect(heard).toHaveLength(6);

    for (const told of heard) {
      expect(everything(told)).not.toContain(TOKEN);
    }
  });

  it('keeps what a listener decides on the event it was given', () => {
    const player = makePlayer();
    const event = makePlayerErrorEvent(dirtyError(), 'error', { kind: 'network' });

    player.on('error', (told: { preventDefault: () => void }) =>
      told.preventDefault());

    player.emit('error', event);

    expect(event.isDefaultPrevented()).toBe(true);
  });

  it('leaves a clean payload and an event that is no failure as they are', () => {
    const player = makePlayer();
    const clean = { error: new Error('no network') };
    const chosen = { url: SIGNED };
    const heard: unknown[] = [];

    player.on('preloadError', (data: unknown) =>
      heard.push(data));

    player.on('source:chosen', (data: unknown) =>
      heard.push(data));

    player.emit('preloadError', clean);
    player.emit('source:chosen', chosen);

    expect(heard[0]).toBe(clean);
    expect(heard[1]).toBe(chosen);
  });
});
