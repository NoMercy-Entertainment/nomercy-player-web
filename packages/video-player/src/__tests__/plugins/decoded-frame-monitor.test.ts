import { afterEach, describe, expect, it, vi } from 'vitest';
import { DecodedFrameMonitor } from '../../plugins/ass-subtitles/decoded-frame-monitor';

function fixture() {
  vi.useFakeTimers();

  const video = document.createElement('video');
  let count = 10;
  const sample = vi.fn();
  const monitor = new DecodedFrameMonitor(video, () => true, sample);

  Object.defineProperties(video, {
    paused: { configurable: true, value: false },
    readyState: { configurable: true, value: 4 },
    getVideoPlaybackQuality: { value: () => ({ totalVideoFrames: count }) },
  });

  monitor.observed();
  monitor.start();

  return {
    video,
    monitor,
    sample,
    advance: () => { count++; },
  };
}

describe('DecodedFrameMonitor', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('gives the callback priority and only samples when a new picture is missing', () => {
    const { monitor, sample, advance } = fixture();

    advance();
    vi.advanceTimersByTime(10);
    monitor.observed();
    monitor.start();
    vi.advanceTimersByTime(60);
    expect(sample).not.toHaveBeenCalled();

    advance();
    vi.advanceTimersByTime(20);
    expect(sample).toHaveBeenCalledOnce();
    monitor.start();
    vi.advanceTimersByTime(100);
    expect(sample).toHaveBeenCalledOnce();
    monitor.detach();
  });

  it('can recover the first playing frame after a seek and releases all listeners', () => {
    const { monitor, video, sample, advance } = fixture();

    monitor.stop();
    advance();
    video.dispatchEvent(new Event('seeked'));
    vi.advanceTimersByTime(20);
    expect(sample).toHaveBeenCalledOnce();

    monitor.start();
    monitor.detach();
    advance();
    video.dispatchEvent(new Event('playing'));
    vi.advanceTimersByTime(50);
    expect(sample).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each(['paused', 'seeking', 'mediaKeys'])('stops sampling on %s', (property) => {
    const { monitor, video, sample, advance } = fixture();

    Object.defineProperty(video, property, { value: true });
    advance();
    vi.advanceTimersByTime(40);
    expect(sample).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    monitor.detach();
  });
});
