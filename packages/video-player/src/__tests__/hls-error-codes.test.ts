import type * as HlsModule from 'hls.js';
import { createRequire } from 'node:module';
import { REASON_CODES } from '@nomercy-entertainment/nomercy-player-core';
import { describe, expect, it } from 'vitest';

import { definiteFailureCode, hlsErrorCode } from '../adapters/video-backend/source-outage';

// `require` passes by the test alias that puts a stub in place of hls.js.
const Hls = createRequire(import.meta.url)('hls.js') as typeof HlsModule.default;

const OURS = /^(?:core|video|music):/u;
const WORDS = [...Object.values(Hls.ErrorDetails), 'mediaElementError', 'a word a later hls.js adds'];
const STATUSES = [undefined, 0, 401, 403, 404, 410, 500, 502, 530];

describe('a code the app gets is never a word of the media library', () => {
  it('for every hls.js error, reason and status', () => {
    const raw = WORDS.flatMap((word) => [undefined, ...Object.values(REASON_CODES).flat()].flatMap((reason) => STATUSES
      .map((status) => `${word}|${reason ?? ''}|${status ?? ''}|${hlsErrorCode(word, reason, status)}`)
      .filter((row) => !OURS.test(row.slice(row.lastIndexOf('|') + 1)))));

    expect(raw).toEqual([]);
  });

  it('for every status that ends a load at once', () => {
    const codes = STATUSES.flatMap((status) => [true, false]
      .map((loading) => definiteFailureCode(status ?? 0, loading)))
      .filter((code) => code !== undefined);

    expect(codes.filter((code) => !OURS.test(code))).toEqual([]);
  });

  it('calls a refused viewer forbidden, also on the manifest', () => {
    expect(hlsErrorCode(Hls.ErrorDetails.MANIFEST_LOAD_ERROR, 'access_denied', 403)).toBe('core:auth/forbidden');
  });
});
