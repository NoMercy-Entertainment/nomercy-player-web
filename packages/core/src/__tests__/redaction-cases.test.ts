// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { describe, expect, it } from 'vitest';
import shared from '../../scenarios/redaction-cases.json';
import {
  composeMixins,
  Logger,
  playerCoreMethods,
  PlayerError,
  StreamError,
} from '../index';
import { MockPlayerBase } from './helpers/mock-player-base';

class MockPlayer extends MockPlayerBase {}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

class TellsInItsName extends Error {
  constructor(private readonly told: string) {
    super('the request failed');
  }

  override toString(): string {
    return `TellsInItsName for ${this.told}`;
  }
}

let made = 0;

function makePlayer(): MockPlayer {
  made += 1;
  const div = document.createElement('div');

  div.id = `redaction-case-${made}`;
  document.body.appendChild(div);

  return new MockPlayer(div.id);
}

/** Everything a logger or a crash reporter reads from a value. */
function everything(value: unknown, seen = new Set<unknown>()): string {
  if (typeof value !== 'object' || value === null)
    return String(value);

  if (seen.has(value))
    return '';

  seen.add(value);

  const own = Object.getOwnPropertyNames(value).map((key) => {
    return `${key} ${everything(Reflect.get(value, key), seen)}`;
  });

  return [value instanceof Error
    ? `${value.name} ${value.message} ${value.toString()}`
    : '', ...own].join('\n');
}

function heardFrom(event: string, data: unknown): unknown {
  const player = makePlayer();
  let heard: unknown;

  player.on(event, (told: unknown) => {
    heard = told;
  });

  player.emit(event, data);

  return heard;
}

function errorWith(extra: Partial<ConstructorParameters<typeof PlayerError>[0]>): PlayerError {
  return new PlayerError({
    code: 'core:network/failed',
    scope: { kind: 'network' },
    ...extra,
  });
}

function logged(text: string): unknown {
  const logger = new Logger();
  const lines: unknown[] = [];

  logger.addSink((_level, _prefix, args) => {
    lines.push(...args);
  });

  logger.warn('cast command failed', new Error(text), text);

  return lines;
}

const PLACES: Record<string, (text: string) => unknown> = {
  message: (text: string) =>
    errorWith({ message: text }),
  suggestion: (text: string) =>
    errorWith({ suggestion: text }),
  cause: (text: string) =>
    errorWith({ cause: new TypeError(text) }),
  'nested cause': (text: string) =>
    heardFrom('error', { error: new Error('outer', { cause: new Error(text) }) }),
  suppressed: (text: string) =>
    heardFrom('error', { error: new AggregateError([new Error(text)], 'could not load') }),
  toString: (text: string) =>
    errorWith({ cause: new TellsInItsName(text) }),
  'context text': (text: string) =>
    errorWith({ context: { said: text } }),
  'context header map': (text: string) =>
    errorWith({
      context: {
        headers: {
          Cookie: text,
          'Set-Cookie': [text],
          authorization: text,
        },
        sent: new Headers({ 'X-Api-Key': 'madeUpToken123' }),
      },
    }),
  'context error': (text: string) =>
    errorWith({ context: { failure: new Error(text) } }),
  'backend error event': (text: string) =>
    heardFrom('stream:error', {
      details: 'manifestLoadError',
      error: new Error(text),
      said: text,
    }),
  'engine request fields': (text: string) =>
    errorWith({
      context: {
        response: {
          url: `https://example.com/a.m3u8?token=madeUpToken123`,
          headers: { cookie: text },
          text,
        },
        context: { url: text },
      },
    }),
  'log line': logged,
};

describe('the shared sign-in cases', () => {
  it('has a way to fill every place the file names', () => {
    expect(Object.keys(PLACES)).toEqual(shared.places);
  });

  describe.each(shared.places)('in the %s', (place) => {
    it.each(shared.cases)('hides $name', ({ text }) => {
      expect(everything(PLACES[place]?.(text))).not.toContain(shared.token);
    });
  });

  it.each(shared.cases)('keeps what is no secret of $name', ({ text, kept }) => {
    const told = errorWith({ message: text }).message;

    for (const part of kept) {
      expect(told).toContain(part);
    }
  });
});

describe('a cleaned error', () => {
  it('keeps its type, code, reason and part', () => {
    const error = new StreamError({
      code: 'core:auth/unauthenticated',
      scope: {
        kind: 'stream',
        id: 'hls',
      },
      reason: 'access_denied',
      part: 'server',
    });

    // What a bundle address with a version in it puts in a stack.
    error.stack = 'StreamError\n    at load (https://example.com/app.js?v=123:4:5)';

    const told = heardFrom('error', { error }) as { error: StreamError };

    expect(told.error).toBeInstanceOf(StreamError);

    expect(told.error).toMatchObject({
      code: 'core:auth/unauthenticated',
      reason: 'access_denied',
      part: 'server',
    });

    expect(told.error.stack).not.toContain('v=123');
  });
});
