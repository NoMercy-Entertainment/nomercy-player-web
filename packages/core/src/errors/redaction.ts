// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** Takes sign-in data out of what a failure says. Native has the same rules. */

const HIDDEN = '***';
const ADDRESS = /\b([a-z][a-z0-9+.-]*:\/\/)([^\s/?#"']*@)?([^\s?#"']*)(\?[^\s#"']*)?(#[^\s"']*)?/gi;
const HEADER_LINE = /\b(authorization|cookie|x-api-key|x-auth-token)(\s*[:=]\s*)(?!bearer\b|basic\b|\*)[^\s,;"']+/gi;
const BEARER = /\b(bearer|basic)\s+[\w.~+/=-]+/gi;
const SECRET_PAIR = /\b(access_token|refresh_token|token|api_key|apikey|password|secret|signature|sig)=[^\s&"']+/gi;
const SECRET_NAME = /^(?:authorization|proxy-authorization|(?:set-)?cookie|x-api-key|api[-_]?key|password|[\w-]*(?:token|secret))$/i;
const TELLS_A_FAILURE = /(?:error|warning|fatal|failed)$/i;

function hiddenParts(query: string | undefined, fragment: string | undefined): string {
  const asked = query
    ? `?${HIDDEN}`
    : '';
  const marked = fragment
    ? `#${HIDDEN}`
    : '';

  return asked + marked;
}

export function redactedText(text: string): string {
  return text
    .replace(ADDRESS, (_found, scheme: string, _user: string, place: string, query?: string, fragment?: string) => {
      return scheme + place + hiddenParts(query, fragment);
    })
    .replace(HEADER_LINE, `$1$2${HIDDEN}`)
    .replace(BEARER, `$1 ${HIDDEN}`)
    .replace(SECRET_PAIR, `$1=${HIDDEN}`);
}

/** A clean value comes back as itself. */
export function redacted<T>(value: T): T {
  return clean(value, new Map()) as T;
}

/** The payload of an event, cleaned when the event tells of a failure. The playlist item is the caller's own. */
export function redactedPayload<T>(event: string, data: T): T {
  if (!TELLS_A_FAILURE.test(event))
    return data;

  if (!isPlain(data))
    return redacted(data);

  const seen = new Map<unknown, unknown>();

  return rebuilt(data, (key, value) => {
    return key === 'item'
      ? value
      : clean(value, seen);
  }) as T;
}

function clean(value: unknown, seen: Map<unknown, unknown>): unknown {
  if (typeof value === 'string')
    return redactedText(value);

  if (typeof value !== 'object' || value === null)
    return value;

  if (seen.has(value))
    return seen.get(value);

  seen.set(value, value);
  const result = cleanObject(value, seen);

  seen.set(value, result);

  return result;
}

function cleanObject(value: object, seen: Map<unknown, unknown>): unknown {
  if (Array.isArray(value)) {
    const list = value.map((entry) => clean(entry, seen));

    return list.every((entry, index) => entry === value[index])
      ? value
      : list;
  }

  if (!isPlain(value))
    return cleanThrown(value);

  return rebuilt(value, (key, entry) => {
    return SECRET_NAME.test(key) && typeof entry === 'string'
      ? HIDDEN
      : clean(entry, seen);
  });
}

/** An error, a DOM exception or a server answer: copied only when it would tell a secret. */
function cleanThrown(value: object): unknown {
  if ('url' in value && typeof value.url === 'string' && 'headers' in value)
    return safeAnswer(value, value.url);

  if (!('message' in value) || typeof value.message !== 'string')
    return value;

  const stack = 'stack' in value && typeof value.stack === 'string'
    ? value.stack
    : '';

  if (redactedText(value.message) === value.message && redactedText(stack) === stack)
    return value;

  const copy = new Error(redactedText(value.message));

  copy.name = 'name' in value
    ? String(value.name)
    : 'Error';

  copy.stack = redactedText(stack);

  return copy;
}

function safeAnswer(answer: object, url: string): object {
  const status = 'status' in answer
    ? { status: answer.status }
    : {};

  return {
    url: redactedText(url),
    ...status,
  };
}

function rebuilt(value: object, change: (key: string, entry: unknown) => unknown): object {
  let changed = false;
  const entries = Object.entries(value).map(([key, entry]) => {
    const next = change(key, entry);

    changed ||= next !== entry;

    return [key, next] as const;
  });

  return changed
    ? Object.fromEntries(entries)
    : value;
}

function isPlain(value: unknown): value is object {
  if (typeof value !== 'object' || value === null)
    return false;

  const prototype: unknown = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
}
