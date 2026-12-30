import { mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { afterEach, expect, it, vi } from 'vitest';
import { NMVideoPlayer } from '../index';
import { DesktopUiPlugin } from '../plugins';
import * as sprites from '../plugins/desktop-ui/helpers/sprite';

afterEach(() => {
  NMVideoPlayer._resetRegistry();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

function element(selector: string) {
  const match = document.querySelector<HTMLElement>(selector);

  if (!match)
    throw new Error(selector);

  return match;
}

async function timeline(seconds = 120) {
  const player = new NMVideoPlayer(mount('scrub').id).setup({});

  player.addPlugin(DesktopUiPlugin);
  await player.ready();

  const duration = vi.spyOn(player, 'duration').mockReturnValue(seconds);
  const bar = element('.slider-bar');
  const bounds = new DOMRect(100, 0, 200, 10);

  vi.spyOn(bar, 'getBoundingClientRect').mockReturnValue(bounds);
  player.emit('duration', { duration: seconds });

  function pointer(type: string, percent: number) {
    const clientX = bounds.left + bounds.width * percent / 100;

    bar.dispatchEvent(new MouseEvent(type, { clientX, bubbles: true }));
  }

  return {
    player,
    bar,
    duration,
    pointer,
  };
}

// access-and-input/progress-limit
it('The seek slider reports the end as 100 percent after duration arrives', async () => {
  const { player, bar, duration } = await timeline(0);

  duration.mockReturnValue(240);
  player.emit('duration', { duration: 240 });

  player.emit('time', {
    ...player.timeData(),
    position: 240,
    time: 240,
  });

  expect(bar.getAttribute('aria-valuemax')).toBe('100');
  expect(bar.getAttribute('aria-valuenow')).toBe('100');
});

// access-and-input/disabled-slider
it('A seek slider with no playable range reports disabled and stays out of Tab order', async () => {
  const { bar } = await timeline(0);

  expect(bar.tabIndex).toBeLessThan(0);
  expect(bar.getAttribute('aria-disabled')).toBe('true');
});

// access-and-input/seek-bounds
it('Releasing beyond either edge requests only times within the movie', async () => {
  const { player, pointer } = await timeline();
  const targets: number[] = [];

  player.on('beforeSeek', (event) => {
    targets.push(event.data.time);
    event.preventDefault();
  });

  for (const percent of [125, -25]) {
    pointer('mousedown', 50);
    pointer('mouseup', percent);
  }

  await vi.waitFor(() => expect(targets).toEqual([120, 0]));
});

// access-and-input/drag-speech
it('The slider announces the proposed time before the drag ends', async () => {
  const { bar, pointer } = await timeline();

  pointer('mousedown', 0);
  pointer('mousemove', 75);

  const proposed = bar.getAttribute('aria-valuetext');

  expect(proposed).toEqual(expect.stringMatching(/1:30|1 minute and 30 seconds/));
});

async function preview() {
  const { player, pointer } = await timeline();
  const sheet = 'https://example.com/sheet.jpg';
  const address = 'https://example.com/preview.vtt';
  const cues = sprites.parseSpriteVtt([
    'WEBVTT',
    '',
    '00:00:00.000 --> 00:01:00.000',
    'sheet.jpg#xywh=160,0,160,90',
    '',
    '00:01:00.000 --> 00:02:00.000',
    'sheet.jpg#xywh=0,90,160,90',
  ].join('\n'), address);

  vi.spyOn(sprites, 'loadSpriteSet').mockResolvedValue({ cues, spriteUrl: sheet });

  player.emit('item', {
    index: 0,
    item: {
      id: 'first',
      url: 'https://example.com/first.mp4',
      previewSpriteUrl: address,
    },
  });

  const image = element('.slider-pop-image');

  await vi.waitFor(() => expect(image.style.backgroundImage).toContain(sheet));
  pointer('mousemove', 25);
  expect(image.style.backgroundPosition).toMatch(/-160px -?0px/);

  return {
    player,
    pointer,
    image,
  };
}

// picture/multiple-rows
it('Scrubbing across rows moves the preview to the next row and first column', async () => {
  const { pointer, image } = await preview();

  pointer('mousemove', 75);

  expect(image.style.backgroundPosition).toMatch(/^-?0px -90px$/);
});

// picture/reset-preview
it('Scrubbing a movie without previews cannot show the previous sheet', async () => {
  const { player, pointer, image } = await preview();

  player.emit('item', {
    index: 1,
    item: { id: 'second', url: 'https://example.com/second.mp4' },
  });

  pointer('mousemove', 75);

  expect(image.style.backgroundImage).toBe('');
  expect(image.style.backgroundPosition).toBe('');
});
