// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** How a cast session behaves when the answers are late, doubled, missing or out of order. */

import type { CastLaunch, CastRemoteChange, CastRemoteSession } from '../../plugins/cast-sender';
import { FakeCastSender, FakeMediaSession } from '@nomercy-entertainment/test-support/cast-sender';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CAST_RECEIVER_NAMESPACE, CastSenderPlugin } from '../../plugins/cast-sender';
import { PlayState } from '../../types';
import { FIRST, mount, SECOND, settle, transferToCast } from '../helpers/cast-mount';

const WAIT = 30_000;

function television(deviceName: string) {
  const loads: CastLaunch[] = [];
  let stopped = false;
  let paused = false;

  const session = {
    deviceName,
    getVolume: () => 0.25,
    currentTime: () => 0,
    duration: () => 180,
    isPaused: () => paused,
    playsCurrentItem: async () => false,
    play: () => { paused = false; },
    pause: () => { paused = true; },
    seek: vi.fn(),
    onChange: () => vi.fn(),
    stop: () => { stopped = true; },
    loadMedia: async (load: CastLaunch) => { loads.push(load); },
  };

  return {
    loads,
    stopped: () => stopped,
    open: async () => session,
  };
}

const sender = {
  userId: 'viewer',
  senderId: 'phone',
};

it.each(['sleeping', 'off', 'stopped', 'awake', 'foreground'])('N131 N169 N584 wakes %s before load', async (state) => {
  const { plugin } = await mount({ sender, serverId: 'allowed' });
  const target = television('TV');
  const attempts = ['awake', 'foreground'].includes(state)
    ? 1
    : 2;
  let count = 0;

  const wake = async () => {
    expect(target.loads).toEqual([]);
    count++;

    return count === attempts;
  };

  await plugin.connectTo({ ...target, wake });
  expect(count).toBe(attempts);

  expect(target.loads).toMatchObject([{
    media: { contentId: FIRST.url },
    customData: { server_id: 'allowed' },
  }]);
});

it('N131 an unanswered wake has a deadline and cannot start playback later', async () => {
  const { plugin, events } = await mount({ sender });
  const target = television('TV');
  const wake = () => new Promise<boolean>(() => {});
  const pending = plugin.connectTo({ ...target, wake });

  await vi.advanceTimersByTimeAsync(6000);
  await pending;
  expect(events).toContainEqual(['cast:error', expect.objectContaining({ reason: 'cast-wake-timeout' })]);
  expect(target.loads).toEqual([]);
});

it.each([
  { ...sender, userId: 'second' },
  { ...sender, senderId: 'tablet' },
])('N162 N163 only the last target opens while another sender keeps playing %o', async (identity) => {
  const first = await mount({ sender });
  const same = await mount({ sender: { ...sender } });
  const other = await mount({ sender: identity });
  const early = television('Early');
  const last = television('Last');
  const independent = television('Other');
  let answer = (): void => {};
  const waiting = new Promise<boolean>((resolve) => { answer = () => resolve(true); });

  const pending = first.plugin.connectTo({ ...early, wake: () => waiting });

  await other.plugin.connectTo(independent);
  await same.plugin.connectTo(last);
  answer();
  await pending;
  expect(early.loads).toEqual([]);
  expect(last.loads).toHaveLength(1);
  expect(independent.loads).toHaveLength(1);
  same.plugin.disconnect();
  expect(last.stopped()).toBe(true);
  expect(independent.stopped()).toBe(false);
  expect(other.plugin.deviceName()).toBe('Other');
  other.plugin.disconnect();
});

it('N162 the last tap wins when the earlier open answers after the second', async () => {
  const { plugin } = await mount({ sender });
  const early = television('Early');
  const last = television('Last');
  let answer = (): void => {};
  const waiting = new Promise<void>((resolve) => { answer = resolve; });

  const pending = plugin.connectTo({
    open: async () => {
      await waiting;

      return early.open();
    },
  });

  await settle();
  await plugin.connectTo(last);
  answer();
  await pending;
  expect(early.stopped()).toBe(true);
  expect(early.loads).toEqual([]);
  expect(last.loads).toHaveLength(1);
  expect(plugin.deviceName()).toBe('Last');
  plugin.disconnect();
});

it('N163 a direct remote never forwards volume or stop to another SDK session', async () => {
  const { plugin, player } = await mount({ sender });
  const target = television('Direct');

  await plugin.connectTo(target);
  sdk.startSession('Other');
  player.emit('volume', { level: 25 });
  player.emit('stop', {});
  expect(sdk.volumes).toEqual([]);
  expect(sdk.commands).toEqual([]);
  expect(target.stopped()).toBe(true);
});

it('N056 N397 a local launch stays on the pre-screen and a connected launch skips it', async () => {
  const { plugin } = await mount();

  expect(plugin.entryPolicy()).toBe('pre-screen');
  await expect(plugin.playOnReceiver()).resolves.toBe(false);
  expect(sdk.loads).toEqual([]);
  await plugin.connect();
  await settle();
  expect(plugin.entryPolicy()).toBe('play');
  plugin.disconnect();
  expect(plugin.entryPolicy()).toBe('pre-screen');
});

it('N163 a stale direct remote cannot control the next target', async () => {
  const { plugin } = await mount({ sender });
  const early = television('Earlier');
  const last = television('Later');

  await plugin.connectTo(early);
  const stale = plugin.remoteControl();

  await plugin.connectTo(last);
  stale?.pause();
  expect((await early.open()).isPaused()).toBe(false);
  expect((await last.open()).isPaused()).toBe(false);
  plugin.disconnect();
});

let sdk: FakeCastSender;

/** A sender that routes playback to the receiver, as the video and music plugins do. */
class RoutedSender extends CastSenderPlugin {
  remote: CastRemoteSession | null = null;
  readonly changes: CastRemoteChange[] = [];
  handedBack = 0;

  protected override routesPlayback(): boolean {
    return true;
  }

  protected override async attachRemote(remote: CastRemoteSession): Promise<void> {
    this.remote = remote;
    remote.onChange((change) => { this.changes.push(change); });

    if (!await remote.playsCurrentItem()) {
      await remote.loadCurrentItem({
        startTime: 0,
        autoplay: true,
      });
    }
  }

  protected override detachRemote(): void {
    this.handedBack++;
  }
}

function idOf(index: number): string {
  return sdk.loads[index]?.media.contentId ?? '';
}

function finish(): void {
  if (sdk.session) {
    sdk.session.mediaSession = { idleReason: 'FINISHED' };
  }

  sdk.report('playerStateChanged', { playerState: 'IDLE' });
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

describe('cast-behavior 1: a receiver that is not ready yet', () => {
  it('N108 N158 N160 keeps the named remote across a gap and dismisses on exit', async () => {
    const { plugin } = await mount({ sender });

    await plugin.connect();
    await settle();
    expect(sdk.loads[0]?.media.metadata).toMatchObject({ deviceName: 'Test TV' });
    sdk.report('isPausedChanged', { isPaused: false });
    plugin.remoteControl()?.pause();
    expect(sdk.remote.isPaused).toBe(true);
    sdk.report('isMediaLoadedChanged', { isMediaLoaded: false });
    expect(plugin.remoteControl()?.deviceName).toBe('Test TV');
    sdk.session?.receive(CAST_RECEIVER_NAMESPACE, { type: 'exit' });
    expect(plugin.remoteControl()).toBeNull();
    expect(plugin.deviceName()).toBeNull();
  });

  it('N159 removes repeated track ids but keeps two variants of one language', async () => {
    const { plugin } = await mount();
    const ids: number[][] = [];

    plugin.observeSettings((settings) => {
      if (settings.tracks) {
        ids.push(settings.tracks.map((track) => track.id));
      }
    });

    const media = new FakeMediaSession([1, 1, 2, 3, 3, 4].map((trackId) => ({
      trackId,
      type: trackId < 3
        ? 'AUDIO'
        : 'TEXT',
      language: 'nl',
      name: `Variant ${trackId}`,
    })));

    sdk.startSession().mediaSession = media;
    await settle();
    sdk.report('volumeLevelChanged');
    expect(ids.pop()).toEqual([1, 2, 3, 4]);
  });

  it('N070 N133 N161 sends the whole queue, server and audio through the SDK', async () => {
    const { player, plugin, play } = await mount({ serverId: 'allowed' });
    const third = { id: 3, url: 'https://example.com/third.mp4' };
    const audio = {
      id: 'alternate',
      language: 'nl',
      label: 'Surround',
      codec: 'aac',
    };

    player.queue([FIRST, SECOND, third]);
    play(SECOND);

    Reflect.set(player, 'audioTrack', () => ({
      index: 1,
      track: audio,
    }));

    await plugin.connect();
    await settle();

    expect(sdk.loads[0]).toMatchObject({
      customData: { server_id: 'allowed', audio },
      queueData: {
        startIndex: 1,
        items: [FIRST, SECOND, third].map((item) => ({ media: { contentId: item.url } })),
      },
    });
  });

  it('N056 N205 N397 reuses the active session on another entry without reopening the picker', async () => {
    const { plugin, play } = await mount();

    await plugin.connect();
    await settle();
    play(SECOND);
    await plugin.connect();
    await settle();
    expect(sdk.calls.filter((call) => call === 'requestSession')).toHaveLength(1);
    expect(sdk.loads.map((load) => load.media.contentId)).toEqual([FIRST.url, SECOND.url]);
  });

  it('cast-behavior 1: a slow first load is sent once and ends without an error', async () => {
    sdk.loadAnswer = 'held';
    const { plugin, events } = await mount();

    await plugin.connect();
    await settle();
    await vi.advanceTimersByTimeAsync(20_000);
    sdk.heldLoads[0]?.resolve();
    await vi.advanceTimersByTimeAsync(WAIT);

    expect(sdk.loads).toHaveLength(1);
    expect(events.filter(([name]) => name === 'cast:error')).toEqual([]);
  });
});

describe('cast-behavior 3: the receiver plays something else', () => {
  it('cast-behavior 3: a cast the user starts puts the sender\'s item on the TV', async () => {
    sdk.remote.isMediaLoaded = true;
    sdk.remote.mediaInfo = { contentId: SECOND.url };
    const { plugin } = await mount();

    await plugin.connect();
    await settle();

    expect(sdk.loads).toHaveLength(1);
    expect(idOf(0)).toContain('first.mp4');
  });
});

describe('cast-behavior 35: the clocks differ by minutes', () => {
  it('cast-behavior 35: the load carries media seconds, the same whatever the clock says', async () => {
    const first = await mount();

    void first.player.time(30);
    vi.setSystemTime(new Date('2026-01-01T10:00:00Z'));
    await first.plugin.connect();
    await settle();
    first.plugin.disconnect();

    vi.setSystemTime(new Date('2026-01-01T10:07:00Z'));
    await first.plugin.connect();
    await settle();

    expect(sdk.loads).toHaveLength(2);
    expect(sdk.loads[1]).toEqual(sdk.loads[0]);
    expect(sdk.loads[0]?.currentTime).toBe(30);
  });
});

describe('cast-behavior 8: the user taps cast twice', () => {
  it('cast-behavior 8: two taps open one picker', async () => {
    sdk.sessionAnswer = 'held';
    const { plugin } = await mount();

    const first = plugin.connect();
    const second = plugin.connect();

    await settle();
    sdk.heldSessions[0]?.resolve();
    await Promise.all([first, second]);
    await settle();

    expect(sdk.calls.filter((call) => call === 'requestSession')).toHaveLength(1);
    expect(sdk.loads).toHaveLength(1);
  });

  it('cast-behavior 8: a tap on both ways to cast opens one picker', async () => {
    sdk.sessionAnswer = 'held';
    const { plugin } = await mount();

    const first = plugin.connect();
    const second = transferToCast();

    await settle();
    sdk.heldSessions[0]?.resolve();
    await Promise.all([first, second]);

    expect(sdk.calls.filter((call) => call === 'requestSession')).toHaveLength(1);
  });
});

describe('cast-behavior 9: the user closes the picker', () => {
  it('cast-behavior 9: a closed picker leaves no session and the next tap works', async () => {
    sdk.sessionAnswer = 'held';
    const { plugin } = await mount();
    const first = plugin.connect().catch((error: unknown) => error);

    await settle();
    sdk.heldSessions[0]?.reject('cancel');

    expect(await first).toBe('cancel');
    expect(plugin.isConnected()).toBe(false);

    sdk.sessionAnswer = 'now';
    await plugin.connect();

    expect(plugin.isConnected()).toBe(true);
  });
});

describe('cast-behavior 10: the picked TV is gone', () => {
  it('cast-behavior 10: a gone TV ends with an error and the next tap works', async () => {
    sdk.sessionAnswer = 'error';
    sdk.sessionError = 'receiver_unavailable';
    const { plugin, events } = await mount();

    await expect(plugin.connect()).rejects.toBe('receiver_unavailable');
    expect(events.map(([name]) => name)).toContain('cast:error');

    sdk.sessionAnswer = 'now';
    await plugin.connect();

    expect(plugin.isConnected()).toBe(true);
  });
});

describe('cast-behavior 11: the start answers late or never', () => {
  it('cast-behavior 11: a start with no answer ends with an error after 30 seconds', async () => {
    sdk.sessionAnswer = 'held';
    const { plugin, events } = await mount();
    const outcome = plugin.connect().then(() => 'connected', () => 'failed');

    await vi.advanceTimersByTimeAsync(WAIT);

    expect(await Promise.race([outcome, Promise.resolve('waiting')])).toBe('failed');
    expect(events.map(([name]) => name)).toContain('cast:error');
    expect(plugin.isConnected()).toBe(false);
  });

  it('cast-behavior 11: a session that answers after the wait is ended and changes nothing', async () => {
    sdk.sessionAnswer = 'held';
    const { plugin, events } = await mount();
    const outcome = plugin.connect().catch(() => 'failed');

    await vi.advanceTimersByTimeAsync(WAIT);
    await outcome;
    sdk.heldSessions[0]?.resolve();
    await settle();

    expect(plugin.isConnected()).toBe(false);
    expect(sdk.loads).toEqual([]);
    expect(sdk.endedByApp).toBe(1);
    expect(events.map(([name]) => name)).not.toContain('cast:connected');
  });

  it('cast-behavior 11: transferTo ends after 30 seconds too', async () => {
    sdk.sessionAnswer = 'held';
    const outcome = transferToCast().then(() => 'connected', () => 'failed');

    await vi.advanceTimersByTimeAsync(WAIT);

    expect(await Promise.race([outcome, Promise.resolve('waiting')])).toBe('failed');
  });

  it('cast-behavior 7: a load on a sleeping TV that never answers ends with an error', async () => {
    sdk.loadAnswer = 'held';
    const { plugin, events } = await mount();

    await plugin.connect();
    await vi.advanceTimersByTimeAsync(WAIT);

    expect(events.map(([name]) => name)).toContain('cast:error');
  });
});

describe('cast-behavior 13: a cast while the sender is paused', () => {
  it('cast-behavior 13: a paused player starts the TV paused at its position', async () => {
    const { plugin, player } = await mount();

    Reflect.set(player, 'playState', () => PlayState.PAUSED);
    void player.time(90);
    await plugin.connect();
    await settle();

    expect(sdk.loads[0]).toMatchObject({
      autoplay: false,
      currentTime: 90,
    });
  });

  it('cast-behavior 13: a cast before the first frame plays from the start', async () => {
    const { plugin } = await mount();

    await plugin.connect();
    await settle();

    expect(sdk.loads[0]?.autoplay).toBeUndefined();
    expect(sdk.loads[0]?.currentTime).toBeUndefined();
  });
});

describe('cast-behavior 14: a cast right after a stop', () => {
  it('cast-behavior 14: the next cast loads once and listens once', async () => {
    const { plugin } = await mount();

    await plugin.connect();
    await settle();
    const listening = sdk.remoteListenerCount;

    plugin.disconnect();
    await plugin.connect();
    await settle();

    expect(sdk.loads).toHaveLength(2);
    expect(sdk.remoteListenerCount).toBe(listening);
    expect(sdk.session?.listeners).toHaveLength(1);
  });
});

describe('cast-behavior 15: an item the receiver cannot play', () => {
  it('cast-behavior 15: a refused load reports it and the next item still loads', async () => {
    sdk.loadAnswer = 'error';
    const { plugin, events, play } = await mount();

    await plugin.connect();
    await settle();

    expect(events.map(([name]) => name)).toContain('cast:error');
    expect(plugin.isConnected()).toBe(true);

    sdk.loadAnswer = 'now';
    play(SECOND);
    await settle();

    expect(idOf(1)).toContain('second.mp4');
  });
});

describe('cast-behavior 16: both sides press at once', () => {
  it('cast-behavior 16: a pause on the TV reaches the player and is not sent back', async () => {
    const { plugin, player } = await mount();
    const heard: unknown[] = [];

    player.on('pause', (data) => { heard.push(data); });
    await plugin.connect();
    await settle();

    sdk.report('isPausedChanged', { isPaused: true });
    sdk.report('isPausedChanged');
    player.emit('pause', {});

    expect(heard[0]).toMatchObject({ source: 'cast' });
    expect(sdk.commands).toEqual([]);
  });
});

describe('cast-behavior 17: many seeks', () => {
  it('cast-behavior 17: ten seeks end on the last one', async () => {
    const { plugin, player } = await mount();

    await plugin.connect();
    await settle();

    for (let second = 1; second <= 10; second++) {
      player.emit('seek', { time: second * 10 });
    }

    expect(sdk.commands.at(-1)).toBe('seek 100');
  });

  it('cast-behavior 17: a seek past the end stops at the end', async () => {
    const { plugin, player } = await mount();

    Reflect.set(player, 'duration', () => 600);
    await plugin.connect();
    await settle();
    player.emit('seek', { time: 900 });

    expect(sdk.commands.at(-1)).toBe('seek 600');
  });

  it('cast-behavior 17: a seek while the item loads is applied after the load', async () => {
    sdk.loadAnswer = 'held';
    const { plugin, player } = await mount();

    await plugin.connect();
    await settle();
    player.emit('seek', { time: 45 });

    expect(sdk.commands).toEqual([]);

    sdk.heldLoads[0]?.resolve();
    await settle();

    expect(sdk.commands).toEqual(['seek 45']);
  });
});

describe('cast-behavior 18: volume and mute from both sides', () => {
  it('cast-behavior 18: a mute on the TV reaches the player and is not sent back', async () => {
    const { plugin, player } = await mount();
    const heard: unknown[] = [];

    player.on('mute', (data) => { heard.push(data); });
    await plugin.connect();
    sdk.report('isMutedChanged', { isMuted: true });

    expect(heard).toEqual([{ muted: true }]);
    expect(sdk.commands).not.toContain('muteOrUnmute');
  });

  it('cast-behavior 18: the last volume the TV reports wins and is not sent back', async () => {
    const { plugin, player } = await mount();
    const heard: unknown[] = [];

    player.on('volume', (data) => { heard.push(data); });
    await plugin.connect();
    sdk.report('volumeLevelChanged', { volumeLevel: 0.8 });
    sdk.report('volumeLevelChanged', { volumeLevel: 0.3 });

    expect(heard.at(-1)).toEqual({ level: 30 });
    expect(sdk.volumes).toEqual([]);
  });
});

describe('cast-behavior 20: the queue', () => {
  it('cast-behavior 20: a slow item that is passed by never reaches the TV', async () => {
    const release: Array<() => void> = [];
    const { plugin, play } = await mount();

    Reflect.set(plugin, 'buildMetadata', (item: { id: number }) =>
      item.id === FIRST.id
        ? new Promise<object>((resolve) => { release.push(() => resolve({})); })
        : Promise.resolve({}));

    await plugin.connect();
    await settle();
    play(SECOND);
    await settle();
    release.forEach((open) => open());
    await settle();

    expect(sdk.loads.map((_load, index) => idOf(index))).toEqual([SECOND.url]);
  });

  async function transferThenPlayNext(item: typeof FIRST): Promise<string[]> {
    const { plugin, play } = await mount();

    play(item);
    await plugin.connect();
    await settle();
    play(SECOND);
    await settle();

    return sdk.loads.map((load) => load.media.contentId);
  }

  // casting/blob-source
  it('keeps a browser blob address off the receiver', async () => {
    const url = 'blob:https://example.com/00000000-0000-4000-8000-000000000001';
    const sent = await transferThenPlayNext({ ...FIRST, url });

    expect(sent).toEqual([SECOND.url]);
  });

  // casting/protected-receiver
  it('keeps protected media off the default receiver without a license provider', async () => {
    const protectedItem = { ...FIRST, drm: { keySystem: 'com.widevine.alpha' } };
    const sent = await transferThenPlayNext(protectedItem);

    expect(sent).toEqual([SECOND.url]);
  });

  it('cast-behavior 20: an empty queue loads nothing', async () => {
    const { plugin, play, events } = await mount();

    await plugin.connect();
    await settle();
    play(undefined);
    await settle();

    expect(sdk.loads).toHaveLength(1);
    expect(events.map(([name]) => name)).not.toContain('cast:error');
  });

  it('cast-behavior 20: a long queue sends one load for each item', async () => {
    const { plugin, play } = await mount();

    await plugin.connect();
    await settle();

    for (let id = 3; id <= 2002; id++) {
      play({
        id,
        url: `https://media.example.com/${id}.mp4`,
      });

      await settle();
    }

    expect(sdk.loads).toHaveLength(2001);
    expect(idOf(2000)).toContain('/2002.mp4');
  });
});

describe('cast-behavior 22: the clock of the sender', () => {
  it('cast-behavior 22: the clock does not jump to zero while the TV loads', async () => {
    const { plugin, player } = await mount();
    const times: unknown[] = [];

    player.on('time', (data) => { times.push(data); });
    await plugin.connect();
    await settle();

    sdk.report('currentTimeChanged', {
      isMediaLoaded: false,
      currentTime: 0,
    });

    sdk.report('currentTimeChanged', {
      isMediaLoaded: true,
      currentTime: 120,
    });

    expect(times).toEqual([{
      time: 120,
      source: 'cast',
    }]);
  });
});

describe('cast-behavior 24: a second sender', () => {
  it('cast-behavior 24: joining a running cast loads nothing over it', async () => {
    sdk.resumeSession({
      isMediaLoaded: true,
      mediaInfo: { contentId: SECOND.url },
    });

    const { events } = await mount();

    await settle();

    expect(sdk.loads).toEqual([]);
    expect(events).toContainEqual(['cast:media-changed', { contentId: SECOND.url }]);
  });

  it('cast-behavior 24: a routing sender that joins loads nothing over it', async () => {
    sdk.resumeSession({
      isMediaLoaded: true,
      mediaInfo: { contentId: SECOND.url },
    });

    await mount({}, undefined, new RoutedSender());
    await settle();

    expect(sdk.loads).toEqual([]);
  });

  it('cast-behavior 24: a resumed session that plays nothing gets the item of the sender', async () => {
    sdk.resumeSession({});
    await mount();
    await vi.advanceTimersByTimeAsync(2000);

    expect(sdk.loads).toHaveLength(1);
  });
});

describe('cast-behavior 26: the receiver starts again', () => {
  it('cast-behavior 26: a lost session hands the position and play state back', async () => {
    const { plugin, player } = await mount();
    const play = vi.fn();

    Reflect.set(player, 'play', play);
    await plugin.connect();
    await settle();
    sdk.report('isPausedChanged', { isPaused: false });
    sdk.report('currentTimeChanged', { currentTime: 75 });
    sdk.endSession();

    expect(player.time()).toBe(75);
    expect(play).toHaveBeenCalledWith({ source: 'cast' });
  });
});

describe('cast-behavior 27: the TV user opens something else', () => {
  // casting/remote-remove
  it('announces the successor when the television removes the current item', async () => {
    const { plugin, events } = await mount();

    await plugin.connect();
    await settle();
    expect(idOf(0)).toBe(FIRST.url);
    sdk.report('mediaInfoChanged', { mediaInfo: null });
    sdk.report('mediaInfoChanged', { mediaInfo: { contentId: SECOND.url } });
    await settle();

    expect(events.filter(([name]) => name === 'cast:media-changed'))
      .toEqual([['cast:media-changed', { contentId: SECOND.url }]]);

    expect(sdk.loads).toHaveLength(1);
  });
});

describe('cast-behavior 28: the sender loses its network', () => {
  it('cast-behavior 28: a session that comes back is followed without a new load', async () => {
    const { plugin } = await mount();

    await plugin.connect();
    await settle();
    sdk.context('sessionstatechanged', { sessionState: 'SESSION_SUSPENDED' });
    await vi.advanceTimersByTimeAsync(5000);
    sdk.context('sessionstatechanged', { sessionState: 'SESSION_RESUMED' });
    await vi.advanceTimersByTimeAsync(5000);

    expect(sdk.loads).toHaveLength(1);
    expect(plugin.isConnected()).toBe(true);
  });

  it('cast-behavior 28: a network that is gone for good leaves the player paused where the TV was', async () => {
    const { plugin, player } = await mount();
    const pause = vi.fn();

    Reflect.set(player, 'pause', pause);
    await plugin.connect();
    await settle();
    sdk.report('currentTimeChanged', { currentTime: 30 });
    sdk.report('isPausedChanged', { isPaused: true });
    await vi.advanceTimersByTimeAsync(120_000);
    sdk.endSession();

    expect(player.time()).toBe(30);
    expect(pause).toHaveBeenCalledWith({ source: 'cast' });
  });
});

describe('cast-behavior 29: the receiver loses its network', () => {
  it('cast-behavior 29: a session lost during the first load ends once', async () => {
    sdk.loadAnswer = 'held';
    const { plugin, events } = await mount();

    await plugin.connect();
    await settle();
    sdk.endSession();
    sdk.heldLoads[0]?.reject('session_error');
    await settle();

    expect(plugin.isConnected()).toBe(false);
    expect(events.filter(([name]) => name === 'cast:disconnected')).toHaveLength(1);
    expect(events.map(([name]) => name)).not.toContain('cast:error');
  });
});

describe('cast-behavior 32: strange messages', () => {
  it('cast-behavior 32: cut, empty, unknown and very large messages are ignored', async () => {
    const { plugin, events } = await mount();

    await plugin.connect();
    await settle();
    const before = events.length;

    for (const message of ['{"type":"err', '', 'null', '5', { type: 'later' }, { type: 'x'.repeat(100_000) }]) {
      sdk.session?.receive(CAST_RECEIVER_NAMESPACE, message);
    }

    await settle();

    expect(events).toHaveLength(before);
  });

  it('cast-behavior 32: a message after the session ended changes nothing', async () => {
    const { plugin, events } = await mount();

    await plugin.connect();
    await settle();
    const session = sdk.session;

    sdk.endSession();
    const before = events.length;

    session?.receive(CAST_RECEIVER_NAMESPACE, {
      type: 'error',
      reason: 'late',
    });

    expect(events).toHaveLength(before);
  });
});

describe('cast-behavior 34: the browser tab is reloaded', () => {
  it('cast-behavior 34: the reloaded page takes the running cast without a new load', async () => {
    sdk.resumeSession({
      isMediaLoaded: true,
      mediaInfo: { contentId: FIRST.url },
    });

    const { plugin } = await mount();

    await settle();

    expect(plugin.isConnected()).toBe(true);
    expect(sdk.loads).toEqual([]);
  });
});

describe('cast-behavior 37: the item ends', () => {
  it('cast-behavior 37: a routing sender hears the end once', async () => {
    const sender = new RoutedSender();
    const { plugin } = await mount({}, undefined, sender);

    await plugin.connect();
    await settle();
    finish();
    finish();

    expect(sender.changes.filter((change) => change === 'ended')).toHaveLength(1);
  });

  it('cast-behavior 37: the player hears the end once', async () => {
    const { plugin, player } = await mount();
    let ended = 0;

    player.on('ended', () => { ended++; });
    await plugin.connect();
    await settle();
    finish();
    finish();

    expect(ended).toBe(1);
  });
});

describe('cast-behavior 38: disconnect without stop', () => {
  it('cast-behavior 38: the TV plays on and the player stays paused at its position', async () => {
    const { plugin, player } = await mount();
    const pause = vi.fn();

    Reflect.set(player, 'pause', pause);
    await plugin.connect();
    await settle();
    sdk.report('currentTimeChanged', { currentTime: 40 });
    plugin.disconnect({ stopReceiver: false });

    expect(sdk.stopped).toEqual([false]);
    expect(sdk.commands).toEqual([]);
    expect(player.time()).toBe(40);
    expect(pause).toHaveBeenCalledWith({ source: 'cast' });
  });

  it('cast-behavior 38: a plain disconnect still stops the TV', async () => {
    const { plugin } = await mount();

    await plugin.connect();
    plugin.disconnect();

    expect(sdk.stopped).toEqual([true]);
  });
});

describe('cast-behavior 39: the sender comes back', () => {
  it('cast-behavior 39: after an hour the running cast is found and followed', async () => {
    const { plugin } = await mount();

    await vi.advanceTimersByTimeAsync(3_600_000);

    sdk.resumeSession({
      isMediaLoaded: true,
      currentTime: 1800,
      mediaInfo: { contentId: FIRST.url },
    });

    sdk.context('sessionstatechanged', { sessionState: 'SESSION_RESUMED' });
    await settle();

    expect(plugin.isConnected()).toBe(true);
    expect(sdk.loads).toEqual([]);
  });
});

describe('cast-behavior 40: nothing stays behind', () => {
  // casting/unsubscribe
  it('a disposed sender stops announcing device availability', async () => {
    const { plugin, lifecycle, player } = await mount();
    const reports: object[] = [];

    player.on('plugin:cast-sender:cast:availability', (report) => {
      if (report && typeof report === 'object') {
        reports.push(report);
      }
    });

    sdk.context('caststatechanged', { castState: 'NO_DEVICES_AVAILABLE' });
    expect(reports).toEqual([{ available: false }]);

    await plugin.connect();
    await settle();
    const session = sdk.session;

    plugin.dispose();
    lifecycle.dispose();

    sdk.context('caststatechanged', { castState: 'NOT_CONNECTED' });
    expect(reports).toEqual([{ available: false }]);
    expect(sdk.remoteListenerCount).toBe(0);
    expect(sdk.contextListenerCount).toBe(0);
    expect(session?.listeners).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('cast-behavior 41: an older or newer receiver', () => {
  it('cast-behavior 41: a receiver that says nothing and refuses every message still gets the media', async () => {
    sdk.offline = true;
    const { plugin, events } = await mount({ screen: true }, { credentials: () => ({ credentials: 'made-up' }) });

    await plugin.connect();
    await settle();

    expect(sdk.loads).toHaveLength(1);
    expect(events.map(([name]) => name)).not.toContain('cast:error');
  });
});

describe('cast-behavior 42: a receiver that only knows url', () => {
  it('cast-behavior 42: an item with an offer is loaded by its url alone', async () => {
    const { plugin, play } = await mount();

    const offered = Object.assign({}, SECOND, { offer: { versions: ['a', 'b'] } });

    await plugin.connect();
    play(offered);
    await settle();

    expect(sdk.loads.at(-1)?.media.contentId).toBe(SECOND.url);
    expect(JSON.stringify(sdk.loads.at(-1))).not.toContain('versions');
  });
});
