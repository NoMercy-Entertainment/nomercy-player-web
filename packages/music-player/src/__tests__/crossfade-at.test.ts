/**
 * `crossfade(duration, curve, at)`: the fade starts at a planned time on the
 * AudioContext clock, and a secondary dropped while the fade waits is never
 * promoted.
 */

import type { MockGainNode } from '@nomercy-entertainment/test-support/web-audio';
import { MockAudioContext } from '@nomercy-entertainment/test-support/web-audio';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioElementBackend } from '../adapters/audio-backend/html5-audio';
import { WebAudioBackend } from '../adapters/audio-backend/web-audio';

function lastAudio(container: HTMLElement): HTMLAudioElement {
  const audios = container.querySelectorAll('audio');

  return audios[audios.length - 1] as HTMLAudioElement;
}

async function loadSecondary(backend: WebAudioBackend | AudioElementBackend, container: HTMLElement): Promise<HTMLAudioElement> {
  const pending = backend.loadSecondary('http://example.test/file.ogg');
  const el = lastAudio(container);

  Object.defineProperty(el, 'play', { value: vi.fn(() => Promise.resolve()), configurable: true });
  el.dispatchEvent(new Event('loadedmetadata'));
  await pending;

  return el;
}

describe('WebAudioBackend crossfade at a planned audio-clock time', () => {
  let container: HTMLDivElement;
  let backend: WebAudioBackend;

  beforeEach(() => {
    vi.useFakeTimers();
    (globalThis as any).AudioContext = MockAudioContext;
    container = document.createElement('div');
    document.body.appendChild(container);
    backend = new WebAudioBackend(container);
  });

  afterEach(() => {
    backend.dispose();
    delete (globalThis as any).AudioContext;
    document.body.innerHTML = '';
    vi.useRealTimers();
  });

  it('schedules both ramps from `at`, not from the current clock time', async () => {
    const ctx = MockAudioContext.lastInstance!;
    const el = await loadSecondary(backend, container);
    const gains = (ctx.createGain as ReturnType<typeof vi.fn>).mock.results.map((result) => result.value as MockGainNode);
    const secondary = gains[gains.length - 1]!;

    ctx.currentTime = 2;
    const done = backend.crossfade(30, undefined, 7);

    await vi.advanceTimersByTimeAsync(0);
    expect(secondary.gain.setValueAtTime).toHaveBeenCalledWith(0, 7);
    expect(secondary.gain.linearRampToValueAtTime.mock.calls.at(-1)?.[1]).toBeCloseTo(7.03, 5);
    expect(backend.mediaElement()).not.toBe(el);

    await vi.advanceTimersByTimeAsync(5029);
    expect(backend.mediaElement()).not.toBe(el);

    await vi.advanceTimersByTimeAsync(2);
    await done;
    expect(backend.mediaElement()).toBe(el);
  });

  it('does not promote a secondary that was disposed while the fade waited', async () => {
    const ctx = MockAudioContext.lastInstance!;
    const primary = backend.mediaElement();

    await loadSecondary(backend, container);
    ctx.currentTime = 0;
    const done = backend.crossfade(30, undefined, 1);

    const outcome = done.then(() => 'resolved', (error: Error) => error.name);

    await vi.advanceTimersByTimeAsync(500);
    backend.disposeSecondary();
    await vi.advanceTimersByTimeAsync(1);

    expect(await Promise.race([outcome, Promise.resolve('pending')])).toBe('resolved');
    expect(backend.mediaElement()).toBe(primary);
  });
});

describe('AudioElementBackend accepts `at`', () => {
  it('waits until `at` before the fade starts, then swaps', async () => {
    vi.useFakeTimers();
    const container = document.createElement('div');

    document.body.appendChild(container);
    const backend = new AudioElementBackend(container);
    const el = await loadSecondary(backend, container);

    const done = backend.crossfade(0, undefined, performance.now() / 1000 + 0.5);

    await vi.advanceTimersByTimeAsync(400);
    expect(backend.mediaElement()).not.toBe(el);
    await vi.advanceTimersByTimeAsync(200);
    await done;
    expect(backend.mediaElement()).toBe(el);

    backend.dispose();
    document.body.innerHTML = '';
    vi.useRealTimers();
  });
});
