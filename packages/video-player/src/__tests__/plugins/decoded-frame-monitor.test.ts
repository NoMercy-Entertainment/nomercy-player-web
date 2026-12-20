import { afterEach, describe, expect, it, vi } from 'vitest';
import { DecodedFrameMonitor } from '../../plugins/ass-subtitles/decoded-frame-monitor';

function fixture(indexedCount?: () => number | undefined, timestamp?: () => number | undefined) {
  vi.useFakeTimers();

  const video = document.createElement('video');
  let count = 10;
  const sample = vi.fn();
  const monitor = new DecodedFrameMonitor(video, () => true, sample, indexedCount, timestamp);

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

  it('continues sampling timestamped frames when the count advances on every poll', () => {
    const { monitor, sample, advance } = fixture();

    advance();
    vi.advanceTimersByTime(10);
    advance();
    vi.advanceTimersByTime(10);
    expect(sample).toHaveBeenCalledExactlyOnceWith(12);
    monitor.detach();
  });

  it('retries the same decoder count until a different packet has been painted', () => {
    let timestamp = 0;
    const { monitor, sample, advance } = fixture(undefined, () => timestamp);

    advance();
    vi.advanceTimersByTime(4);
    expect(sample).toHaveBeenCalledExactlyOnceWith(11);
    monitor.start();
    vi.advanceTimersByTime(4);
    expect(sample).toHaveBeenCalledTimes(2);
    timestamp = 42;
    monitor.start();
    vi.advanceTimersByTime(60);
    expect(sample).toHaveBeenCalledTimes(2);
    advance();
    vi.advanceTimersByTime(4);
    expect(sample).toHaveBeenLastCalledWith(12);
    monitor.detach();
  });

  it('keeps polling when a callback repeats the painted PTS on a new decoder count', () => {
    let timestamp = 44961.167;
    const { monitor, sample, advance } = fixture(undefined, () => timestamp);

    advance();
    monitor.observed(44961.16700001);
    monitor.start();
    vi.advanceTimersByTime(4);
    expect(sample).toHaveBeenCalledExactlyOnceWith(11);
    timestamp = 45002.875;
    monitor.start();
    vi.advanceTimersByTime(60);
    expect(sample).toHaveBeenCalledTimes(1);
    monitor.detach();
  });

  it('does not renew the retry deadline when the same callback repeats', () => {
    const { monitor, sample, advance } = fixture(undefined, () => 40);

    advance();

    for (let i = 0; i < 20; i++) {
      monitor.observed(40);
      monitor.start();
      vi.advanceTimersByTime(4);
    }

    expect(sample).toHaveBeenCalledTimes(12);
    monitor.detach();
    expect(vi.getTimerCount()).toBe(0);
  });

  const stale = ['changed', 'new callback', 'reset', 'pause', 'ineligible'];

  it.each(stale)('does not resample a stale timestamp after %s', (mode) => {
    let timestamp: number | undefined = 40;
    const { monitor, sample, advance, video } = fixture(undefined, () => timestamp);

    advance();

    if (mode === 'pause') {
      Object.defineProperty(video, 'paused', { value: true });
    }

    if (mode === 'ineligible') {
      timestamp = undefined;
    }

    monitor.observed(mode === 'new callback'
      ? 80
      : 40);

    if (mode === 'reset') {
      monitor.stop();
    }

    if (mode === 'changed') {
      timestamp = 80;
    }

    Object.defineProperty(video, 'paused', { value: false });
    monitor.start();
    vi.advanceTimersByTime(60);
    expect(sample).not.toHaveBeenCalled();
    monitor.detach();
  });

  it('recovers a packet that becomes readable after two refresh intervals', () => {
    let timestamp = 0;
    const { monitor, sample, advance } = fixture(undefined, () => timestamp);

    sample.mockImplementation(() => {
      if (performance.now() >= 38) {
        timestamp = 42;
      }

      monitor.start();
    });

    advance();
    vi.advanceTimersByTime(45);
    expect(timestamp).toBe(42);
    expect(sample).toHaveBeenLastCalledWith(11);
    monitor.detach();
  });

  it('bounds retries when the counter leads a stalled timestamped picture', () => {
    const { monitor, advance, sample } = fixture(undefined, () => 40);

    sample.mockImplementation(() => monitor.start());
    advance();
    vi.advanceTimersByTime(150);
    expect(sample).toHaveBeenCalledTimes(13);
    advance();
    vi.advanceTimersByTime(4);
    expect(sample).toHaveBeenCalledTimes(14);
    monitor.observed();
    monitor.start();
    vi.advanceTimersByTime(40);
    expect(sample).toHaveBeenCalledTimes(14);
    monitor.detach();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('abandons a timestamp retry when the source becomes protected', () => {
    const { monitor, advance, sample, video } = fixture(undefined, () => 40);

    advance();
    vi.advanceTimersByTime(4);
    expect(sample).toHaveBeenCalledOnce();
    Object.defineProperty(video, 'mediaKeys', { value: {} });
    monitor.start();
    vi.advanceTimersByTime(20);
    expect(sample).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
    monitor.detach();
  });

  it('confirms an indexed picture on the second four-millisecond poll', () => {
    const { monitor, sample, advance } = fixture(() => 10);

    advance();
    vi.advanceTimersByTime(7);
    expect(sample).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(sample).toHaveBeenCalledExactlyOnceWith(11);
    monitor.detach();
  });

  it('only recovers an indexed picture when the same new count survives both polls', () => {
    const { monitor, sample, advance } = fixture(() => 10);

    advance();
    vi.advanceTimersByTime(5);
    advance();
    vi.advanceTimersByTime(5);
    expect(sample).not.toHaveBeenCalled();
    vi.advanceTimersByTime(5);
    expect(sample).toHaveBeenCalledExactlyOnceWith(12);
    monitor.detach();
  });

  it('does not request a second copy of the indexed picture painted after the callback', () => {
    let count = 10;
    const { monitor, sample, advance } = fixture(() => count);

    advance();
    vi.advanceTimersByTime(5);
    count++;
    vi.advanceTimersByTime(15);
    expect(sample).not.toHaveBeenCalled();
    advance();
    vi.advanceTimersByTime(10);
    expect(sample).toHaveBeenCalledExactlyOnceWith(12);
    monitor.detach();
    expect(vi.getTimerCount()).toBe(0);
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
