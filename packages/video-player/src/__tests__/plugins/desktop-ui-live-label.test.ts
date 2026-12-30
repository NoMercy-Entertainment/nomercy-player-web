// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** A live source says LIVE in the time slot, draws the bar over its live window, and has a way back to the live edge. */

import type { IVideoPlayer } from '../../types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Html5VideoBackend } from '../../adapters/video-backend/html5';
import { NMVideoPlayer } from '../../index';
import { DesktopUiPlugin, desktopUiPlugin } from '../../plugins/desktop-ui';
import enBundle from '../../plugins/desktop-ui/i18n/en';

const MockResizeObserver = vi.fn(function (this: unknown) {
  return {
    observe: vi.fn(),
    disconnect: vi.fn(),
    unobserve: vi.fn(),
  };
});

class LiveBackend extends Html5VideoBackend {
  liveNow = false;

  override isLive(): boolean {
    return this.liveNow || super.isLive();
  }

  goLive(live: boolean): void {
    this.liveNow = live;
    this.emit('live', { live });
  }
}

function windowOf(start: number, end: number): TimeRanges {
  return {
    length: 1,
    start: () => start,
    end: () => end,
  } as TimeRanges;
}

describe('DesktopUiPlugin — live', () => {
  let player: IVideoPlayer;
  let backend: LiveBackend;

  beforeEach(async () => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    const div = document.createElement('div');

    div.id = 'test';
    document.body.appendChild(div);
    vi.stubGlobal('ResizeObserver', MockResizeObserver);
    backend = new LiveBackend(div);
    player = new NMVideoPlayer('test').setup({ backendFactory: () => backend }) as unknown as IVideoPlayer;
    player.backend();
    await player.addPlugin(desktopUiPlugin).ready();
  });

  afterEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  const timeSlot = (): string => document.querySelector('.remaining-time')?.textContent ?? '';
  const fillWidth = (): string => document.querySelector<HTMLElement>('.slider-progress')?.style.width ?? '';
  const bufferWidth = (): string => document.querySelector<HTMLElement>('.slider-buffer')?.style.width ?? '';

  it('grows the buffer fill on progress while the video stays paused', () => {
    const video = backend.mediaElement();

    vi.spyOn(video, 'duration', 'get').mockReturnValue(100);
    const buffered = vi.spyOn(video, 'buffered', 'get').mockReturnValue(windowOf(0, 20));

    video.dispatchEvent(new Event('timeupdate'));
    expect(bufferWidth()).toBe('20%');

    buffered.mockReturnValue(windowOf(0, 40));
    video.dispatchEvent(new Event('progress'));

    expect(video.paused).toBe(true);
    expect(bufferWidth()).toBe('40%');
  });

  it('draws one buffered second out of 100 as one percent', () => {
    const video = backend.mediaElement();

    vi.spyOn(video, 'duration', 'get').mockReturnValue(100);
    vi.spyOn(video, 'buffered', 'get').mockReturnValue(windowOf(0, 1));
    video.dispatchEvent(new Event('timeupdate'));

    expect(bufferWidth()).toBe('1%');
  });

  it('ignores a seek bar click before the timeline is available', async () => {
    await player.time(10);
    const slider = document.querySelector<HTMLElement>('.slider-bar');
    const seek = vi.fn();

    player.on('seek', seek);
    slider?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 100 }));
    slider?.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: 100 }));
    await new Promise<void>((resolve) => setImmediate(resolve));

    expect(seek).not.toHaveBeenCalled();
    expect(player.time()).toBe(10);
  });

  it('draws an infinite native stream over its moving seekable window', () => {
    const video = backend.mediaElement();

    vi.spyOn(video, 'duration', 'get').mockReturnValue(Infinity);
    vi.spyOn(video, 'seekable', 'get').mockReturnValue(windowOf(100, 200));
    video.currentTime = 125;
    video.dispatchEvent(new Event('timeupdate'));

    expect(timeSlot()).toBe(enBundle['plugin.desktop-ui.time.live']);
    expect(player.duration()).toBe(0);
    expect(fillWidth()).toBe('25%');

    video.currentTime = 150;
    video.dispatchEvent(new Event('timeupdate'));

    expect(fillWidth()).toBe('50%');
  });

  it('shows the LIVE label for a live source even when the duration is a finite number', () => {
    backend.goLive(true);
    player.emit('duration', { duration: 6 });

    expect(timeSlot()).toBe(enBundle['plugin.desktop-ui.time.live']);
  });

  it('shows the LIVE label for an Infinity duration, as before', () => {
    player.emit('duration', { duration: Number.POSITIVE_INFINITY });

    expect(timeSlot()).toBe(enBundle['plugin.desktop-ui.time.live']);
  });

  it('keeps the remaining time for a recorded source', () => {
    player.emit('duration', { duration: 125 });

    expect(timeSlot()).toBe('-2:05');
  });

  it('draws the bar over the live window, not over the moving duration', () => {
    vi.spyOn(player, 'seekable').mockReturnValue(windowOf(100, 200));
    backend.goLive(true);
    player.emit('duration', { duration: 6 });

    player.emit('time', { time: 150 } as never);

    expect(fillWidth()).toBe('50%');
  });

  it('puts a viewer at the live edge on the label click', () => {
    vi.spyOn(player, 'seekable').mockReturnValue(windowOf(100, 200));
    const seek = vi.spyOn(player, 'time').mockResolvedValue(undefined as never);

    backend.goLive(true);
    player.emit('duration', { duration: 6 });

    document.querySelector<HTMLElement>('.remaining-time')!.click();

    expect(seek).toHaveBeenCalledWith(200);
  });

  it('maps a scrub position onto the live window', () => {
    vi.spyOn(player, 'seekable').mockReturnValue(windowOf(100, 200));
    backend.goLive(true);
    const bar = document.querySelector<HTMLElement>('.slider-bar')!;

    vi.spyOn(bar, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 200 } as DOMRect);
    const plugin = player.getPlugin(DesktopUiPlugin) as unknown as { getScrubTime: (event: Event) => { scrubTimePlayer: number } };

    const scrub = plugin.getScrubTime(new MouseEvent('mousemove', { clientX: 50 }));

    expect(scrub.scrubTimePlayer).toBe(125);
  });

  it('does not toggle remaining/total for a live source', () => {
    vi.spyOn(player, 'seekable').mockReturnValue(windowOf(100, 200));
    vi.spyOn(player, 'time').mockResolvedValue(undefined as never);
    backend.goLive(true);
    player.emit('duration', { duration: 6 });

    document.querySelector<HTMLElement>('.remaining-time')!.click();

    expect(timeSlot()).toBe(enBundle['plugin.desktop-ui.time.live']);
  });

  it('uses the configured distance behind live in seconds', () => {
    vi.spyOn(player, 'seekable').mockReturnValue(windowOf(100, 200));
    backend.goLive(true);
    Object.assign(player, { options: { liveBehindSeconds: 2 } });
    player.emit('duration', { duration: 6 });
    player.emit('time', { ...player.timeData(), time: 197 });

    expect(document.querySelector('.remaining-time')?.classList.contains('behind-live')).toBe(true);
  });

  it('marks the label as behind the edge once the viewer falls back', () => {
    vi.spyOn(player, 'seekable').mockReturnValue(windowOf(100, 200));
    backend.goLive(true);
    player.emit('duration', { duration: 6 });

    player.emit('time', { time: 120 } as never);
    expect(document.querySelector('.remaining-time')!.classList.contains('behind-live')).toBe(true);

    player.emit('time', { time: 199 } as never);
    expect(document.querySelector('.remaining-time')!.classList.contains('behind-live')).toBe(false);
  });

  it('keeps the bar inside its track when an ended live stream reports a time past its duration', () => {
    // 2026-11-18: a Twitch stream ended at 2:50 and the fill ran past the bar's right edge.
    backend.goLive(true);
    player.emit('duration', { duration: 170 });
    backend.goLive(false);

    player.emit('time', { time: 172.9 } as never);

    expect(fillWidth()).toBe('100%');
    expect(document.querySelector<HTMLElement>('.slider-nipple')?.style.left).toBe('100%');
  });

  it('never draws a negative fill for a recorded source', () => {
    player.emit('duration', { duration: 100 });

    player.emit('time', { time: -3 } as never);

    expect(fillWidth()).toBe('0%');
  });

  it('goes back to the remaining time when the source stops being live', () => {
    backend.goLive(true);
    player.emit('duration', { duration: 125 });
    expect(timeSlot()).toBe(enBundle['plugin.desktop-ui.time.live']);

    backend.goLive(false);

    expect(timeSlot()).toBe('-2:05');
  });
});
