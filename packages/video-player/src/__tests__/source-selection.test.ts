import FakeHls from '@nomercy-entertainment/test-support/hls.js';
import { mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { afterEach, expect, it, vi } from 'vitest';
import { Html5VideoBackend } from '../adapters/video-backend/html5';
import { NMVideoPlayer } from '../index';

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

async function setup() {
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
    defaultSubtitleLanguage: 'nl',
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
