import FakeHls from '@nomercy-entertainment/test-support/hls.js';
import { mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { afterEach, expect, it, vi } from 'vitest';
import { Html5VideoBackend } from '../adapters/video-backend/html5';
import { NMVideoPlayer } from '../index';
import { VideoPreferencesPlugin } from '../plugins/video-preferences';

const tracks = [
  {
    id: 'english',
    language: 'en',
    label: 'English',
  },
  {
    id: 'dutch',
    language: 'nl',
    label: 'Dutch',
  },
];

const episode = {
  id: 'episode',
  url: 'https://example.com/master.m3u8',
  subtitles: tracks.map((track) => ({
    ...track,
    url: `https://example.com/${track.language}.vtt`,
  })),
};

const levels = [360, 720].map((height) => ({
  height,
  width: height * 16 / 9,
  bitrate: height * 2000,
  attrs: { 'VIDEO-RANGE': 'SDR' },
}));

const players = new Set<NMVideoPlayer>();

afterEach(async () => {
  FakeHls.onLoadSource = undefined;

  for (const player of players) {
    await player.dispose();
  }

  players.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

async function setup(defaultSubtitleLanguage = 'nl') {
  const host = mount('selection');
  const backend = new Html5VideoBackend(host);
  const video = backend.mediaElement();
  const player = new NMVideoPlayer(host.id);
  const sounds: number[] = [];
  let selected = 0;

  players.add(player);

  vi.stubGlobal('fetch', async () =>
    new Response('WEBVTT\n\n'));

  vi.spyOn(video, 'readyState', 'get').mockReturnValue(1);
  vi.spyOn(video, 'duration', 'get').mockReturnValue(300);

  vi.spyOn(video, 'canPlayType').mockImplementation((type) =>
    type.includes('mp4a.40.2')
      ? 'probably'
      : '');

  vi.spyOn(video, 'play').mockImplementation(async () => {
    sounds.push(selected);
    video.dispatchEvent(new Event('playing'));
  });

  backend.audioTracks = () => tracks;

  backend.setAudioTrack = (index) => {
    selected = index;
    backend.emit('audio-track-switched', { index });
  };

  player.setup({
    backendFactory: () => backend,
    defaultAudioLanguage: 'nl',
    defaultSubtitleLanguage,
  });

  await player.ready();

  return {
    player,
    backend,
    sounds,
  };
}

// sound-queue/lang-not-selected-before-play
it('The first sound uses the preferred language', async () => {
  const { player, sounds } = await setup();

  player.playNow([episode]);
  await vi.waitFor(() => expect(sounds[0]).toBe(1));
});

// system-setup/language-preference-used
it('Playback opens with the preferred sound and subtitles', async () => {
  const { player } = await setup();

  player.playNow([episode]);
  await vi.waitFor(() => expect(player.playState()).toBe('playing'));
  expect(player.audioTrack()?.index).toBe(1);
  expect(player.subtitle()?.track.language).toBe('nl');
});

// sound-queue/lang-main-track-pick
it('The main track wins by default flag, channel count and native codec', async () => {
  const { player, backend } = await setup();
  const main = {
    id: 'main',
    language: 'nl',
    label: 'Main',
    channels: 6,
    codec: 'aac',
  };
  const alternative = { ...main, id: 'alternative' };

  backend.audioTracks = () => [alternative, { ...main, default: true }];
  await player.load(episode);
  await vi.waitFor(() => expect(player.audioTrack()?.index).toBe(1));
  backend.audioTracks = () => [main, { ...alternative, channels: 2 }];
  await player.load({ ...episode, id: 'second' });
  await vi.waitFor(() => expect(player.audioTrack()?.index).toBe(0));
  backend.audioTracks = () => [{ ...alternative, codec: 'truehd' }, main];
  await player.load({ ...episode, id: 'third' });
  await vi.waitFor(() => expect(player.audioTrack()?.index).toBe(1));
});

it('A viewer selection survives another track list in the same language', async () => {
  const { player, backend } = await setup();
  const main = {
    id: 'main',
    language: 'nl',
    label: 'Dutch',
    default: true,
  };

  const other = {
    ...main,
    id: 'other',
    default: false,
  };

  backend.audioTracks = () => [main, other];
  await player.load(episode);
  await player.audioTrack(1);
  backend.emit('audioTracks', { tracks: backend.audioTracks() });
  await vi.dynamicImportSettled();
  expect(player.audioTrack()?.index).toBe(1);
});

it('HLS skips unsupported audio and ranks the playable main tracks by channels', async () => {
  const { player, backend } = await setup();
  const stream = await ladder(player);
  const stereo = {
    lang: 'nl',
    name: 'Dutch',
    channels: '2',
    audioCodec: 'mp4a.40.2',
  };

  const unsupported = {
    ...stereo,
    audioCodec: 'mlpa',
    default: true,
  };

  backend.audioTracks = Html5VideoBackend.prototype.audioTracks;

  stream.audioTracks = [
    unsupported,
    stereo,
    { ...stereo, channels: '6/JOC' },
  ];

  stream.fire('hlsManifestParsed');
  await vi.waitFor(() => expect(player.audioTrack()?.index).toBe(2));
});

async function ladder(player: NMVideoPlayer) {
  const sources: FakeHls[] = [];

  FakeHls.onLoadSource = (stream) => {
    stream.levels = [...levels];
    sources.push(stream);
  };

  await player.load(episode);
  const [stream] = sources;

  if (!stream)
    throw new Error('Missing stream');

  stream.fire('hlsManifestParsed');
  await vi.waitFor(() => expect(player.qualityLevels()).toHaveLength(2));

  return stream;
}

// picture/levels-event-once
it('Only a changed quality list is announced again', async () => {
  const { player } = await setup();
  const announced: number[][] = [];

  player.on('levels', (event) => {
    announced.push(event.levels.map((level) => level.height ?? 0));
  });

  const stream = await ladder(player);

  await vi.waitFor(() => expect(announced).toEqual([[360, 720]]));
  stream.fire('hlsManifestParsed');
  await vi.dynamicImportSettled();
  stream.levels = levels.slice(0, 1);
  stream.fire('hlsManifestParsed');

  await vi.waitFor(() => expect(announced).toEqual([[360, 720], [360]]));
});

async function playItem(player: NMVideoPlayer, item = episode) {
  player.playNow([item]);
  await vi.waitFor(() => expect(player.playState()).toBe('playing'));
}

// tracks/priority
it('The viewer’s caption choice beats the configured language on the next item', async () => {
  const { player } = await setup();

  await playItem(player);
  await vi.waitFor(() => expect(player.subtitle()?.track.language).toBe('nl'));
  await player.subtitle(0);

  await playItem(player, {
    ...episode,
    id: 'second',
    subtitles: [...episode.subtitles].reverse(),
  });

  await vi.waitFor(() => expect(player.subtitle()?.track.language).toBe('en'));
  expect(player.subtitle()?.index).toBe(1);
});

async function playWithSigns() {
  const { player, backend } = await setup('');
  const signs = episode.subtitles.map((track) => ({
    ...track,
    id: `signs-${track.id}`,
    url: `https://example.com/${track.language}-signs.vtt`,
    ...(track.language === 'nl'
      ? { type: 'sign', language: 'nld' }
      : { forced: true }),
  }));

  backend.audioTracks = () => [...tracks, {
    id: 'french',
    language: 'fr',
    label: 'French',
  }];

  await playItem(player, { ...episode, subtitles: [...episode.subtitles, ...signs] });

  return player;
}

it('Automatic signs follow the selected sound and clear when its language has no signs', async () => {
  const player = await playWithSigns();

  expect(player.audioTrack()?.track.language).toBe('nl');
  await vi.waitFor(() => expect(player.subtitle()?.track.language).toBe('nld'));
  await player.audioTrack(0);
  await vi.waitFor(() => expect(player.subtitle()?.track.forced).toBe(true));
  await player.audioTrack(2);
  await vi.waitFor(() => expect(player.subtitle()).toBeNull());
});

it.each([true, false])('Manual Off with restoreSubtitle=%s', async (restoreSubtitle) => {
  const player = await playWithSigns();

  await player.addPlugin(VideoPreferencesPlugin, { restoreSubtitle }).ready();
  await player.subtitle(0);
  await player.subtitle(null);
  await player.audioTrack(0);
  player.emit('mediaReady');
  await player.audioTrack(1);

  expect(player.subtitle()).toBeNull();
});

it('Automatic signs never become full captions when the sidecar files change', async () => {
  const player = await playWithSigns();
  const selections: Array<number | null> = [];

  await vi.waitFor(() => expect(player.subtitle()?.track.type).toBe('sign'));

  player.once('subtitle', ({ track }) => {
    selections.push(track);
  });

  await player.replaceSidecarTracks({ subtitles: episode.subtitles });
  await vi.waitFor(() => expect(selections).toEqual([null]));
  expect(player.subtitle()).toBeNull();
  const signs = episode.subtitles.map((track) => ({ ...track, type: 'forced' }));

  await player.replaceSidecarTracks({ subtitles: signs });
  await vi.waitFor(() => expect(player.subtitle()?.track.language).toBe('nl'));
  expect(player.subtitle()?.track.type).toBe('forced');
});

// tracks/forced-default
it('A forced track listed first leaves the regular captions on by default', async () => {
  const { player } = await setup();
  const regular = {
    id: 'regular',
    label: 'Dutch',
    language: 'nl',
    url: 'https://example.com/full.vtt',
    type: 'full',
    default: true,
  };
  const forced = {
    ...regular,
    id: 'forced',
    url: 'https://example.com/forced.vtt',
    type: 'forced',
    default: false,
  };

  await playItem(player, { ...episode, subtitles: [forced, regular] });
  await vi.waitFor(() => expect(player.subtitle()?.track.url).toBe(regular.url));
});

// tracks/no-match
it('The captions shortcut enables the first track when the preferred language is missing', async () => {
  const { player } = await setup('fr');

  await playItem(player);
  expect(player.subtitle()).toBeNull();
  player.cycleSubtitles();
  await vi.waitFor(() => expect(player.subtitle()?.track.language).toBe('en'));
});

// tracks/channel-fit
it('The best soundtrack within the output limit wins over too many or too few channels', async () => {
  const { player, backend } = await setup();

  backend.audioTracks = () => [8, 2, 6].map((channels) => ({
    id: String(channels),
    label: 'Dutch',
    language: 'nl',
    maxChannels: 6,
    channels,
  }));

  await player.load(episode);
  await vi.waitFor(() => expect(player.audioTrack()?.track.channels).toBe(6));
});

// tracks/group-change
it('Changing video groups replaces the soundtracks announced to the app', async () => {
  const { player, backend } = await setup();
  const stream = await ladder(player);
  const groups: string[][] = [];

  backend.audioTracks = Html5VideoBackend.prototype.audioTracks;

  player.on('audioTracks', ({ tracks: available }) => {
    groups.push(available.map((track) => track.label));
  });

  for (const [level, name] of ['Stereo', 'Surround'].entries()) {
    stream.currentLevel = level;
    stream.fire('hlsLevelSwitched', { level });
    stream.audioTracks = [{ name, lang: 'nl' }];
    stream.fire('hlsAudioTracksUpdated');
  }

  expect(groups).toEqual([['Stereo'], ['Surround']]);
});

// tracks/keep-channels
it('Returning to automatic picture quality keeps the selected surround sound', async () => {
  const { player, backend } = await setup();
  const stream = await ladder(player);

  backend.audioTracks = Html5VideoBackend.prototype.audioTracks;
  backend.setAudioTrack = Html5VideoBackend.prototype.setAudioTrack;

  stream.audioTracks = ['2', '6'].map((channels) => ({
    channels,
    name: 'English',
    lang: 'en',
  }));

  stream.fire('hlsAudioTracksUpdated');
  player.quality(1);
  await player.audioTrack(1);
  expect(stream.audioTrack).toBe(1);
  player.quality('auto');
  stream.fire('hlsLevelSwitched', { level: 0 });
  expect(player.quality()).toBe('auto');
  expect(stream.audioTrack).toBe(1);
  expect(player.audioTrack()?.track.channels).toBe(6);
});

// tracks/shared-id
it('An embedded track and an external track with the same id remain selectable', async () => {
  const { player, backend } = await setup();
  const external = {
    id: 'subtitle-0',
    language: 'nl',
    label: 'Dutch',
    url: 'https://example.com/nl.vtt',
  };

  backend.subtitleTracks = () => [{
    id: external.id,
    language: 'en',
    label: 'English',
    url: '',
  }];

  await playItem(player, { ...episode, subtitles: [external] });
  const languages = player.subtitles().map((track) => track.language);

  expect([...languages].sort()).toEqual(['en', 'nl']);

  for (const [index, language] of languages.entries()) {
    await player.subtitle(index);
    expect(player.subtitle()?.track.language).toBe(language);
  }
});

// quality/no-reselect
it('Picking the active quality again sends no second switch to the engine', async () => {
  const { player } = await setup();
  const stream = await ladder(player);
  const switches: number[] = [];

  Object.defineProperty(stream, 'nextLevel', {
    get: () => switches.at(-1) ?? -1,
    set: (level: number) => switches.push(level),
  });

  player.quality(1);
  stream.currentLevel = 1;
  stream.fire('hlsLevelSwitched', { level: 1 });
  player.quality(1);
  expect(switches).toEqual([1]);
});

// quality/reordered-levels
it('A manual choice follows the same stream when a lower level disappears', async () => {
  const { player } = await setup();
  const stream = await ladder(player);

  player.quality(1);
  expect(player.quality()).toMatchObject({ track: { height: 720 } });
  stream.levels.shift();
  stream.fire('hlsManifestParsed');
  await vi.waitFor(() => expect(player.qualityLevels()).toHaveLength(1));
  await vi.dynamicImportSettled();
  expect(player.quality()).toMatchObject({ index: 0, track: { height: 720 } });
});

function watchLevels(player: NMVideoPlayer) {
  const changes: number[] = [];

  player.on('level-switched', ({ level }) => {
    changes.push(level);
  });

  return changes;
}

// quality/no-phantom
it('Seeking beyond the buffer reports no new quality until the picture arrives', async () => {
  const { player } = await setup();
  const stream = await ladder(player);
  const changes = watchLevels(player);

  stream.fire('hlsFragChanged', { frag: { level: 0 } });
  player.backend()?.currentTime(180);
  stream.loadLevel = 1;
  stream.fire('hlsLevelSwitching', { level: 1 });
  expect(changes).toEqual([0]);
  stream.fire('hlsFragChanged', { frag: { level: 1 } });
  expect(changes).toEqual([0, 1]);
});

// quality/rewind-event
it('Seeking back reports the quality of the earlier fragment again', async () => {
  const { player } = await setup();
  const stream = await ladder(player);
  const changes = watchLevels(player);

  stream.fire('hlsFragChanged', { frag: { start: 0, level: 0 } });
  player.backend()?.currentTime(20);
  stream.fire('hlsFragChanged', { frag: { start: 20, level: 1 } });
  player.backend()?.currentTime(1);
  stream.fire('hlsFragChanged', { frag: { start: 0, level: 0 } });
  expect(changes).toEqual([0, 1, 0]);
});

// quality/ambiguous-size
it('A frame size shared by two levels does not identify the playing stream', async () => {
  const { player, backend } = await setup();
  const stream = await ladder(player);
  const video = backend.mediaElement();
  const changes = watchLevels(player);

  stream.levels = levels.map((level) => ({
    ...level,
    height: 720,
    width: 1280,
  }));

  stream.fire('hlsManifestParsed');

  Object.defineProperties(video, {
    videoHeight: { value: 720, configurable: true },
    videoWidth: { value: 1280, configurable: true },
  });

  video.dispatchEvent(new Event('resize'));
  video.dispatchEvent(new Event('timeupdate'));
  expect(backend.currentLevel()).toBe(-1);
  expect(changes).toEqual([]);
  stream.currentLevel = 1;
  stream.fire('hlsLevelSwitched', { level: 1 });
  expect(backend.currentLevel()).toBe(1);
  expect(changes).toEqual([1]);
});

// quality/end-switch
it('Switching quality in the last segment lets the item finish once', async () => {
  const { player, backend } = await setup();
  const stream = await ladder(player);
  const video = backend.mediaElement();
  const endings: number[] = [];

  player.on('ended', () => {
    endings.push(video.currentTime);
  });

  video.dispatchEvent(new Event('playing'));
  video.currentTime = 298;
  const frag = {
    start: 296,
    duration: 4,
    level: 0,
  };

  stream.fire('hlsFragChanged', { frag });
  player.quality(1);
  expect(stream.nextLevel).toBe(1);
  expect(endings).toEqual([]);
  video.currentTime = video.duration;
  video.dispatchEvent(new Event('timeupdate'));
  video.dispatchEvent(new Event('ended'));
  expect(endings).toEqual([300]);
});

// quality/per-item
it('A new queue item starts without the previous item’s decoder stalls', async () => {
  const { player, backend } = await setup();
  const video = backend.mediaElement();

  await playItem(player);
  video.dispatchEvent(new Event('waiting'));
  video.dispatchEvent(new Event('playing'));
  expect(player.metrics().decoderStalls).toBe(1);
  await playItem(player, { ...episode, id: 'second' });
  await vi.waitFor(() => expect(player.item()?.id).toBe('second'));
  expect(player.metrics().decoderStalls).toBeNull();
});

// tracks/failed-load
it('A failed manifest never announces removal of unseen captions', async () => {
  const { player, backend } = await setup();
  const lists: string[][] = [];
  const video = backend.mediaElement();
  const sources: FakeHls[] = [];

  player.on('subtitles', ({ tracks: available }) => {
    lists.push(available.map((track) => track.id));
  });

  vi.spyOn(video, 'readyState', 'get').mockReturnValue(0);

  FakeHls.onLoadSource = (stream) => {
    sources.push(stream);
  };

  const loading = backend.load(episode.url);
  const stream = await vi.waitUntil(() => sources[0]);

  stream.fire('hlsError', {
    fatal: true,
    type: 'networkError',
    details: 'manifestLoadError',
    response: { code: 404 },
  });

  await expect(loading).rejects.toThrow();
  expect(lists).toEqual([]);
});
