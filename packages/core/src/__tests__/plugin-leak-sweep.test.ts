// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Per-plugin leak-harness sweep — every kit plugin gets `addPlugin → ready →
 * removePlugin` exercised; the listener-count delta must be ≤ 0 (no leaks).
 * The leak harness is mandatory for every plugin before merge.
 */

import type { Plugin } from '../index';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  composeMixins,
  playerCoreMethods,
} from '../index';
import { AudioGraphPlugin } from '../plugins/audio-graph';
import { CanvasPlugin } from '../plugins/canvas';

import { EmbedPlugin } from '../plugins/embed';
import { EqualizerPlugin } from '../plugins/equalizer/index';
import { KeyHandlerPlugin } from '../plugins/key-handler';
import { MediaSessionPlugin } from '../plugins/media-session';
import { MessagePlugin } from '../plugins/message';
import { MixerPlugin } from '../plugins/mixer';
import { SpectrumPlugin } from '../plugins/spectrum';
import { TabLeaderPlugin } from '../plugins/tab-leader';
import { VisualizationPlugin } from '../plugins/visualization';
import { assertNoListenerLeak } from '../testing/leak-harness';
import { MockPlayerBase } from './helpers/mock-player-base';

class MockPlayer extends MockPlayerBase {
  declare setup: (config: any) => this;
  declare ready: () => Promise<void>;
  declare dispose: () => Promise<void>;
  declare addPlugin: (PluginClass: any, opts?: any) => this;
  declare removePlugin: (PluginClass: any) => void;
  declare getPlugin: (PluginClass: any) => any;
}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

const PLUGINS: ReadonlyArray<{ name: string; ctor: typeof Plugin }> = [
  { name: 'audio-graph', ctor: AudioGraphPlugin as unknown as typeof Plugin },
  { name: 'canvas', ctor: CanvasPlugin as unknown as typeof Plugin },
  { name: 'embed', ctor: EmbedPlugin as unknown as typeof Plugin },
  { name: 'equalizer', ctor: EqualizerPlugin as unknown as typeof Plugin },
  { name: 'key-handler', ctor: KeyHandlerPlugin as unknown as typeof Plugin },
  { name: 'media-session', ctor: MediaSessionPlugin as unknown as typeof Plugin },
  { name: 'message', ctor: MessagePlugin as unknown as typeof Plugin },
  { name: 'mixer', ctor: MixerPlugin as unknown as typeof Plugin },
  { name: 'spectrum', ctor: SpectrumPlugin as unknown as typeof Plugin },
  { name: 'tab-leader', ctor: TabLeaderPlugin as unknown as typeof Plugin },
  { name: 'visualization', ctor: VisualizationPlugin as unknown as typeof Plugin },
];

/** happy-dom has no Web Audio: without this every audio plugin fails to install. */
function stubAudioContext(): void {
  const param = (): unknown => ({
    value: 0,
    setValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
  });
  const node = (): unknown => ({
    connect: vi.fn(),
    disconnect: vi.fn(),
    gain: param(),
    pan: param(),
    frequency: param(),
    Q: param(),
    fftSize: 2048,
    frequencyBinCount: 1024,
  });

  vi.stubGlobal('AudioContext', function AudioContext() {
    return {
      state: 'running',
      sampleRate: 48_000,
      currentTime: 0,
      destination: node(),
      createGain: node,
      createAnalyser: node,
      createStereoPanner: node,
      createBiquadFilter: node,
      createMediaElementSource: node,
      resume: vi.fn(async () => {}),
      close: vi.fn(async () => {}),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
  });
}

/** The plugin and everything it requires, dependencies first. */
function withDependencies(ctor: typeof Plugin): Array<typeof Plugin> {
  const required = (ctor.requires ?? []).flatMap((spec) => {
    const dependency = typeof spec === 'function'
      ? spec
      : spec.plugin;

    return withDependencies(dependency as unknown as typeof Plugin);
  });

  return [...new Set([...required, ctor])];
}

async function addWithDependencies(player: MockPlayer, ctor: typeof Plugin): Promise<void> {
  for (const dependency of withDependencies(ctor)) {
    player.addPlugin(dependency);
    await player.ready();
  }
}

describe('Kit plugin leak-harness sweep', () => {
  beforeEach(() => {
    MockPlayer._resetRegistry();
    stubAudioContext();
  });

  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  for (const { name, ctor } of PLUGINS) {
    it(`${name} plugin installs and leaves no listener behind after removal`, async () => {
      const div = document.createElement('div');

      div.id = `leak-${name}`;
      document.body.appendChild(div);

      const player = new MockPlayer(`leak-${name}`).setup({});

      await player.ready();

      let installed = false;

      const setup = async (): Promise<void> => {
        await addWithDependencies(player, ctor);
        installed = player.getPlugin(ctor) !== undefined;
      };

      const teardown = async (): Promise<void> => {
        for (const dependency of withDependencies(ctor).reverse()) {
          player.removePlugin(dependency);
        }
      };

      const result = await assertNoListenerLeak({
        subjectId: `kit:${name}`,
        player: player as any,
        setup,
        teardown,
      });

      expect(installed).toBe(true);
      expect(result.leaked).toBeLessThanOrEqual(0);
    });
  }
});

/**
 * Player-dispose path sweep. The suite above only exercises manual
 * `removePlugin()` teardown, which already empties `_plugins` before
 * `dispose()` would run — it can't catch a regression in the OTHER teardown
 * path (`player.dispose()` disposing every still-registered plugin). Listener
 * count isn't a usable signal here since `dispose()` ends with `off('all')`,
 * wiping every listener regardless of whether a plugin cleaned up correctly —
 * so this sweep spies on each plugin's `dispose()` directly.
 */
describe('Kit plugin leak-harness sweep — player.dispose() path', () => {
  beforeEach(() => {
    MockPlayer._resetRegistry();
    stubAudioContext();
  });

  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  for (const { name, ctor } of PLUGINS) {
    it(`${name} plugin's dispose() is invoked by player.dispose()`, async () => {
      const div = document.createElement('div');

      div.id = `dispose-sweep-${name}`;
      document.body.appendChild(div);

      const player = new MockPlayer(`dispose-sweep-${name}`).setup({});

      await player.ready();

      await addWithDependencies(player, ctor);

      const instance = player.getPlugin(ctor);

      expect(instance).toBeDefined();

      const disposeSpy = vi.spyOn(instance, 'dispose');

      await player.dispose();

      expect(disposeSpy).toHaveBeenCalledTimes(1);
    });
  }
});
