// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** A video backend that plays nothing and reports what it was told. */

import type { Mock } from 'vitest';
import { vi } from 'vitest';

export type Listener = (data?: unknown) => void;

type BackendCall =
  'audioTracks' | 'buffered' | 'bufferedRanges' | 'captureStream' | 'currentLevel' |
  'currentTime' | 'dispose' | 'duration' | 'getSinkId' | 'load' | 'loaderState' |
  'mediaElement' | 'mediaKeys' | 'mute' | 'off' | 'on' | 'outputProtectionState' | 'pause' |
  'pauseLoader' | 'play' | 'playbackRate' | 'qualityLevels' | 'resumeLoader' | 'seekable' |
  'setAudioTrack' | 'setMediaKeys' | 'setQuality' | 'setSinkId' | 'setSubtitleTrack' |
  'state' | 'stop' | 'subtitleTracks' | 'unload' | 'unmute' | 'videoHeight' | 'videoWidth' |
  'volume';

export type LocalBackend = Record<BackendCall, Mock> & {
  kind: string;
  time: number;
  playing: boolean;
  muted: boolean;
  fire: (event: string, data?: unknown) => void;
};

export function makeLocalBackend(): LocalBackend {
  const element = document.createElement('video');
  const listeners = new Map<string, Set<Listener>>();
  const backend = {
    kind: 'html5',
    time: 0,
    playing: false,
    muted: false,
    fire(event: string, data?: unknown) {
      for (const fn of [...listeners.get(event) ?? []]) {
        fn(data);
      }
    },
    load: vi.fn(() => {
      backend.fire('loadedmetadata', {
        url: '',
        kind: 'html5',
        duration: 1440,
      });

      return Promise.resolve();
    }),
    unload: vi.fn(),
    dispose: vi.fn(),
    play: vi.fn(() => {
      backend.playing = true;
      backend.fire('play');
      backend.fire('playing');

      return Promise.resolve();
    }),
    pause: vi.fn(() => {
      backend.playing = false;
      backend.fire('pause');
    }),
    stop: vi.fn(),
    currentTime: vi.fn((seconds?: number) => {
      if (seconds === undefined)
        return backend.time;

      backend.time = seconds;

      return undefined;
    }),
    duration: vi.fn(() => 1440),
    buffered: vi.fn(() => 0),
    bufferedRanges: vi.fn(() => ({ length: 0 } as unknown as TimeRanges)),
    seekable: vi.fn(() => ({ length: 0 } as unknown as TimeRanges)),
    playbackRate: vi.fn(() => 1),
    volume: vi.fn(() => 0.8),
    mute: vi.fn(() => { backend.muted = true; }),
    unmute: vi.fn(() => { backend.muted = false; }),
    videoWidth: vi.fn(() => 1920),
    videoHeight: vi.fn(() => 1080),
    audioTracks: vi.fn(() => []),
    setAudioTrack: vi.fn(),
    subtitleTracks: vi.fn(() => []),
    setSubtitleTrack: vi.fn(),
    qualityLevels: vi.fn(() => []),
    setQuality: vi.fn(),
    currentLevel: vi.fn(() => -1),
    state: vi.fn(() =>
      backend.playing
        ? 'playing'
        : 'paused'),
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
    on: vi.fn((event: string, fn: Listener) => {
      const set = listeners.get(event) ?? new Set<Listener>();

      set.add(fn);
      listeners.set(event, set);
    }),
    off: vi.fn((event: string, fn: Listener) => {
      listeners.get(event)?.delete(fn);
    }),
  };

  return backend;
}
