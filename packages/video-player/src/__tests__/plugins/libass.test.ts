import { expect, it, vi } from 'vitest';
import { NMVideoPlayer } from '../../index';
import { AssSubtitlesPlugin } from '../../plugins/ass-subtitles';

const calls = vi.hoisted(() => ({
  clear: vi.fn(),
  load: vi.fn(),
  close: vi.fn(),
  dispose: vi.fn(),
}));

vi.mock('@nomercy-entertainment/nomercy-libass', () => ({
  createLibassEngine: async () => ({
    loadTrack: calls.load,
    clearTrack: vi.fn(),
    close: calls.close,
    setFontScale: vi.fn(),
    on: () => vi.fn(),
  }),
  MaskCompositor: class {
    clear = calls.clear;
    dispose = calls.dispose;
  },
  RendererError: class extends Error {},
}));

it('follows the selected file across episodes, cancels stale loads and clears synchronously', async () => {
  const host = document.createElement('div');

  host.id = 'libass-test';
  document.body.appendChild(host);
  const player = new NMVideoPlayer('libass-test').setup({});

  try {
    player.addPlugin(AssSubtitlesPlugin);
    await player.ready();
    expect(player.getPlugin(AssSubtitlesPlugin)).toBeInstanceOf(AssSubtitlesPlugin);

    const select = (url: string) => {
      vi.spyOn(player, 'subtitles').mockReturnValue([{
        id: 'en',
        language: 'en',
        label: 'English',
        url,
      }]);

      player.emit('subtitle', { track: 0 });
    };

    select('https://example.test/one.ass');
    await vi.waitFor(() => expect(calls.load).toHaveBeenCalledOnce());
    const signal = calls.load.mock.calls.at(0)?.at(1);

    select('https://example.test/stale.ass');
    select('https://example.test/new.ssa');
    expect(signal.aborted).toBe(true);
    await vi.waitFor(() => expect(calls.load).toHaveBeenCalledTimes(2));

    expect(calls.load).toHaveBeenLastCalledWith(expect.objectContaining({
      source: { kind: 'url', url: 'https://example.test/new.ssa' },
    }), expect.anything());

    calls.clear.mockClear();
    player.emit('subtitle', { track: null });
    expect(calls.clear).toHaveBeenCalledOnce();
  } finally {
    await player.dispose();
    vi.restoreAllMocks();
  }

  expect(calls.close).toHaveBeenCalledOnce();
  expect(calls.dispose).toHaveBeenCalledOnce();
});
