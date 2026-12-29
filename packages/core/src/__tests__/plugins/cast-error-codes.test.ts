// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** Each cast failure carries the code and reason the native library tells for the same failure. */

import type { CastError } from '../../plugins/cast-sender';
import type { Mounted } from '../helpers/cast-mount';
import { FakeCastSender } from '@nomercy-entertainment/test-support/cast-sender';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CAST_RECEIVER_NAMESPACE } from '../../plugins/cast-sender';
import { mount, settle } from '../helpers/cast-mount';

const WAIT = 30_000;

let sdk: FakeCastSender;

/** The `[code, reason, the code on the error]` of each failure told. */
function failures(events: Mounted['events']): Array<Array<string | undefined>> {
  return events
    .filter(([name]) => name === 'cast:error')
    .map(([, payload]) => {
      const { code, reason, error } = payload as {
        code?: string;
        reason?: string;
        error: CastError;
      };

      return [code, reason, error.code];
    });
}

function told(code: string, reason: string, errorCode: string = code): string[][] {
  return [[code, reason, errorCode]];
}

beforeEach(() => {
  vi.useFakeTimers();
  sdk = new FakeCastSender();
  sdk.install();
});

afterEach(() => {
  sdk.uninstall();
  vi.useRealTimers();
});

describe('cast-behavior 10: the picked TV is gone', () => {
  it('cast-behavior 10: a refused start has the launch-failed code and the SDK status', async () => {
    sdk.sessionAnswer = 'error';
    sdk.sessionError = 'receiver_unavailable';
    const { plugin, events } = await mount();

    await expect(plugin.connect()).rejects.toBe('receiver_unavailable');

    expect(failures(events)).toEqual(told('cast:receiver/launch-failed', 'cast-start-failed-receiver_unavailable'));
  });
});

describe('cast-behavior 11: the start answers never', () => {
  it('cast-behavior 11: a start with no answer has the launch-timeout code', async () => {
    sdk.sessionAnswer = 'held';
    const { plugin, events } = await mount();
    const outcome = plugin.connect().catch(() => 'failed');

    await vi.advanceTimersByTimeAsync(WAIT);
    await outcome;

    // The error stays the typed one an app may already match on.
    expect(failures(events))
      .toEqual(told('cast:receiver/launch-timeout', 'cast-start-timeout', 'core:policy/castStartTimeout'));
  });

  it('cast-behavior 7: a load with no answer has the no-ack code', async () => {
    sdk.loadAnswer = 'held';
    const { plugin, events } = await mount();

    await plugin.connect();
    await vi.advanceTimersByTimeAsync(WAIT);

    expect(failures(events)).toEqual(told('cast:receiver/no-ack', 'cast-load-no-answer'));
  });
});

describe('cast-behavior 15: what the receiver cannot play', () => {
  it('cast-behavior 15: a refused load has the refused code and the SDK status', async () => {
    sdk.loadAnswer = 'error';
    const { plugin, events } = await mount();

    await plugin.connect();
    await settle();

    expect(failures(events)).toEqual(told('cast:command/refused', 'cast-load-failed-load_media_failed'));
  });

  it('cast-behavior 15: the receiver\'s own report has the load-failed code and its reason', async () => {
    const { plugin, events } = await mount();

    await plugin.connect();
    await settle();

    sdk.session?.receive(CAST_RECEIVER_NAMESPACE, {
      type: 'error',
      reason: 'no-codec',
    });

    expect(failures(events)).toEqual(told('core:media/load-failed', 'no-codec'));
  });
});

describe('cast-behavior 18: a refused command or message', () => {
  it('cast-behavior 18: a volume the TV refuses is told', async () => {
    const { plugin, player, events } = await mount();

    await plugin.connect();
    await settle();

    sdk.volumeAnswer = 'error';
    player.emit('volume', { level: 40 });
    await settle();

    expect(failures(events)).toEqual(told('cast:command/refused', 'cast-command-failed-invalid_parameter'));
  });
});

describe('cast-behavior 29: the session is lost', () => {
  it('cast-behavior 29: a session that ends with an error tells why and disconnects', async () => {
    const { plugin, events } = await mount();

    await plugin.connect();
    await settle();
    sdk.endSession('channel_error');

    expect(failures(events)).toEqual(told('cast:session/lost', 'cast-session-lost-channel_error'));
    expect(events.map(([name]) => name)).toContain('cast:disconnected');
  });

  it('cast-behavior 29: a session that ends without an error tells no failure', async () => {
    const { plugin, events } = await mount();

    await plugin.connect();
    await settle();
    sdk.endSession();

    expect(failures(events)).toEqual([]);
  });
});

describe('cast-behavior 53: the sign-in function fails', () => {
  it('cast-behavior 53: it has the refresh-failed code', async () => {
    const { plugin, events } = await mount({}, { credentials: () => Promise.reject(new Error('down')) });

    await plugin.connect();
    await settle();

    expect(failures(events)[0]).toEqual(['core:auth/refresh-failed', 'credentials-unavailable', 'core:auth/refresh-failed']);
  });
});
