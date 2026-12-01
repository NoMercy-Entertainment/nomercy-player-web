import type { IAudioBackend } from '../../adapters/audio-backend/IAudioBackend';
import { vi } from 'vitest';

/** A mock backend with a real event bus, a settable position and a settable audio clock. */
export interface FakeBackend extends IAudioBackend {
  fire: (event: string, data?: unknown) => void;
  position: number;
  length: number;
  clock: number;
}

export function makeFakeBackend(): FakeBackend {
  const handlers = new Map<string, Set<(data?: unknown) => void>>();
  const element = document.createElement('audio');
  const ctx = { get currentTime(): number { return fake.clock; }, state: 'running' } as unknown as AudioContext;

  const fake = {
    position: 0,
    length: 0,
    clock: 0,
    fire(event: string, data?: unknown): void {
      for (const fn of handlers.get(event) ?? []) {
        fn(data);
      }
    },
    kind: 'webaudio',
    load: vi.fn(() => Promise.resolve()),
    unload: vi.fn(),
    dispose: vi.fn(),
    play: vi.fn(() => Promise.resolve()),
    pause: vi.fn(),
    stop: vi.fn(),
    currentTime: vi.fn((seconds?: number) => {
      if (seconds === undefined)
        return fake.position;

      fake.position = seconds;

      return undefined;
    }),
    duration: vi.fn(() => fake.length),
    buffered: vi.fn(() => 0),
    bufferedRanges: vi.fn(() => ({ length: 0 } as unknown as TimeRanges)),
    seekable: vi.fn(() => ({ length: 0 } as unknown as TimeRanges)),
    playbackRate: vi.fn(() => 1),
    volume: vi.fn(() => 0.8),
    mute: vi.fn(),
    unmute: vi.fn(),
    state: vi.fn(() => 'playing' as const),
    outputNode: vi.fn(() => ({} as AudioNode)),
    analyserSource: vi.fn(() => ({} as AudioNode)),
    audioContext: vi.fn(() => ctx),
    mediaElement: vi.fn(() => element),
    captureStream: vi.fn(() => ({} as MediaStream)),
    setSinkId: vi.fn(() => Promise.resolve()),
    getSinkId: vi.fn(() => ''),
    mediaKeys: vi.fn(() => undefined),
    setMediaKeys: vi.fn(() => Promise.resolve()),
    outputProtectionState: vi.fn(() => 'unsupported' as const),
    pauseLoader: vi.fn(),
    resumeLoader: vi.fn(),
    loaderState: vi.fn(() => 'running' as const),
    on: vi.fn((event: string, fn: (data?: unknown) => void) => {
      if (!handlers.has(event)) {
        handlers.set(event, new Set());
      }

      handlers.get(event)!.add(fn);
    }),
    off: vi.fn((event: string, fn: (data?: unknown) => void) => {
      handlers.get(event)?.delete(fn);
    }),
    supportsCrossfade: vi.fn(() => true),
    loadSecondary: vi.fn(() => Promise.resolve()),
    disposeSecondary: vi.fn(),
    primeSecondary: vi.fn(() => Promise.resolve()),
    crossfade: vi.fn(() => Promise.resolve()),
    secondaryGain: vi.fn(() => 0),
  };

  return fake as unknown as FakeBackend;
}
