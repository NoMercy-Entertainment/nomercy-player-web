import { mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { afterEach, expect, it, vi } from 'vitest';
import { AudioElementBackend } from '../adapters/audio-backend/html5-audio';
import { NMMusicPlayer } from '../index';

const album = [
  { id: 'opening', url: 'https://example.com/opening.mp3' },
  { id: 'finale', url: 'https://example.com/finale.mp3' },
];

async function listen() {
  const host = mount('music');
  const backend = new AudioElementBackend(host);
  const audio = backend.mediaElement();
  const starts: { url: string; seconds: number }[] = [];

  vi.spyOn(audio, 'load').mockImplementation(() => {
    audio.dispatchEvent(new Event('loadedmetadata'));
  });

  vi.spyOn(audio, 'play').mockImplementation(async () => {
    starts.push({ url: audio.src, seconds: audio.currentTime });
    audio.dispatchEvent(new Event('playing'));
  });

  const player = new NMMusicPlayer(host.id).setup({ backendFactory: () => backend });

  await player.ready();

  return {
    player,
    starts,
    audio,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

// line-start/music-live-when-no-duration
it('A saved song with no length resumes at its saved second', async ({ onTestFinished }) => {
  const { player, starts, audio } = await listen();

  onTestFinished(() => player.dispose());
  vi.spyOn(audio, 'duration', 'get').mockReturnValue(Number.NaN);

  player.playNow(album, 'finale', { startAt: 37 });

  await vi.waitFor(() => expect(starts).toEqual([
    { url: 'https://example.com/finale.mp3', seconds: 37 },
  ]));

  expect(player.time()).toBe(37);
});

// picture/album-will-not-play
it('Selecting an album starts its first song', async ({ onTestFinished }) => {
  const { player, starts } = await listen();

  onTestFinished(() => player.dispose());
  player.playNow(album);

  await vi.waitFor(() => expect(starts).toEqual([
    { url: 'https://example.com/opening.mp3', seconds: 0 },
  ]));

  expect(player.playState()).toBe('playing');
});
