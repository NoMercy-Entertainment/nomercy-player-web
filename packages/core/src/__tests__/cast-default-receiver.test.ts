// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * The library's default cast receiver: both cast paths (`transferTo('cast')`
 * in the core mixin and the cast-sender plugin) pick the same app id, and that
 * id is the library receiver, not Google's Default Media Receiver.
 */

import { describe, expect, it } from 'vitest';
import { castReceiverAppId, DEFAULT_CAST_RECEIVER_APP_ID } from '../core/mixins/cast';
import { DEFAULT_CAST_RECEIVER_APP_ID as PLUGIN_DEFAULT } from '../plugins/cast-sender';

describe('default cast receiver app id', () => {
  it('is the library receiver registered for nomercy-player-web', () => {
    expect(DEFAULT_CAST_RECEIVER_APP_ID).toBe('67363BCF');
  });

  it('is the same constant in the plugin and the core mixin', () => {
    expect(PLUGIN_DEFAULT).toBe(DEFAULT_CAST_RECEIVER_APP_ID);
  });

  it('is used when the config names no receiver', () => {
    expect(castReceiverAppId(undefined)).toBe('67363BCF');
    expect(castReceiverAppId({})).toBe('67363BCF');
  });

  it('gives way to a receiver the consumer names', () => {
    expect(castReceiverAppId({ receiverApplicationId: 'MY-APP-ID' })).toBe('MY-APP-ID');
  });
});
