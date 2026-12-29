// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** Casting for another app: its own TV app, its own sign-in data, nothing of ours. */

import type { CastConfig, CastCredentials } from '../../types';
import { FakeCastSender } from '@nomercy-entertainment/test-support/cast-sender';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CAST_RECEIVER_NAMESPACE } from '../../plugins/cast-sender';
import { captureConsole, FIRST, mount, printable, SECOND, settle, transferToCast } from '../helpers/cast-mount';

const OWN_NAMESPACE = 'urn:x-cast:com.example.app';
const TOKEN = 'secret-token-1';

let sdk: FakeCastSender;

function signIn(): () => CastCredentials {
  let turn = 0;

  return () => ({
    credentials: `secret-token-${++turn}`,
    credentialsType: 'bearer',
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  sdk = new FakeCastSender();
  sdk.install();
});

afterEach(() => {
  sdk.uninstall();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('cast-behavior 52: the app\'s own TV app', () => {
  it('cast-behavior 52: the plugin asks for the Android TV app when the config says so', async () => {
    await mount({}, { androidReceiverCompatible: true });

    expect(sdk.options.at(-1)).toMatchObject({ androidReceiverCompatible: true });
  });

  it('cast-behavior 52: transferTo asks for the Android TV app when the config says so', async () => {
    await transferToCast({ androidReceiverCompatible: true });

    expect(sdk.options.at(-1)).toMatchObject({ androidReceiverCompatible: true });
  });

  it('cast-behavior 52: the web receiver stays the default', async () => {
    await mount();

    expect(sdk.options.at(-1)).toMatchObject({ androidReceiverCompatible: false });
  });

  it('cast-behavior 52: transferTo keeps the receiver id the plugin was given', async () => {
    await mount({ chromecastAppId: 'AABBCCDD' });

    await transferToCast();

    expect(sdk.options.at(-1)).toMatchObject({ receiverApplicationId: 'AABBCCDD' });
  });

  it('cast-behavior 52: the plugin takes the join policy from the same config', async () => {
    await mount({}, { autoJoinPolicy: 'tab-and-origin-scoped' });

    expect(sdk.options.at(-1)).toMatchObject({ autoJoinPolicy: 'tab_and_origin_scoped' });
  });
});

describe('cast-behavior 53: sign-in data', () => {
  it('cast-behavior 53: connect sets the launch credentials after the options and before the picker', async () => {
    const { plugin } = await mount({}, { credentials: signIn() });

    sdk.calls.length = 0;
    await plugin.connect();

    expect(sdk.calls).toEqual(['setOptions', 'setLaunchCredentialsData', 'requestSession']);
  });

  it('cast-behavior 53: transferTo sets the launch credentials', async () => {
    await transferToCast({ credentials: signIn() });

    expect(sdk.launchCredentials).toMatchObject([{
      credentials: TOKEN,
      credentialsType: 'bearer',
    }]);
  });

  it('cast-behavior 53: every load carries fresh credentials', async () => {
    const { plugin, play } = await mount({}, { credentials: signIn() });

    await plugin.connect();
    await settle();
    play(SECOND);
    await settle();

    expect(sdk.loads.map((load) => load.credentials)).toEqual(['secret-token-2', 'secret-token-3']);
  });

  it('cast-behavior 53: the receiver asks again and gets new credentials', async () => {
    const { plugin } = await mount({}, { credentials: signIn() });

    await plugin.connect();
    await settle();
    sdk.session?.receive(CAST_RECEIVER_NAMESPACE, { type: 'credentials' });
    await settle();

    expect(sdk.sent).toEqual([{
      namespace: CAST_RECEIVER_NAMESPACE,
      message: {
        type: 'credentials',
        credentials: 'secret-token-3',
        credentialsType: 'bearer',
      },
    }]);
  });

  it('cast-behavior 53: a receiver that asks twice at once gets one answer', async () => {
    const credentials = vi.fn(signIn());
    const { plugin } = await mount({}, { credentials });

    await plugin.connect();
    await settle();
    sdk.session?.receive(CAST_RECEIVER_NAMESPACE, { type: 'credentials' });
    sdk.session?.receive(CAST_RECEIVER_NAMESPACE, { type: 'credentials' });
    await settle();

    expect(sdk.sent).toHaveLength(1);
  });

  it('cast-behavior 53: the address and the custom data never carry the credentials', async () => {
    const { plugin, play } = await mount({}, { credentials: signIn() });

    await plugin.connect();
    await settle();

    play({
      ...SECOND,
      backdrop: 'https://images.example.com/back.jpg',
    });

    await settle();

    expect(printable(sdk.loads.map((load) => load.media))).not.toContain('secret-token');
  });

  it.each([
    ['cast-behavior 53: a failing sign-in function never shows the token', (): CastCredentials => {
      throw new Error(`refresh failed for ${TOKEN}`);
    }],
    ['cast-behavior 53: a rejected sign-in function never shows the token', (): Promise<CastCredentials> =>
      Promise.reject(new Error(`refresh failed for ${TOKEN}`))],
  ])('%s', async (_name, credentials) => {
    const logged = captureConsole();
    const { plugin, events } = await mount({}, { credentials });

    await plugin.connect();
    await settle();

    expect(`${printable(events)} ${logged()}`).not.toContain(TOKEN);
  });

  it('cast-behavior 53: without sign-in data the cast goes on and says why', async () => {
    const { plugin, events } = await mount({}, {
      credentials: () => {
        throw new Error('no session');
      },
    });

    await plugin.connect();
    await settle();

    expect(events).toContainEqual(['cast:error', expect.objectContaining({ reason: 'credentials-unavailable' })]);
  });

  it('cast-behavior 53: a sign-in function that never answers does not block the cast', async () => {
    const { plugin } = await mount({}, { credentials: () => new Promise<CastCredentials>(() => {}) });

    void plugin.connect();
    await vi.advanceTimersByTimeAsync(5000);

    expect(sdk.calls).toContain('requestSession');
  });

  it('cast-behavior 53: a load error that repeats the token is not passed on', async () => {
    const { plugin, events } = await mount({}, { credentials: () => ({ credentials: TOKEN }) });

    sdk.loadAnswer = 'error';
    sdk.loadError = new Error(`bad request ${TOKEN}`);
    await plugin.connect();
    await settle();

    expect(printable(events)).not.toContain(TOKEN);
  });

  it('cast-behavior 53: an app without sign-in data sets none', async () => {
    const { plugin } = await mount({}, { credentials: () => undefined });

    await plugin.connect();
    await settle();

    expect(sdk.launchCredentials).toEqual([]);
  });
});

describe('cast-behavior 54 and 56: two apps side by side', () => {
  const own: CastConfig = {
    receiverApplicationId: 'AABBCCDD',
    credentials: () => ({ credentials: TOKEN }),
  };

  it('cast-behavior 54: a message on another app\'s channel changes nothing', async () => {
    const { plugin, events } = await mount({ customReceiverNamespace: OWN_NAMESPACE }, own);

    await plugin.connect();
    await settle();
    events.length = 0;
    sdk.session?.receive(CAST_RECEIVER_NAMESPACE, { type: 'credentials' });

    sdk.session?.receive(CAST_RECEIVER_NAMESPACE, {
      type: 'error',
      reason: 'x',
    });

    await settle();

    expect([...sdk.sent, ...events]).toEqual([]);
  });

  it.each([
    { renew: true },
    {
      type: 'navigate',
      route: '/home',
    },
    {
      ack: true,
      device_id: 'device-1',
    },
    { type: 'token' },
    null,
    42,
  ])('cast-behavior 56: the unknown message %j changes nothing', async (message) => {
    const { plugin, events } = await mount({}, own);

    await plugin.connect();
    await settle();
    events.length = 0;
    sdk.session?.receive(CAST_RECEIVER_NAMESPACE, message);
    await settle();

    expect([...sdk.sent, ...events]).toEqual([]);
  });
});

describe('cast-behavior 55: nothing of ours set', () => {
  it('cast-behavior 55: Google\'s default receiver gets a plain address and nothing more', async () => {
    const { plugin } = await mount({}, { receiverApplicationId: 'CC1AD845' });

    await plugin.connect();
    await settle();

    expect(sdk.loads[0]?.media).toEqual({
      contentId: FIRST.url,
      contentType: 'application/octet-stream',
      metadata: { title: 'First' },
      streamType: 'BUFFERED',
    });
  });

  it('cast-behavior 55: no name of ours is sent', async () => {
    const { plugin, play } = await mount({}, { receiverApplicationId: 'CC1AD845' });

    await plugin.connect();
    await settle();
    play(SECOND);
    await settle();

    expect(printable([sdk.options, sdk.loads, sdk.sent]).toLowerCase()).not.toContain('nomercy');
  });
});
