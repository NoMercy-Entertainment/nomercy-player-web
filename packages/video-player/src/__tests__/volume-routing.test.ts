import {
  AudioGraphPlugin,
  EqualizerPlugin,
  MixerPlugin,
  VolumeMemoryPlugin,
} from '@nomercy-entertainment/nomercy-player-core';
import { FakeCastSender } from '@nomercy-entertainment/test-support/cast-sender';
import {
  makeMockGain,
  MockAudioContext,
  MockGainNode,
  MockSourceNode,
} from '@nomercy-entertainment/test-support/web-audio';
import { afterEach, expect, it, vi } from 'vitest';
import { NMVideoPlayer, PlayState, VolumeState } from '../index';
import { CastSenderPlugin } from '../plugins/cast-sender';
import { desktopUiPlugin } from '../plugins/desktop-ui';

class MixerContext extends MockAudioContext {
  createStereoPanner() {
    return Object.assign(new MockSourceNode(), { pan: makeMockGain(0) });
  }

  createBiquadFilter() {
    return Object.assign(new MockGainNode(), {
      frequency: makeMockGain(),
      Q: makeMockGain(),
    });
  }
}

function mount(id: string) {
  const container = document.createElement('div');

  container.id = id;
  document.body.append(container);

  return id;
}

let video: NMVideoPlayer | undefined;
let receiver: FakeCastSender | undefined;

function videoPlayer() {
  video = new NMVideoPlayer(mount('volume-video')).setup({});

  return video;
}

afterEach(async () => {
  await video?.dispose();
  receiver?.uninstall();
  video = undefined;
  receiver = undefined;
  document.body.replaceChildren();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function slider() {
  const input = document.querySelector<HTMLInputElement>('.volume-slider-vertical-input');

  if (!input) {
    throw new Error('Missing vertical volume control');
  }

  return input;
}

async function withSlider() {
  const player = videoPlayer();

  player.addPlugin(desktopUiPlugin, { volumeSlider: 'vertical' });
  await player.ready();
  await player.volume(17);

  return player;
}

// sound/muted-slider
it('the slider reads zero while muted and restores the old level on unmute', async () => {
  const player = await withSlider();

  const horizontal = document.querySelector<HTMLInputElement>('.volume-slider');
  const levels = () => [horizontal?.valueAsNumber, slider().valueAsNumber];

  expect(levels()).toEqual([17, 17]);
  await player.mute();
  expect.soft(levels()).toEqual([0, 0]);
  await player.unmute();
  expect(levels()).toEqual([17, 17]);
});

// sound/zero-muted
it('setting volume to zero while muted keeps mute active', async () => {
  const player = videoPlayer();

  await player.ready();

  const element = player.backend().mediaElement();

  await player.mute();
  await player.volume(0);
  expect(player.volumeState()).toBe(VolumeState.MUTED);
  expect(element.muted).toBe(true);
});

// sound/zero-recover
it('unmuting from zero restores even a one percent level on the video element', async () => {
  const player = videoPlayer();

  await player.ready();

  const element = player.backend().mediaElement();

  await player.volume(1);
  await player.mute();
  await player.volume(0);
  expect(element.volume).toBe(0);
  await player.unmute();
  expect(player.volume()).toBe(1);
  expect(element.muted).toBe(false);
  expect(element.volume).toBeCloseTo(0.0001, 6);
});

// controls-1/volume-scale-0-100
it('moving the slider to maximum sends 100 to the player', async () => {
  const player = await withSlider();
  const input = slider();
  const levels: number[] = [];

  player.on('volume', ({ level }) =>
    levels.push(level));

  input.value = input.max;
  input.dispatchEvent(new Event('input'));
  await vi.waitFor(() => expect(levels).toEqual([100]));
  expect(player.volume()).toBe(100);
});

// sound-queue/engine-own-stop-not-announced
it('an engine pause changes the playback state and informs listeners', async () => {
  const player = videoPlayer();

  await player.ready();

  const element = player.backend().mediaElement();
  const states: string[] = [];

  player.on('pause', () =>
    states.push(player.playState()));

  element.dispatchEvent(new Event('play'));
  expect(player.playState()).toBe(PlayState.PLAYING);
  element.dispatchEvent(new Event('pause'));
  expect(states).toEqual([PlayState.PAUSED]);
  expect(player.playState()).toBe(PlayState.PAUSED);
});

// sound-queue/volume-old-scale-misread
it('a saved one percent restores one percent', async () => {
  const saved = JSON.stringify({ level: 1, muted: false });

  localStorage.setItem('nmplayer-volume-memory-volume', saved);

  const player = videoPlayer();

  player.addPlugin(VolumeMemoryPlugin);
  await player.ready();
  await vi.waitFor(() => expect(player.volume()).toBe(1));
});

// sound-queue/eq-and-mixer-fight-pregain
it('applying and resetting an equalizer preset keep the mixer silent', async () => {
  vi.stubGlobal('AudioContext', MixerContext);

  const player = videoPlayer();

  player.addPlugin(AudioGraphPlugin);
  player.addPlugin(MixerPlugin);
  player.addPlugin(EqualizerPlugin);
  await player.ready();

  const mixer = player.getPlugin(MixerPlugin);
  const equalizer = player.getPlugin(EqualizerPlugin);

  mixer?.muted(true);

  const gains = MockAudioContext.lastInstance?.createGain.mock.results;
  const output = gains?.find((result) => result.value.gain.value === 0)?.value;

  expect(output?.gain.value).toBe(0);
  equalizer?.preset('Rock');
  expect(equalizer?.preset()).toBe('Rock');
  expect(output?.gain.value).toBe(0);
  equalizer?.reset();
  expect(equalizer?.preset()).toBeUndefined();
  expect(output?.gain.value).toBe(0);
  mixer?.muted(false);
  expect(output?.gain.value).toBeGreaterThan(0);
});

// sound-queue/mixer-api-names-differ
it('the shared mixer saves the mute selected through muted()', async () => {
  vi.stubGlobal('AudioContext', MixerContext);

  const player = videoPlayer();
  const key = 'nmplayer-mixer-level';

  player.addPlugin(AudioGraphPlugin);
  player.addPlugin(MixerPlugin, { persistKey: 'level' });
  await player.ready();

  const mixer = player.getPlugin(MixerPlugin);

  mixer?.muted(true);
  expect(mixer?.muted()).toBe(true);
  localStorage.removeItem(key);
  mixer?.save();
  expect(JSON.parse(localStorage.getItem(key) ?? '{}')).toMatchObject({ muted: true });
});

async function casting(level = 0.37) {
  const sdk = new FakeCastSender();

  receiver = sdk;
  sdk.install();

  const player = videoPlayer();

  player.addPlugin(CastSenderPlugin);
  player.addPlugin(desktopUiPlugin, { volumeSlider: 'vertical' });
  await player.ready();
  await player.volume(83);
  sdk.remote.volumeLevel = level;
  await player.getPlugin(CastSenderPlugin)?.connect();

  return { player, sdk };
}

// sound-queue/volume-remote-level-not-shown
it('N132 N167 waits for a real volume and reads a physical change before stepping down', async () => {
  const { player, sdk } = await casting(Number.NaN);

  player.volumeDown(5);
  await Promise.resolve();
  sdk.report('volumeLevelChanged', { volumeLevel: 0.37 });
  sdk.remote.volumeLevel = 0.12;
  player.volumeDown(5);
  await vi.waitFor(() => expect(sdk.volumes).toHaveLength(1));
  expect(sdk.volumes).toEqual([0.07]);
});

it('N132 waits for feedback on receivers without a level getter', async () => {
  const { player, sdk } = await casting(Number.NaN);

  if (!sdk.session)
    throw new Error('Missing session');

  Reflect.set(sdk.session, 'getVolume', undefined);
  player.volumeDown(5);
  await Promise.resolve();
  expect(sdk.volumes).toEqual([]);
  sdk.report('volumeLevelChanged', { volumeLevel: 0.16 });
  player.volumeDown(5);
  await vi.waitFor(() => expect(sdk.volumes).toEqual([0.11]));
});

it('the slider and first volume step start at the receiver level', async () => {
  const { player, sdk } = await casting();

  expect(slider().valueAsNumber).toBe(37);
  expect.soft(player.volume()).toBe(37);
  player.volumeUp(1);
  await vi.waitFor(() => expect(sdk.volumes).toHaveLength(1));
  expect(sdk.volumes).toEqual([0.38]);
});

// sound-queue/volume-repeats-or-changes-alone
it('idle receiver reports leave the slider steady without volume echoes', async () => {
  const { sdk } = await casting();

  for (let i = 0; i < 3; i++) {
    sdk.report('volumeLevelChanged', { volumeLevel: 0.37 });
    expect(slider().valueAsNumber).toBe(37);
  }

  expect(sdk.volumes).toEqual([]);
});

// sound-queue/volume-cross-device-does-nothing
it('a volume change sends the chosen level to the receiver', async () => {
  const { player, sdk } = await casting();

  await player.volume(61);
  expect(sdk.volumes).toEqual([0.61]);
});
