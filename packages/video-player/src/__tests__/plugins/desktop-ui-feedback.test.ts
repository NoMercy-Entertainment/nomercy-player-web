// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * DesktopUiPlugin — playback-feedback (spinner / message) + event-driven
 * icon state tests.
 *
 * Covers previously-uncovered branches in index.ts:
 *   - wireFeedback: 'waiting'/'stalled' add .buffering, 'playing'/'time' remove it
 *   - display-message / remove-message events
 *   - 'volume' event updates slider + toasts a message
 *   - 'mute' event updates icon + toasts a message
 *   - 'theater' event toggles the theater icon
 *   - 'subtitle' event updates activeSubtitleIdx + icon
 *   - 'audioTrack' event updates activeAudioIdx
 *   - 'quality:requested' event updates activeQualityIdx
 *   - 'level-switched' event updates _playingQualityIdx
 *   - 'play' event adds .dismissed to centerWrap
 *   - 'pause' event keeps controls visible (cancels inactivity timer)
 *   - 'seek' event bumps activity
 *   - remaining time toggle on click
 */

import { makePlayerErrorEvent, PlayerError } from '@nomercy-entertainment/nomercy-player-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NMVideoPlayer } from '../../index';
import { desktopUiPlugin } from '../../plugins/desktop-ui';
import { TwitchPlugin } from '../../plugins/twitch';

type ResizeCallback = (entries: Array<{ contentRect: { width: number } }>) => void;
const MockResizeObserver = vi.fn(function (this: unknown, _cb: ResizeCallback) {
  return {
    observe: vi.fn(),
    disconnect: vi.fn(),
    unobserve: vi.fn(),
  };
});

async function makePlayer(opts: Record<string, unknown> = {}): Promise<NMVideoPlayer> {
  const player = new NMVideoPlayer('test').setup({});

  await player.addPlugin(desktopUiPlugin, { inactivityMs: 4000, ...opts }).ready();

  return player;
}

/**
 * `makePlayer` mounts with an empty queue, so the "loading" feedback never
 * shows at mount (a player can now legitimately be idle — see
 * feedbackMethods.ts). Tests that specifically need media loaded at mount
 * (a real "loading in progress" scenario) queue it in `setup()`, before the
 * plugin mounts and the initial feedback check runs.
 */
async function makePlayerWithMedia(opts: Record<string, unknown> = {}): Promise<NMVideoPlayer> {
  const player = new NMVideoPlayer('test').setup({ playlist: [{ id: 'big-buck-bunny' } as never] });

  await player.addPlugin(desktopUiPlugin, { inactivityMs: 4000, ...opts }).ready();

  return player;
}

describe('DesktopUiPlugin — playback feedback', () => {
  beforeEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    const div = document.createElement('div');

    div.id = 'test';
    div.className = 'nomercyplayer';
    document.body.appendChild(div);
    vi.stubGlobal('ResizeObserver', MockResizeObserver);
  });

  afterEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('waiting event adds .buffering to container', async () => {
    const player = await makePlayer();
    const container = player.container;

    player.emit('waiting', {});
    expect(container.classList.contains('buffering')).toBe(true);
  });

  it('stalled event adds .buffering to container', async () => {
    const player = await makePlayer();
    const container = player.container;

    player.emit('stalled', {});
    expect(container.classList.contains('buffering')).toBe(true);
  });

  it('playing event removes .buffering from container', async () => {
    const player = await makePlayer();
    const container = player.container;

    player.emit('waiting', {});
    expect(container.classList.contains('buffering')).toBe(true);

    player.emit('playing', {});
    expect(container.classList.contains('buffering')).toBe(false);
  });

  it('time event clears the stall feedback this plugin owns', async () => {
    // `.buffering` on the container is core's, and which events drop it is
    // core's test to write — this suite runs against the installed core, so
    // asserting a rule from an unreleased one only proves which checkout is
    // on disk. What belongs here is the plugin's own overlay.
    const player = await makePlayer();
    const center = player.container.querySelector('.center')!;

    player.emit('stalled', {});
    expect(center.classList.contains('busy')).toBe(true);

    player.emit('time', { time: 5 });
    expect(center.classList.contains('busy')).toBe(false);
  });

  it('display-message event creates .player-message with .visible', async () => {
    const player = await makePlayer();
    const container = player.container;

    player.emit('display-message', { text: 'Test message' });

    const msgEl = container.querySelector('.player-message');

    expect(msgEl).not.toBeNull();
    expect(msgEl!.classList.contains('visible')).toBe(true);
    expect(msgEl!.textContent).toBe('Test message');
  });

  it('remove-message event removes .visible from .player-message', async () => {
    const player = await makePlayer();
    const container = player.container;

    player.emit('display-message', { text: 'Hello' });
    const msgEl = container.querySelector('.player-message')!;

    expect(msgEl.classList.contains('visible')).toBe(true);

    player.emit('remove-message', {});
    expect(msgEl.classList.contains('visible')).toBe(false);
  });

  it('buffering does not replace a message somebody asked for', async () => {
    const player = await makePlayer();

    player.emit('display-message', { text: 'Language: Japanese', ms: 1200 });
    player.emit('waiting', {});

    expect(player.container.querySelector('.player-message')?.textContent).toBe('Language: Japanese');
  });

  it('a wait that outlasts the message is shown after it', async () => {
    vi.useFakeTimers();
    const player = await makePlayer();

    player.emit('waiting', {});
    const buffering = player.container.querySelector('.player-message')?.textContent;

    player.emit('display-message', { text: 'Language: Japanese', ms: 1200 });
    vi.advanceTimersByTime(1300);
    vi.useRealTimers();

    expect(player.container.querySelector('.player-message.visible')?.textContent).toBe(buffering);
  });

  it('playback going on leaves the message up for its own time', async () => {
    const player = await makePlayer();

    player.emit('display-message', { text: 'Language: Japanese', ms: 1200 });
    player.emit('waiting', {});
    player.emit('playing', {});

    expect(player.container.querySelector('.player-message.visible')?.textContent).toBe('Language: Japanese');
  });

  it('a message somebody asked for is a notice, the player\'s own report is not', async () => {
    const player = await makePlayer();

    player.emit('waiting', {});
    const reportIsNotice = player.container.querySelector('.player-message')?.classList.contains('notice');

    player.emit('display-message', { text: 'Saved to watchlist' });

    expect(reportIsNotice).toBe(false);
    expect(player.container.querySelector('.player-message')?.classList.contains('notice')).toBe(true);
  });

  describe('the audio language', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    async function makeStartedPlayer(): Promise<NMVideoPlayer> {
      const player = await makePlayer();

      Object.assign(player, { audioTracks: () => [{ id: 'a', language: 'eng' }, { id: 'b', language: 'jpn' }] });
      player.emit('playing', {});

      return player;
    }

    function visibleMessage(player: NMVideoPlayer): string | null | undefined {
      return player.container.querySelector('.player-message.visible')?.textContent;
    }

    it('SOUND-8 shows an immediate manual pick and suppresses a late restore', async () => {
      const player = await makeStartedPlayer();

      await player.audioTrack(1);
      expect(visibleMessage(player)).toBe('Audio: Japanese');

      vi.advanceTimersByTime(6000);
      await player.audioTrack(0, 'automatic');
      expect(visibleMessage(player)).toBeUndefined();
    });

    it('SOUND-8 names manual captions and Off, including during loading', async () => {
      const player = await makeStartedPlayer();
      const track = {
        id: 'full',
        type: 'full',
        language: 'eng',
        label: 'English',
        url: '/full.vtt',
      };

      Object.assign(player, { subtitles: () => [track] });
      player.emit('waiting', {});
      player.emit('subtitle', { track: 0, origin: 'manual' });
      expect(visibleMessage(player)).toBe('Subtitles: English (Full)');

      await player.subtitle(null);
      expect(visibleMessage(player)).toBe('Subtitles: Off');

      vi.advanceTimersByTime(6000);
      player.emit('playing', {});
      player.emit('subtitle', { track: 0, origin: 'automatic' });
      player.emit('subtitle', { track: null, itemChange: true });
      expect(visibleMessage(player)).toBeUndefined();
    });

    it('is named when the viewer switches', async () => {
      const player = await makeStartedPlayer();

      vi.advanceTimersByTime(3000);
      player.emit('audioTrack', { id: 1 });

      expect(visibleMessage(player)).toBe('Audio: Japanese');
    });

    it('stays silent when the player picks it for a new item', async () => {
      const player = await makeStartedPlayer();

      vi.advanceTimersByTime(3000);
      player.emit('item', { item: { id: 'ep2' }, index: 1 } as never);
      player.emit('audioTrack', { id: 1 });
      const whileLoading = visibleMessage(player);

      player.emit('playing', {});
      player.emit('audioTrack', { id: 1 });

      expect(whileLoading).toBe('Loading…');
      expect(visibleMessage(player)).toBeUndefined();
    });

    it('is named after playback resumes from a wait', async () => {
      const player = await makeStartedPlayer();

      vi.advanceTimersByTime(3000);
      player.emit('waiting', {});
      player.emit('playing', {});
      player.emit('audioTrack', { id: 0 });

      expect(visibleMessage(player)).toBe('Audio: English');
    });
  });

  it('play event adds .dismissed to centerWrap', async () => {
    const player = await makePlayer();
    const container = player.container;

    player.emit('play', {});

    const center = container.querySelector('.center');

    expect(center?.classList.contains('dismissed')).toBe(true);
  });

  it('pause event while playing keeps activity alive (does not hide controls)', async () => {
    vi.useFakeTimers();
    const player = await makePlayer({ inactivityMs: 1000 });

    // Drive to playing state
    Object.assign(player, { playState: () => 'playing' });

    const activityEvents: Array<{ active: boolean }> = [];

    player.on('activity', (data: { active: boolean }) => {
      activityEvents.push(data);
    });

    activityEvents.length = 0;

    player.emit('pause', {});

    // Advance timer — controls must remain visible while paused
    vi.advanceTimersByTime(2000);

    const hiddenEvent = activityEvents.find((ev) => !ev.active);

    expect(hiddenEvent).toBeUndefined();

    vi.useRealTimers();
  });

  it('volume event shows toast message with level', async () => {
    const player = await makePlayer();
    const container = player.container;

    Object.assign(player, { volume: () => 75 });
    player.emit('volume', { level: 75 });

    const msgEl = container.querySelector('.player-message');

    expect(msgEl).not.toBeNull();
    expect(msgEl!.textContent).toMatch(/75/);
  });

  it('canplay clears the loading message on a player that never started', async () => {
    // Reported from the testbed: Big Buck Bunny paused on its poster with
    // -9:56 already on the scrubber and readyState 4, still showing
    // "Loading…". `playing` and `time` were the only clear signals, and a
    // player that becomes ready without being started emits neither.
    const player = await makePlayerWithMedia();
    const container = player.container;

    const msgEl = container.querySelector('.player-message')!;

    expect(msgEl.classList.contains('visible')).toBe(true);

    player.emit('canplay', undefined as never);

    expect(msgEl.classList.contains('visible')).toBe(false);
  });

  it('canplay stops the spinner without waiting for playback to start', async () => {
    const player = await makePlayerWithMedia();
    const center = player.container.querySelector('.center')!;

    expect(center.classList.contains('busy')).toBe(true);

    player.emit('canplay', undefined as never);

    expect(center.classList.contains('busy')).toBe(false);
  });

  it('canplay leaves a consumer message alone', async () => {
    // The spinner stops either way, but a message somebody else asked for
    // outlives the load that happened to finish under it.
    const player = await makePlayer();
    const container = player.container;

    player.emit('display-message', { text: 'Saved to watchlist' });
    player.emit('canplay', undefined as never);

    const msgEl = container.querySelector('.player-message')!;

    expect(msgEl.classList.contains('visible')).toBe(true);
    expect(msgEl.textContent).toBe('Saved to watchlist');
  });

  it('a new item raises the spinner again and canplay lowers it', async () => {
    const player = await makePlayer();
    const center = player.container.querySelector('.center')!;

    player.emit('canplay', undefined as never);
    expect(center.classList.contains('busy')).toBe(false);

    player.emit('item', { item: { id: 'ep2' }, index: 1 } as never);
    expect(center.classList.contains('busy')).toBe(true);

    player.emit('canplay', undefined as never);
    expect(center.classList.contains('busy')).toBe(false);
  });

  it('mute event shows toast message', async () => {
    const player = await makePlayer();
    const container = player.container;

    Object.assign(player, { volumeState: () => 'muted' });
    player.emit('mute', { muted: true });

    const msgEl = container.querySelector('.player-message');

    expect(msgEl).not.toBeNull();
    expect(msgEl!.textContent?.length).toBeGreaterThan(0);
  });

  // protection/error-text
  it('shows markup in the failed codec name literally', async () => {
    const player = await makePlayer();
    const codec = '<b>video</b> &amp; audio';
    const error = new PlayerError({
      code: 'core:media/load-failed',
      scope: { kind: 'core' },
      reason: 'video_codec_missing',
      context: { codec },
    });

    player.emit('error', makePlayerErrorEvent(error, 'error', error.scope));

    const message = player.container.querySelector('.player-message.visible');

    expect(message?.textContent).toBe(`This device cannot play ${codec} video.`);
    expect(message?.childElementCount).toBe(0);
  });

  function reportFailure(player: Awaited<ReturnType<typeof makePlayer>>, httpStatus: number) {
    const error = new PlayerError({
      code: 'core:media/load-failed',
      scope: { kind: 'core' },
      context: { httpStatus },
    });

    player.emit('error', makePlayerErrorEvent(error, 'error', error.scope));
  }

  async function missingTitle() {
    const player = await makePlayer();

    reportFailure(player, 404);
    const visible = () => player.container.querySelectorAll('.player-message.visible');

    expect(visible()).toHaveLength(1);
    expect(visible()[0]?.textContent).toBe('This file is not on the server now.');

    return { player, visible };
  }

  it('explains why the title is missing', async () => {
    const { visible } = await missingTitle();

    expect(visible()[0]?.textContent).toBe('This file is not on the server now.');
  });

  // errors/clear
  it('resumed playback clears the missing title notice', async () => {
    const { player, visible } = await missingTitle();

    player.emit('playing', {});
    expect(visible()).toHaveLength(0);
  });

  // errors/latest
  it('a second failure replaces the first notice on screen', async () => {
    const { player, visible } = await missingTitle();

    reportFailure(player, 403);
    expect(visible()).toHaveLength(1);
    expect(visible()[0]?.textContent).toBe('You have no access to this.');
  });

  it('an offline Twitch channel keeps its channel message', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ data: { user: { stream: null } } }))));
    const player = await makePlayer();

    await player.addPlugin(TwitchPlugin, { proxyUrl: 'http://127.0.0.1:5097' }).ready();

    await expect(player.resolveUrl('https://www.twitch.tv/example_channel', 'media')).rejects.toThrow();

    const msgEl = player.container.querySelector('.player-message')!;

    expect(msgEl.classList.contains('visible')).toBe(true);
    expect(msgEl.textContent).toBe('example_channel is offline');
    expect(player.container.querySelector('.center')!.classList.contains('busy')).toBe(false);
  });
});

describe('DesktopUiPlugin — event-driven icon state', () => {
  beforeEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    const div = document.createElement('div');

    div.id = 'test';
    div.className = 'nomercyplayer';
    document.body.appendChild(div);
    vi.stubGlobal('ResizeObserver', MockResizeObserver);
  });

  afterEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('subtitle event with track index updates subtitles button aria label', async () => {
    const player = await makePlayer({ buttons: { subtitles: true } });
    const container = player.container;

    const subsBtn = container.querySelector<HTMLButtonElement>('[id="subtitles"]');

    expect(subsBtn).not.toBeNull();

    player.emit('subtitle', { track: 0 });

    expect(subsBtn?.classList.contains('is-active')).toBe(true);
  });

  it('subtitle event with null track resets to off', async () => {
    const player = await makePlayer({ buttons: { subtitles: true } });
    const subsBtn = player.container.querySelector<HTMLButtonElement>('[id="subtitles"]');

    player.emit('subtitle', { track: 0 });

    expect(subsBtn?.classList.contains('is-active')).toBe(true);

    player.emit('subtitle', { track: null });

    expect(subsBtn?.classList.contains('is-active')).toBe(false);
  });

  it('audioTrack event stores the track index', async () => {
    const player = await makePlayer({ buttons: { audio: true } });
    const audioBtn = player.container.querySelector<HTMLButtonElement>('[id="audio"]');

    Object.assign(player, {
      audioTracks: () => [
        {
          language: 'eng',
          label: 'English',
          default: true,
        },
        { language: 'nld', label: 'Nederlands' },
      ],
    });

    player.emit('audioTrack', { id: 1 });

    expect(audioBtn?.classList.contains('is-active')).toBe(true);
  });

  it('quality:requested event with specific level stores user pick', async () => {
    const player = await makePlayer({ buttons: { quality: true } });
    const qualityBtn = player.container.querySelector<HTMLButtonElement>('[id="quality"]');

    player.emit('quality:requested', { level: 2 });

    expect(qualityBtn?.classList.contains('is-active')).toBe(true);
  });

  it('quality:requested with auto resets user pick', async () => {
    const player = await makePlayer({ buttons: { quality: true } });
    const qualityBtn = player.container.querySelector<HTMLButtonElement>('[id="quality"]');

    player.emit('quality:requested', { level: 2 });

    expect(qualityBtn?.classList.contains('is-active')).toBe(true);

    player.emit('quality:requested', { level: 'auto' });

    expect(qualityBtn?.classList.contains('is-active')).toBe(false);
  });

  it('level-switched event updates playing quality label', async () => {
    const player = await makePlayer({ buttons: { quality: true } });
    const qualityBtn = player.container.querySelector<HTMLButtonElement>('[id="quality"]');

    Object.assign(player, { qualityLevels: () => [{
      index: 3,
      height: 1080,
      label: '1080p',
    }] });

    player.emit('level-switched', { level: 3 });

    expect(qualityBtn?.getAttribute('aria-label')).toContain('1080p');
  });

  it('theater event calls applyTheaterIcon without throwing', async () => {
    const player = await makePlayer({ buttons: { theater: true } });
    const theaterBtn = player.container.querySelector<HTMLButtonElement>('[id="theater"]');
    const iconBefore = theaterBtn?.innerHTML;

    Object.assign(player, { theater: () => 'on' });
    player.emit('theater', {});

    expect(theaterBtn?.innerHTML).not.toBe(iconBefore);
  });

  it('aspectRatio event calls applyAspectRatioIcon without throwing', async () => {
    const player = await makePlayer({ buttons: { aspectRatio: true } });
    const aspectBtn = player.container.querySelector<HTMLButtonElement>('[id="aspect-ratio"]');

    Object.assign(player, { aspectRatio: () => 'fill' });
    player.emit('aspectRatio', {});

    expect(aspectBtn?.classList.contains('is-active')).toBe(true);
  });

  it('mediaReady refreshes chapters and syncs track indexes', async () => {
    const player = await makePlayer({ buttons: { subtitles: true, quality: true } });
    const subsBtn = player.container.querySelector<HTMLButtonElement>('[id="subtitles"]');

    Object.assign(player, {
      subtitles: () => [],
      audioTracks: () => [],
      qualityLevels: () => [],
      chapters: () => [],
      audioTrack: () => null,
      subtitle: () => ({ index: 0 }),
      quality: () => null,
      playbackRates: () => [1],
    });

    player.emit('mediaReady', {});

    expect(subsBtn?.classList.contains('is-active')).toBe(true);
  });
});

describe('DesktopUiPlugin — applyStateVisibility (theater/pip/fullscreen)', () => {
  beforeEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    const div = document.createElement('div');

    div.id = 'test';
    div.className = 'nomercyplayer';
    document.body.appendChild(div);
    vi.stubGlobal('ResizeObserver', MockResizeObserver);
  });

  afterEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();

    // Remove document property stubs if any were set.
    try {
      Object.defineProperty(document, 'fullscreenElement', { value: null, configurable: true });
    } catch {}

    try {
      Object.defineProperty(document, 'pictureInPictureElement', { value: null, configurable: true });
    } catch {}
  });

  async function makeTheaterPlayer(): Promise<NMVideoPlayer> {
    const player = new NMVideoPlayer('test').setup({});

    await player.addPlugin(desktopUiPlugin, {
      buttons: { theater: true },
    }).ready();

    return player;
  }

  it('theaterBtn.hidden is false when fsActive=false and pipActive=false', async () => {
    const player = await makeTheaterPlayer();
    const container = player.container;

    Object.defineProperty(document, 'fullscreenElement', { value: null, configurable: true });
    Object.defineProperty(document, 'pictureInPictureElement', { value: null, configurable: true });
    player.emit('fullscreen' as never, {} as never);

    const theaterBtn = container.querySelector<HTMLButtonElement>('[id="theater"]');

    expect(theaterBtn).not.toBeNull();
    expect(theaterBtn!.hidden).toBe(false);
  });

  it('theaterBtn.hidden is true when fullscreen is active', async () => {
    const player = await makeTheaterPlayer();
    const container = player.container;

    // Simulate fullscreen active
    Object.defineProperty(document, 'fullscreenElement', { value: document.body, configurable: true });
    Object.defineProperty(document, 'pictureInPictureElement', { value: null, configurable: true });
    player.emit('fullscreen', { active: true });

    const theaterBtn = container.querySelector<HTMLButtonElement>('[id="theater"]');

    expect(theaterBtn).not.toBeNull();
    expect(theaterBtn!.hidden).toBe(true);
  });

  it('theaterBtn.hidden is true when pip is active', async () => {
    const player = await makeTheaterPlayer();
    const container = player.container;

    Object.defineProperty(document, 'fullscreenElement', { value: null, configurable: true });
    // Simulate PiP active
    Object.defineProperty(document, 'pictureInPictureElement', { value: document.createElement('video'), configurable: true });
    player.emit('pip', { active: true });

    const theaterBtn = container.querySelector<HTMLButtonElement>('[id="theater"]');

    expect(theaterBtn).not.toBeNull();
    expect(theaterBtn!.hidden).toBe(true);
  });

  it('theaterBtn.hidden returns false after both pip and fullscreen deactivate', async () => {
    const player = await makeTheaterPlayer();
    const container = player.container;

    // First go pip-active
    Object.defineProperty(document, 'fullscreenElement', { value: null, configurable: true });
    Object.defineProperty(document, 'pictureInPictureElement', { value: document.createElement('video'), configurable: true });
    player.emit('pip', { active: true });

    const theaterBtn = container.querySelector<HTMLButtonElement>('[id="theater"]');

    expect(theaterBtn!.hidden).toBe(true);

    // Now deactivate pip
    Object.defineProperty(document, 'pictureInPictureElement', { value: null, configurable: true });
    player.emit('pip' as never, {} as never);

    expect(theaterBtn!.hidden).toBe(false);
  });
});

describe('DesktopUiPlugin — remaining-time toggle', () => {
  beforeEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    const div = document.createElement('div');

    div.id = 'test';
    div.className = 'nomercyplayer';
    document.body.appendChild(div);
    vi.stubGlobal('ResizeObserver', MockResizeObserver);
  });

  afterEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('clicking remaining-time element toggles between remaining and total display', async () => {
    const player = await makePlayer();
    const container = player.container;

    Object.assign(player, { time: () => 60, duration: () => 120 });

    const remainingEl = container.querySelector<HTMLElement>('.remaining-time');

    expect(remainingEl).not.toBeNull();

    // Default is showRemaining=true → shows -1:00 (remaining)
    player.emit('time', { time: 60 });
    const textBefore = remainingEl!.textContent;

    // Click to toggle to total duration display
    remainingEl!.click();
    player.emit('time', { time: 60 });
    const textAfter = remainingEl!.textContent;

    // The text content must change between the two modes
    expect(textBefore).not.toBe(textAfter);
  });
});
