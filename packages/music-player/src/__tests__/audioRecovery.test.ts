// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import FakeHls from '@nomercy-entertainment/test-support/hls.js';
import { MockAudioContext } from '@nomercy-entertainment/test-support/web-audio';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioElementBackend } from '../adapters/audio-backend/html5-audio';

import { WebAudioBackend } from '../adapters/audio-backend/web-audio';

const song = 'https://example.com/song.mp3';

function setup() {
  const element = document.createElement('audio');

  vi.spyOn(element, 'load').mockImplementation(() => {});
  vi.spyOn(element, 'pause').mockImplementation(() => {});

  return new AudioElementBackend(undefined, { element });
}

describe('audio recovery', () => {
  afterEach(() => {
    FakeHls.onLoadSource = undefined;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('nudges a buffered stall once and stops watching on unload', async () => {
    vi.useFakeTimers();
    const backend = setup();
    const element = backend.mediaElement();

    vi.spyOn(element, 'paused', 'get').mockReturnValue(false);

    vi.spyOn(element, 'buffered', 'get').mockReturnValue({
      length: 1,
      start: () => 0,
      end: () => 30,
    });

    const loading = backend.load(song);

    element.dispatchEvent(new Event('loadedmetadata'));
    await loading;
    element.currentTime = 10;
    element.dispatchEvent(new Event('play'));
    element.dispatchEvent(new Event('waiting'));
    vi.advanceTimersByTime(6000);
    expect(element.currentTime).toBe(10.1);

    backend.unload();
    element.currentTime = 20;
    vi.advanceTimersByTime(6000);
    expect(element.currentTime).toBe(20);
    backend.dispose();
  });

  it('ends a silent initial load on both engines at the configured limit', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('AudioContext', MockAudioContext);
    const graph = new WebAudioBackend();

    vi.spyOn(graph.mediaElement(), 'load').mockImplementation(() => {});
    vi.spyOn(graph.mediaElement(), 'pause').mockImplementation(() => {});

    for (const backend of [setup(), graph]) {
      backend.setFaultRecovery({ limits: { noLineSeconds: 2, silentPieceSeconds: 2 } });
      const opening = backend.load(song);

      vi.advanceTimersByTime(2000);
      await expect(opening).rejects.toMatchObject({ reason: 'network_unreachable' });
      expect(backend.state()).toBe('error');
      backend.dispose();
    }
  });

  it('rejects a forbidden playlist immediately without refreshing credentials', async () => {
    const backend = setup();
    const streams: FakeHls[] = [];

    FakeHls.onLoadSource = (stream) => {
      streams.push(stream);
    };

    const loading = backend.load('https://example.com/radio.m3u8');

    await vi.waitFor(() => expect(streams).toHaveLength(1));

    streams[0]?.fire(FakeHls.Events['ERROR'], {
      fatal: true,
      type: 'networkError',
      details: 'manifestLoadError',
      response: { code: 403 },
    });

    await expect(loading).rejects.toMatchObject({
      code: 'core:auth/forbidden',
      reason: 'access_denied',
    });

    backend.dispose();
  });

  it('resumes at the decode failure and ends a second failure at the same place', async () => {
    const backend = setup();
    const element = backend.mediaElement();
    const loading = backend.load(song);

    element.dispatchEvent(new Event('loadedmetadata'));
    await loading;
    element.currentTime = 12;
    const failure = {
      code: 3,
      message: 'Decode failed',
      MEDIA_ERR_ABORTED: 1,
      MEDIA_ERR_NETWORK: 2,
      MEDIA_ERR_DECODE: 3,
      MEDIA_ERR_SRC_NOT_SUPPORTED: 4,
    } as const satisfies MediaError;

    vi.spyOn(element, 'error', 'get').mockReturnValue(failure);
    element.dispatchEvent(new Event('error'));
    element.currentTime = 0;
    element.dispatchEvent(new Event('loadedmetadata'));
    expect(element.currentTime).toBe(12);

    const reasons: string[] = [];

    backend.on('source:stopped', (data) => {
      if (data) {
        reasons.push(data.cause.code);
      }
    });

    element.dispatchEvent(new Event('error'));
    expect(reasons).toEqual(['core:media/decode-fatal-all']);
    backend.dispose();
  });
});
