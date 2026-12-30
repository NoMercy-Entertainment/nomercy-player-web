import { mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NMVideoPlayer } from '../index';
import { desktopUiPlugin } from '../plugins/desktop-ui';

let player: NMVideoPlayer;

beforeEach(async () => {
  const host = mount('choices');

  vi.stubGlobal('ResizeObserver', class {
    constructor(private readonly resize: (entries: { contentRect: DOMRect }[]) => void) {}

    observe(): void {
      this.resize([{ contentRect: new DOMRect(0, 0, 1920, 1080) }]);
    }

    unobserve(): void {}
    disconnect(): void {}
  });

  player = new NMVideoPlayer(host.id).setup({});

  await player.addPlugin(desktopUiPlugin, {
    buttons: {
      quality: true,
      subtitles: true,
      chapterPrev: true,
      chapterNext: true,
    },
  }).ready();
});

afterEach(async () => {
  await player.dispose();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

function button(id: string) {
  const control = player.container.querySelector<HTMLButtonElement>(`#${id}`);

  if (!control)
    throw new Error(`Missing button ${id}`);

  return control;
}

function openQuality() {
  const levels = [2_000_000, 4_000_000].map((bitrate, index) => ({
    index,
    bitrate,
    label: '720p',
    height: 720,
    width: 1280,
  }));

  player.qualityLevels = () => levels;
  player.emit('levels', { levels });
  button('quality').click();

  return player.container.querySelectorAll('.quality-menu.is-open .language-button');
}

// quality/duplicates
it('Viewers can tell two 720p streams apart by bitrate', () => {
  const rows = openQuality();
  const labels = Array.from(rows, (row) =>
    row.textContent?.trim());

  expect(labels).toHaveLength(3);
  expect(labels[1]).toMatch(/\b2(?:[.,0 ]*0)?\s*[mk]?b/i);
  expect(labels[2]).toMatch(/\b4(?:[.,0 ]*0)?\s*[mk]?b/i);
});

// quality/early-selection
it('The quality picked before the list arrived is the only checked row', () => {
  player.quality(1);
  const rows = openQuality();
  const checked = Array.from(rows).filter((row) => row.classList.contains('is-active'));

  expect(checked).toEqual([button('quality-720-4000000')]);
});

// tracks/chapters
it('Chapter buttons appear when cues arrive and disappear when they leave', () => {
  const controls = [button('chapter-back'), button('chapter-forward')];
  const hidden = () => controls.map((control) => control.hidden);
  const chapters = ['Opening', 'Credits'].map((title, index) => ({
    title,
    index,
    start: index * 30,
    end: (index + 1) * 30,
  }));

  expect(hidden()).toEqual([true, true]);
  player.chapters = () => chapters;
  player.emit('chapters', { chapters });
  expect(hidden()).toEqual([false, false]);
  chapters.length = 0;
  player.emit('chapters', { chapters });
  expect(hidden()).toEqual([true, true]);
});

// tracks/dynamic-list
it('The open subtitle menu adds and removes choices without reopening', () => {
  const tracks = ['en', 'nl'].map((language) => ({
    id: language,
    language,
    label: language,
    url: `https://example.com/${language}.vtt`,
  }));
  const choices = () => Array.from(
    player.container.querySelectorAll('.subtitles-menu.is-open [id^="full-button-"]'),
    (row) => row.id,
  );

  player.subtitles = () => tracks.slice(0, 1);
  player.emit('subtitles', { tracks: player.subtitles() });
  button('subtitles').click();
  expect(choices()).toEqual(['full-button-en']);
  player.subtitles = () => tracks;
  player.emit('subtitles', { tracks });
  expect(choices()).toEqual(['full-button-en', 'full-button-nl']);
  tracks.shift();
  player.emit('subtitles', { tracks });
  expect(choices()).toEqual(['full-button-nl']);
});
