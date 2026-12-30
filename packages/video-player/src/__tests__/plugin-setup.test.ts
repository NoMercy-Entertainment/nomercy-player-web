import type {
  IPlayer,
  IRealtimeChannel,
  Severity,
  Translations,
} from '@nomercy-entertainment/nomercy-player-core';

import { Plugin } from '@nomercy-entertainment/nomercy-player-core';
import { fakeEngine, mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { expect, it, onTestFinished, vi } from 'vitest';

import { KeyHandlerPlugin, NMVideoPlayer } from '../index';

function screen() {
  const container = mount('plugins');
  const player = new NMVideoPlayer(container.id);
  const engine = fakeEngine(() => player.videoElement, false);

  onTestFinished(async () => {
    await player.dispose();
    engine.remove();
    container.remove();
    vi.useRealTimers();
  });

  return { player, engine };
}

class Channel implements IRealtimeChannel {
  readyState: IRealtimeChannel['readyState'] = 'connecting';

  close() {
    this.readyState = 'closed';
  }

  send() {}
  on() {}
  off() {}
}

// system-setup/failed-use-tears-down
it('closes the socket and removes listeners and timers when startup fails', async () => {
  const { player } = screen();
  const channel = new Channel();
  const events: string[] = [];
  const failure = new Error('Missing stream');

  class StreamPlugin extends Plugin {
    static override readonly id = 'stream-monitor';

    private readonly update = () => {
      events.push('update');
    };

    override use() {
      this.listen(document, 'visibilitychange', this.update);
      this.on('play', this.update);
      this.interval(this.update, 10);
      this.timeout(this.update, 20);
      this.websocket('ws://localhost/stream', { factory: () => channel });
      throw failure;
    }
  }

  player.setup({});
  await player.ready();
  vi.useFakeTimers();

  player.on('plugin:failed', ({ error }) =>
    events.push(error.message));

  player.addPlugin(StreamPlugin);
  document.dispatchEvent(new Event('visibilitychange'));
  player.emit('play', {});
  await vi.advanceTimersByTimeAsync(30);

  expect(events).toEqual([failure.message]);
  expect(channel.readyState).toBe('closed');
});

class ProbePlugin extends Plugin<IPlayer, object, { notice: string; result: number }> {
  static override readonly id = 'probe';

  override use() {
    this.emit('notice', 'Measuring');
    this.emit('result', 720);
  }

  publish(severity: Severity, cause: Error) {
    this.report({
      code: 'visualization:render/failed',
      severity,
      cause,
    });
  }
}

// system-setup/late-plugin-still-seen
it('delivers notices and probe results to controls opened before registration', async () => {
  const { player } = screen();
  const displayed: (string | number)[] = [];

  player.setup({});
  await player.ready();

  player.on(ProbePlugin, 'notice', (text) =>
    displayed.push(text));

  player.on(ProbePlugin, 'result', (height) =>
    displayed.push(height));

  player.addPlugin(ProbePlugin);

  expect(displayed).toEqual(['Measuring', 720]);
});

// system-setup/locales-bundled
it('loads built-in languages in request order without contacting a server', async () => {
  const { engine, player } = screen();
  const messages: string[] = [];

  player.setup({ language: 'en' });
  await player.ready();

  player.on('language', () =>
    messages.push(player.t('core.player.problem')));

  await Promise.all([player.language('nl'), player.language('en')]);

  expect(messages).toEqual(['De speler heeft een probleem.', 'The player has a problem.']);
  expect(engine.asked).toEqual([]);
});

// system-setup/plugin-failure-reaches-app
it('reports the plugin and original cause at every severity', async () => {
  const { player } = screen();
  const levels = ['info', 'warning', 'error', 'fatal'] as const;
  const reports: object[] = [];

  player.addPlugin(ProbePlugin);
  player.setup({});
  await player.ready();
  const probe = player.getPlugin(ProbePlugin);

  if (!probe)
    throw new Error('Probe was not installed');

  for (const level of levels) {
    player.on(level, ({ error, scope, severity }) => {
      reports.push({
        scope,
        severity,
        cause: error.cause,
      });
    });

    probe.publish(level, new Error(level));
  }

  expect(reports).toEqual(levels.map((severity) => ({
    scope: { kind: 'plugin', id: 'probe' },
    severity,
    cause: new Error(severity),
  })));
});

// system-setup/plugin-ids-and-names-match
it('resolves the keyboard plugin by class and documented ID with the same version', async () => {
  const { player } = screen();
  const installed: object[] = [];

  player.on('plugin:installed', (entry) =>
    installed.push(entry));

  player.addPlugin(KeyHandlerPlugin);
  player.setup({});
  await player.ready();
  const keyboard = player.getPlugin(KeyHandlerPlugin);

  expect(player.getPluginById('key-handler')).toBe(keyboard);
  expect(keyboard?.id).toBe(KeyHandlerPlugin.id);
  expect(keyboard?.state()).toMatchObject({ id: 'key-handler', version: '2.0.0' });
  expect(installed).toContainEqual({ id: 'key-handler', version: '2.0.0' });
});

// system-setup/replace-validates-first
it('keeps the working probe when its replacement lacks a dependency', async () => {
  class Replacement extends Plugin {
    static override readonly id = 'replacement';
    static override readonly replaces = ProbePlugin.id;
    static override readonly requires = [KeyHandlerPlugin];
  }

  const { player } = screen();

  player.addPlugin(ProbePlugin);
  player.setup({});
  await player.ready();
  const current = player.getPlugin(ProbePlugin);

  expect(current?.enabled()).toBe(true);
  expect(() => player.addPlugin(Replacement)).toThrow(/missing-dep/);
  expect(player.getPlugin(ProbePlugin)).toBe(current);
  expect(current?.enabled()).toBe(true);
});

class Labels extends Plugin {
  static override readonly id = 'labels';
  static override readonly translations: Translations = {
    en: { 'plugin.labels.open': 'Open' },
  };
}

class Controls extends Labels {
  static override readonly translations: Translations = {
    en: { 'plugin.labels.close': 'Close' },
  };

  protected override loadTranslations(language: string) {
    return Promise.resolve({ language });
  }
}

// system-setup/translations-per-class
it('combines inherited, local and lazy labels for the same language', async () => {
  const { player } = screen();

  player.addPlugin(Controls);
  player.setup({ language: 'en' });
  await player.ready();

  expect(player.t('plugin.labels.open')).toBe('Open');
  expect(player.t('plugin.labels.close')).toBe('Close');
  expect(player.t('plugin.labels.language')).toBe('en');
});
