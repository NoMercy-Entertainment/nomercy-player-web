import type { SubtitleStyle, SubtitleTrack } from '@nomercy-entertainment/nomercy-player-core';
import type { VideoPlayerConfig, VideoPlaylistItem } from '../types';
import { CueParserRegistry, MemoryStorageBackend } from '@nomercy-entertainment/nomercy-player-core';
import { FakeCastSender, FakeMediaSession } from '@nomercy-entertainment/test-support/cast-sender';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { StorageBackedSubtitleStyleStore } from '../adapters/subtitle-style-store';
import { Html5VideoBackend } from '../adapters/video-backend/html5';
import { NMVideoPlayer, VideoPreferencesPlugin } from '../index';
import { AssSubtitlesPlugin } from '../plugins/ass-subtitles';
import { CastSenderPlugin } from '../plugins/cast-sender';
import { renderSubsPane } from '../plugins/desktop-ui/helpers/menus';
import dutch from '../plugins/desktop-ui/i18n/nl';
import { subtitleOverlayPlugin } from '../plugins/subtitle-overlay';
import { makeLocalBackend } from './helpers/local-backend';
import { resetFake } from './plugins/ass-subtitles-fake';

const masks = new Set<object>();
const surfaces = new Set<object>();

vi.mock('@nomercy-entertainment/nomercy-libass', async (importOriginal) => {
  const { fakeLibass } = await import('./plugins/ass-subtitles-fake');
  const fake = fakeLibass(await importOriginal());

  return {
    ...fake,
    async createLibassEngine() {
      const engine = await fake.createLibassEngine();

      return {
        ...engine,
        render: async () => ({
          kind: 'frame',
          token: 1,
          generation: 1,
          images: [{ pixels: Uint8Array.of(255) }],
        }),
      };
    },
    MaskCompositor: class extends fake.MaskCompositor {
      override setSurface = () => {
        surfaces.add(this);
      };

      override clear = () => {
        masks.delete(this);
      };

      override paint = () => {
        masks.add(this);
      };
    },
  };
});

const origin = 'https://example.com';
const movie = {
  id: 'movie',
  title: 'Film',
  url: `${origin}/film.mp4`,
};

function track(language: string, type: string) {
  const id = `${language}.${type}`;

  return {
    id,
    language,
    label: type,
    type,
    url: `${origin}/${id}.ass`,
  } as const satisfies SubtitleTrack;
}

const full = track('eng', 'full');
const sign = track('eng', 'sign');
const other = track('nld', 'full');
const preference = 'nmplayer-language-subtitle';
const style = {
  fontSize: 125,
  fontFamily: 'monospace',
  textColor: 'white',
  textOpacity: 80,
  backgroundColor: 'red',
  backgroundOpacity: 60,
  edgeStyle: 'uniform',
  areaColor: 'blue',
  windowOpacity: 40,
} as const satisfies SubtitleStyle;

let storage: MemoryStorageBackend;
let backend: ReturnType<typeof makeLocalBackend>;
let host: HTMLDivElement;
let player: NMVideoPlayer;
let sender: FakeCastSender;

beforeEach(() => {
  storage = new MemoryStorageBackend();
  sender = new FakeCastSender();
  sender.install();
  backend = makeLocalBackend();
  host = document.createElement('div');
  host.id = 'subtitle-tracks';
  document.body.append(host);

  vi.stubGlobal('fetch', async () =>
    new Response('WEBVTT\n\n00:00.000 --> 00:05.000\nHello\n'));
});

afterEach(async () => {
  await player.dispose();
  sender.uninstall();
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  resetFake();
  masks.clear();
  surfaces.clear();
});

async function start(config: VideoPlayerConfig = {}) {
  const local = Object.assign(new Html5VideoBackend(host), backend);

  local.hasSource = () => true;

  player = new NMVideoPlayer(host.id).setup({
    storage,
    backendFactory: () => local,
    ...config,
  });

  await player.ready();
}

async function play(item: VideoPlaylistItem = movie) {
  player.queue([item]);
  await player.load(item);
  await player.play();
}

async function cast(item: VideoPlaylistItem, selected: number | null) {
  await start();
  player.addPlugin(CastSenderPlugin);
  await player.ready();
  await play(item);
  await player.subtitle(selected);

  const plugin = player.getPlugin(CastSenderPlugin);

  if (!plugin)
    throw new Error('Cast sender missing');

  await plugin.connect();
  await vi.waitUntil(() => sender.loads.length > 0);
}

// subtitles/cast-carries-subtitle-choice
it('sends the selected sign track with its language and format to the receiver', async () => {
  const subtitles = [full, sign].map((entry) => ({ ...entry, label: 'English' }));

  await cast({ ...movie, subtitles }, 1);

  expect(sender.loads.at(-1)).toMatchObject({
    media: {
      customData: {
        activeSubtitle: 2,
        subtitles: [
          { id: 1, url: full.url },
          {
            id: 2,
            language: 'eng',
            type: 'sign',
            format: 'ass',
            url: sign.url,
          },
        ],
      },
    },
  });
});

// subtitles/remote-names-the-exact-track
it('matches a TV sign selection even when English tracks are reversed', async () => {
  backend.subtitleTracks.mockReturnValue([full, sign]);
  await cast(movie, null);

  const television = new FakeMediaSession([
    {
      trackId: 7,
      type: 'TEXT',
      language: 'eng',
      name: 'sign',
    },
    {
      trackId: 8,
      type: 'TEXT',
      language: 'eng',
      name: 'full',
    },
  ]);

  if (!sender.session)
    throw new Error('Cast session missing');

  sender.session.mediaSession = television;
  sender.report('isMediaLoadedChanged', { isMediaLoaded: true });
  await player.subtitle(0);
  await vi.waitFor(() => expect(television.activeTrackIds).toEqual([8]));
  television.report({ activeTrackIds: [7] });

  await vi.waitFor(() => expect(player.subtitle()?.track).toMatchObject(sign));
});

// subtitles/account-default-language-reaches-player
it.each([true, false])('applies saved audio and subtitle independently when restoreAudio is %s', async (restoreAudio) => {
  storage.set('nmplayer-language-audio', 'nld');
  storage.set(preference, 'eng');
  backend.audioTracks.mockReturnValue([other, full]);
  backend.subtitleTracks.mockReturnValue([full, other]);

  backend.setAudioTrack.mockImplementation((index: number) => {
    backend.fire('audio-track-switched', { index });
  });

  await start({ defaultAudioLanguage: 'eng', defaultSubtitleLanguage: 'nld' });
  await player.addPlugin(VideoPreferencesPlugin, { restoreAudio, restoreSubtitle: !restoreAudio }).ready();
  await play();

  const language = restoreAudio
    ? 'nld'
    : 'eng';

  await vi.waitFor(() => {
    expect(player.audioTrack()?.track.language).toBe(language);
    expect(player.subtitle()?.track.language).toBe(language);
  });
});

it('starts with the requested audio and subtitle languages independently', async () => {
  backend.audioTracks.mockReturnValue([other, full]);
  backend.subtitleTracks.mockReturnValue([full, other]);

  backend.setAudioTrack.mockImplementation((index: number) => {
    backend.fire('audio-track-switched', { index });
  });

  await start({ defaultAudioLanguage: 'eng', defaultSubtitleLanguage: 'nld' });
  await play();

  await vi.waitFor(() => {
    expect(player.audioTrack()?.track.language).toBe('eng');
    expect(player.subtitle()?.track.language).toBe('nld');
  });
});

// subtitles/charset-content-type-recognized
it('recognizes extensionless VTT and LRC responses with a charset', async () => {
  const registry = new CueParserRegistry();

  await start({ cueParserRegistry: () => registry });

  const captions = registry.resolve('/captions', 'text/vtt; charset=utf-8');
  const lyrics = registry.resolve('/lyrics', 'application/x-lrc; charset=UTF-8');

  expect([captions?.id, lyrics?.id]).toEqual(['vtt', 'lrc']);
});

function rows() {
  const pane = document.createElement('div');
  const scroll = document.createElement('div');

  scroll.className = 'subtitles-scroll-container';
  pane.append(scroll);
  player.addTranslations({ nl: dutch });

  renderSubsPane(pane, player, vi.fn(), vi.fn(), {
    subtitleIdx: null,
    audioIdx: 0,
    qualityIdx: 'auto',
  });

  return Array.from(scroll.querySelectorAll('.menu-button-text'), (row) => row.textContent);
}

async function menu(tracks: SubtitleTrack[]) {
  backend.subtitleTracks.mockReturnValue(tracks);
  await start({ language: 'nl' });
  await play();

  return rows();
}

// subtitles/list-names-and-order-same-as-native
it('shows localized languages and variants in episode order', async () => {
  const labels = await menu([other, full, sign]);

  expect(labels).toEqual(['Uit', 'Nederlands (Volledig)', 'Engels (Volledig)', 'Engels (Tekens)']);
});

// subtitles/one-off-row
it('shows one Off row even with off and disabled entries in the manifest', async () => {
  const labels = await menu([
    {
      id: 'off',
      label: 'Off',
      url: '',
    },
    full,
    {
      id: 'disabled',
      label: 'Disabled',
      url: '',
    },
  ]);

  expect(labels).toEqual(['Uit', 'Engels (Volledig)']);
});

// subtitles/stream-track-without-language-labeled
it('uses the named sidecar instead of an untagged stream row', async () => {
  backend.subtitleTracks.mockReturnValue([{
    id: 'raw',
    label: '',
    url: '',
  }]);

  await start({ language: 'nl' });
  await play({ ...movie, subtitles: [full] });

  expect(rows()).toEqual(['Uit', 'Engels (Volledig)']);
});

// subtitles/pick-saved-is-the-named-track
it('saves the chosen variant while the previous cue is still on screen', async () => {
  backend.subtitleTracks.mockReturnValue([full, sign]);
  await start();
  await play();
  await player.subtitle(0);

  // The engine still exposes the full track when the viewer's choice arrives.
  player.emit('subtitle', { track: 1 });
  expect(player.subtitle()?.track.type).toBe('full');

  expect(storage.getJSON(preference)).toEqual({
    language: 'eng',
    type: 'sign',
    format: 'ass',
    explicit: true,
  });
});

function tick(time: number) {
  player.emit('time', {
    time,
    position: time,
    duration: 100,
    buffered: 100,
    remaining: 100 - time,
    percentage: time,
  });
}

// subtitles/restore-applies-once
it('restores a near match once and stays quiet on later ticks', async () => {
  storage.setJSON(preference, {
    language: 'eng',
    type: 'full',
    format: 'vtt',
    explicit: true,
  });

  const picks: (number | null)[] = [];

  await start();

  player.on('subtitle', ({ track, itemChange }) => {
    if (!itemChange) {
      picks.push(track);
    }
  });

  await play({ ...movie, subtitles: [other, full] });
  await vi.waitUntil(() => player.subtitle()?.index === 1);

  for (const time of [1, 2, 3]) {
    tick(time);
  }

  await Promise.resolve();
  expect(picks).toEqual([1]);
});

// subtitles/sidecar-name-pattern-tolerant
it('loads a subtitle with spaces and no language suffix', async () => {
  const url = `${origin}/Captions%20(final).vtt`;
  const item = { ...movie, tracks: [{ kind: 'subtitles', file: url }] };
  const visible: string[] = [];

  await start({ playlist: [item] });

  player.on('subtitleCue', ({ cues }) =>
    visible.push(...cues.map((cue) => cue.plainText)));

  await player.subtitle(0);

  expect(player.subtitle()?.track.url).toBe(url);

  await vi.waitFor(() => {
    tick(1);
    expect(visible).toContain('Hello');
  });
});

// subtitles/subtitle-list-reads-typed-fields
it('keeps chapters and names from typed and legacy subtitle entries', async () => {
  const chapter = {
    index: 0,
    start: 0,
    end: 20,
    title: 'Opening',
  };
  const legacy = {
    kind: 'subtitles',
    lang: 'nld',
    label: 'full',
    file: other.url,
  };
  const item = {
    ...movie,
    chapters: [chapter],
    subtitles: [sign],
    tracks: [legacy],
  };

  await start({ playlist: [item] });

  expect(player.item()?.chapters).toEqual([chapter]);

  expect(player.subtitles()).toMatchObject([
    { language: 'eng', label: 'sign' },
    { language: 'nld', label: 'full' },
  ]);
});

// system-setup/subtitle-list-shape
it('lists a distinct ID, extension and variant for each sidecar', async () => {
  const tracks = [full, sign].map(({ url, label }) => ({
    file: url,
    kind: 'subtitles',
    language: 'eng',
    label,
  }));

  const item = { ...movie, tracks };

  await start({ playlist: [item] });

  const listed = player.subtitles();
  const ids = listed.map(({ id }) => id);

  expect(new Set(ids).size).toBe(2);
  expect(ids).not.toContain('');

  expect(listed).toMatchObject([
    { ext: 'ass', type: 'full' },
    { ext: 'ass', type: 'sign' },
  ]);
});

async function restoreStyle(account: MemoryStorageBackend) {
  await start({ subtitleStyleStore: new StorageBackedSubtitleStyleStore(account) });
  await vi.waitFor(() => expect(player.subtitleStyle()).toEqual(style));
}

// subtitles/style-fields-same-everywhere
it('applies the saved text, edge and both backgrounds to the current cue', async () => {
  storage.setJSON('subtitle-style', style);
  await restoreStyle(storage);
  player.addPlugin(subtitleOverlayPlugin);
  await player.ready();

  player.emit('subtitleCue', {
    cues: [{
      text: 'Hello',
      plainText: 'Hello',
      align: 'center',
      size: 100,
    }],
  });

  const text = player.container.querySelector<HTMLElement>('.subtitle-text');
  const area = player.container.querySelector<HTMLElement>('.subtitle-area');

  expect(area?.style.getPropertyValue('--subtitle-scale')).toBe('1.25');
  expect(text?.style.fontFamily).toBe('monospace');
  expect(text?.style.color).toBe('#FFFFFFCC');
  expect(text?.style.backgroundColor).toBe('#FF000099');
  expect(area?.style.backgroundColor).toBe('#0000FF66');
  expect(text?.style.textShadow).toBe('0px 0px 4px #000000CC');
});

// subtitles/style-preference-kept-and-synced
it('restores caption edits after restart and on another account client', async () => {
  const account = new MemoryStorageBackend();

  await start({ subtitleStyleStore: new StorageBackedSubtitleStyleStore(account) });
  await Promise.resolve();
  player.subtitleStyle(style);
  await vi.waitFor(() => expect(account.getJSON('subtitle-style')).toEqual(style));
  await player.dispose();
  await restoreStyle(account);
  await player.dispose();
  storage = new MemoryStorageBackend();
  await restoreStyle(account);

  expect(player.subtitleStyle()).toEqual(style);
});

function picture() {
  const callbacks = new Set<number>();
  const video = document.createElement('video');
  let serial = 0;

  Object.defineProperties(video, {
    videoWidth: { value: 1280 },
    videoHeight: { value: 720 },
    readyState: { value: 2 },
  });

  video.requestVideoFrameCallback = () => {
    callbacks.add(++serial);

    return serial;
  };

  video.cancelVideoFrameCallback = (id) => {
    callbacks.delete(id);
  };

  player.videoElement = video;

  vi.spyOn(player, 'videoRect').mockReturnValue({
    x: 0,
    y: 0,
    width: 1280,
    height: 720,
    scale: 1,
  });

  return callbacks;
}

// subtitles/old-render-loop-stops
it('clears the old masks and changes frame loops on the same compositor', async () => {
  await start();
  player.addPlugin(AssSubtitlesPlugin);
  await player.ready();

  const callbacks = picture();
  const plugin = player.getPlugin(AssSubtitlesPlugin);

  if (!plugin)
    throw new Error('ASS plugin missing');

  await plugin.subtitle(full.url);
  expect(callbacks).toEqual(new Set([1]));
  expect(masks.size).toBe(1);

  const loading = plugin.subtitle(sign.url);

  expect(callbacks.size).toBe(0);
  expect(masks.size).toBe(0);
  await loading;
  expect(callbacks).toEqual(new Set([2]));
  expect(masks.size).toBe(1);
  expect(surfaces.size).toBe(1);
});
