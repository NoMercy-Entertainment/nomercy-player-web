// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Chrome 92 (Cast receivers) has no Object.hasOwn. Registering a plugin with
 * static translations must still work there.
 */

import type { Translations } from '../types';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { composeMixins, playerCoreMethods, Plugin } from '../index';
import { MockPlayerBase } from './helpers/mock-player-base';

class MockPlayer extends MockPlayerBase {
  declare setup: (config: any) => this;
  declare ready: () => Promise<void>;
  declare addPlugin: (PluginClass: any) => this;
  declare t: (key: string) => string;
}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

class TranslatedPlugin extends Plugin {
  static override readonly id: string = 'no-hasown';
  static override readonly description: string = 'no hasOwn';
  static override readonly translations: Translations = {
    en: { 'plugin.no-hasown.label': 'LABEL-EN' },
  };
}

describe('plugin registration without Object.hasOwn', () => {
  const original = Object.hasOwn;

  beforeEach(() => {
    MockPlayer._resetRegistry();
    Reflect.deleteProperty(Object, 'hasOwn');
  });

  afterEach(() => {
    Object.defineProperty(Object, 'hasOwn', {
      value: original,
      configurable: true,
      writable: true,
    });

    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
  });

  it('registers a plugin with translations', async () => {
    const div = document.createElement('div');

    div.id = 'no-hasown';
    document.body.appendChild(div);

    const player = new MockPlayer('no-hasown').setup({});

    await player.ready();

    expect(Object.hasOwn).toBeUndefined();
    expect(() => player.addPlugin(TranslatedPlugin)).not.toThrow();
    expect(player.t('plugin.no-hasown.label')).toBe('LABEL-EN');
  });
});
