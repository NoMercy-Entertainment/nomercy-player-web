import { afterEach, expect, it, vi } from 'vitest';
import { NMMusicPlayer, PlayState } from '../index';
import { LyricsPlugin } from '../plugins/lyrics';
import { MediaSessionPlugin } from '../plugins/media-session';
import { makeFakeBackend } from './helpers/fakeTransitionBackend';

function track(id: string) {
  return {
    id,
    name: id,
    artist: `Group ${id}`,
    album: `Record ${id}`,
    url: `http://localhost/${id}.mp3`,
    lyricsUrl: `http://localhost/${id}.lrc`,
  };
}

const first = track('Dawn');
const second = track('Dusk');
const lines = '[00:01.00]First line\n[00:04.00]Next line';
let active: NMMusicPlayer | undefined;

afterEach(async () => {
  await active?.dispose();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

async function setup() {
  const container = document.createElement('div');
  const backend = makeFakeBackend();
  const session = {
    playbackState: 'none',
    position: 0,
    setActionHandler: vi.fn(),
    setPositionState(state: MediaPositionState) {
      this.position = state.position ?? 0;
    },
  };

  vi.stubGlobal('navigator', { mediaSession: session });
  container.id = 'lyrics-progress';
  document.body.append(container);
  backend.length = 100;

  const player = new NMMusicPlayer(container.id).setup({ backendFactory: () => backend });

  active = player;
  player.addPlugin(MediaSessionPlugin);
  player.addPlugin(LyricsPlugin);
  await player.ready();

  return {
    player,
    backend,
    session,
    lyrics: player.getPlugin(LyricsPlugin),
    media: player.getPlugin(MediaSessionPlugin),
  };
}

function requests() {
  const urls: string[] = [];

  vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
    const url = input instanceof Request
      ? input.url
      : String(input);

    urls.push(url);

    return new Response(lines);
  });

  return urls;
}

// system-media/radio-title
it('the app receives a radio title with its punctuation intact', async () => {
  const { player, media } = await setup();
  const station = {
    id: 'radio',
    name: 'Evening radio',
    url: 'http://localhost/radio',
  };
  const name = 'Side A: "Rain; Wind" — Rock & Roll / 2=2!';

  player.queue([station]);
  await player.item(station);
  player.emit('item', { item: { ...station, name }, index: 0 });

  expect(media?.metadata()?.title).toBe(name);
});

// controls-2/music-info-out-of-date
it('song information follows the selected track', async () => {
  requests();

  const { player, media } = await setup();

  player.queue([first, second]);
  await player.item(first);
  expect(media?.metadata()?.title).toBe(first.name);
  await player.item(second);

  expect(media?.metadata()).toMatchObject({
    title: second.name,
    artist: second.artist,
    album: second.album,
  });
});

// sound-queue/status-not-updated-on-track-change
it('a new title shows the new position and playback state together', async () => {
  requests();

  const { player, backend, session, media } = await setup();

  player.queue([first, second]);
  await player.item(first);
  await player.play();
  backend.fire('play');
  backend.position = 42;
  backend.fire('durationchange');
  backend.fire('timeupdate');
  expect(session.position).toBe(42);
  backend.position = 0;
  await player.item(second, { autoplay: true });
  backend.fire('play');

  expect(media?.metadata()?.title).toBe(second.name);
  expect(session.playbackState).toBe('playing');
  expect(session.position).toBe(0);
});

// controls-1/lyrics-fetched-once
it('each song change sends one lyrics request', async () => {
  const urls = requests();
  const { player, lyrics } = await setup();

  player.queue([first, second]);
  await player.item(first);
  await vi.waitFor(() => expect(lyrics?.all()).toHaveLength(2));
  await player.item(second);
  await vi.waitFor(() => expect(lyrics?.all()).toHaveLength(2));
  expect(urls).toEqual([first.lyricsUrl, second.lyricsUrl]);
});

function openView(player: NMMusicPlayer) {
  const counts: number[] = [];

  player.on(LyricsPlugin, 'loaded', ({ count }) =>
    counts.push(count));

  return counts;
}

// subtitles/lyrics-fetched-once
it('two lyric views share one request and cancel the previous song', async () => {
  const pending: Request[] = [];
  const replies: Array<(response: Response) => void> = [];

  vi.stubGlobal('fetch', (input: RequestInfo | URL, options?: RequestInit) => {
    pending.push(new Request(input, options));

    return new Promise<Response>((resolve) => {
      replies.push(resolve);
    });
  });

  const { player, lyrics } = await setup();
  const panel = openView(player);
  const overlay = openView(player);

  player.queue([first, second]);
  await player.item(first);
  await vi.waitFor(() => expect(pending).toHaveLength(1));
  await player.item(second);
  await vi.waitFor(() => expect(pending).toHaveLength(2));
  replies[1]?.(new Response(lines));
  await vi.waitFor(() => expect(panel).toEqual([2]));
  expect(overlay).toEqual([2]);
  replies[0]?.(new Response('[00:01.00]Old line'));
  expect(lyrics?.all()[0]?.payload.text).toBe('First line');
  expect(pending.map((request) => request.url)).toEqual([first.lyricsUrl, second.lyricsUrl]);
  expect(pending[0]?.signal.aborted).toBe(true);
});

// subtitles/lyrics-follow-remote-session
it('a silent mirror advances lyrics from remote time events', async () => {
  requests();

  const { player, lyrics } = await setup();

  player.emit('item', { item: second, index: 1 });
  await vi.waitFor(() => expect(lyrics?.all()).toHaveLength(2));

  function mirror(time: number) {
    player.emit('time', {
      time,
      position: time,
      duration: 100,
      remaining: 100 - time,
      percentage: time,
      buffered: 0,
    });
  }

  mirror(2);
  expect(lyrics?.current()?.text).toBe('First line');
  mirror(5);
  expect(lyrics?.current()?.text).toBe('Next line');
  expect(player.playState()).not.toBe(PlayState.PLAYING);
});
