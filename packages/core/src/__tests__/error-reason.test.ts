// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { describe, expect, it } from 'vitest';
import { PlayerError } from '../errors';
import { reasonOfStatus } from '../errors/reason';

function reasonOf(code: string, context?: Record<string, unknown>): string | undefined {
  return new PlayerError({
    code,
    severity: 'error',
    scope: { kind: 'core' },
    ...(context
      ? { context }
      : {}),
  }).reason;
}

describe('the part of a player error', () => {
  it.each([
    ['network_unreachable', 'line'],
    ['server_error', 'server'],
    ['source_protected', 'container'],
    ['engine_failed', 'engine'],
    ['stopped_by_user', undefined],
  ] as const)('%s is a fault of %s', (reason, part) => {
    const error = new PlayerError({
      code: 'core:test/fault',
      severity: 'error',
      scope: { kind: 'core' },
      reason,
    });

    expect(error.part).toBe(part);
  });

  it('is the one that was given', () => {
    const error = new PlayerError({
      code: 'core:test/fault',
      severity: 'error',
      scope: { kind: 'core' },
      reason: 'measured_decode_error',
      part: 'sound_decoder',
    });

    expect(error.part).toBe('sound_decoder');
  });
});

describe('the reason of a player error', () => {
  it.each([
    [0, 'network_unreachable'],
    [401, 'access_denied'],
    [403, 'access_denied'],
    [404, 'source_missing'],
    [410, 'source_missing'],
    [418, 'unexplained_error'],
    [429, 'server_busy'],
    [500, 'server_error'],
    [503, 'server_error'],
  ] as const)('HTTP status %i is %s', (status, reason) => {
    expect(reasonOfStatus(status)).toBe(reason);
  });

  it.each([
    ['core:auth/forbidden', 'access_denied'],
    ['core:network/timeout', 'network_unreachable'],
    ['core:media/missing-url', 'source_missing'],
    ['core:stream/media-absent', 'source_missing'],
    ['core:stream/server-error', 'server_error'],
    ['core:network/rate-limited', 'server_busy'],
  ] as const)('code %s is %s', (code, reason) => {
    expect(reasonOf(code)).toBe(reason);
  });

  it('follows the status before the code', () => {
    expect(reasonOf('core:network/failed', { httpStatus: 404 })).toBe('source_missing');
  });

  it('is left out when nothing proves one', () => {
    expect(reasonOf('core:media/load-failed', { mediaErrorCode: 4 })).toBeUndefined();
  });

  it('is the one that was given', () => {
    const error = new PlayerError({
      code: 'core:auth/forbidden',
      severity: 'error',
      scope: { kind: 'core' },
      reason: 'source_protected',
    });

    expect(error.reason).toBe('source_protected');
  });
});
