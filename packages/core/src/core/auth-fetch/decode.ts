// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { AttemptCtx, Outcome } from './types';

/** Fetch returns a complete body for a data URL even with a byte range. */
function inlineRange(buffer: ArrayBuffer, headers: Headers): ArrayBuffer {
  const header = headers.get('range');
  const range = header && /^bytes=(\d*)-(\d*)$/i.exec(header);

  if (!range || !(range[1] || range[2]))
    return buffer;

  if (!range[1])
    return buffer.slice(Math.max(0, buffer.byteLength - Number(range[2])));

  const end = range[2]
    ? Number(range[2]) + 1
    : buffer.byteLength;

  return buffer.slice(Number(range[1]), end);
}

export async function decodeBody<T>(
  response: Response,
  ctx: AttemptCtx<T>,
  request: Request,
): Promise<Outcome<T>> {
  if (ctx.responseType === 'arrayBuffer') {
    const bytes = await response.arrayBuffer();
    const buffer = response.status === 200 && request.url.startsWith('data:')
      ? inlineRange(bytes, request.headers)
      : bytes;

    return {
      kind: 'value',
      value: buffer as unknown as T, // ArrayBuffer proven by responseType branch; generic T can't be narrowed further.
    };
  }

  if (ctx.responseType === 'json') {
    try {
      const parsed = await response.json() as T;

      return {
        kind: 'value',
        value: parsed,
      };
    } catch (parseErr) {
      return {
        kind: 'throw',
        error: ctx.netErr('core:network/parse-failed', response.status, 'response body is not valid JSON', parseErr),
      };
    }
  }

  const text = await response.text();

  if (ctx.parser) {
    try {
      return {
        kind: 'value',
        value: ctx.parser(text),
      };
    } catch (parseErr) {
      return {
        kind: 'throw',
        error: ctx.netErr('core:network/parse-failed', response.status, 'response parser threw', parseErr),
      };
    }
  }

  return {
    kind: 'value',
    value: text as unknown as T, // string proven by text() branch; generic T can't be narrowed further.
  };
}
