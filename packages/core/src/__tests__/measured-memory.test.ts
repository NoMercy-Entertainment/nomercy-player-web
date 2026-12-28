// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SourceVersion } from '../adapters/quality/source-offer';
import { describe, expect, it } from 'vitest';
import { MeasuredMemory } from '../adapters/quality/measured-memory';
import { MemoryStorageBackend } from '../adapters/storage';

const FILM: SourceVersion = {
  id: 'film',
  url: 'https://example.com/film.m3u8',
  container: 'hls_fmp4',
  video: {
    codec: 'H265',
    width: 3840,
    height: 2160,
    frameRate: 24,
    bitDepth: 10,
    range: 'hdr10',
  },
  sound: [{
    codec: 'Aac',
    channels: 2,
  }],
};

const STOPPED = {
  reason: 'measured_decode_error',
  atSeconds: 312,
} as const;

const SILENT = {
  reason: 'measured_no_sound',
  atSeconds: 5,
} as const;

describe('MeasuredMemory', () => {
  it('finds the result for another file with exactly the same values', async () => {
    const memory = new MeasuredMemory();

    await memory.add(FILM, STOPPED);

    expect(memory.find({
      ...FILM,
      id: 'other-film',
      url: 'https://example.com/other.m3u8',
    })).toEqual(STOPPED);
  });

  it('says nothing about the same codec at another size', async () => {
    const memory = new MeasuredMemory();

    await memory.add(FILM, STOPPED);

    expect(memory.find({
      ...FILM,
      video: {
        codec: 'H265',
        width: 1920,
        height: 1080,
        frameRate: 24,
        bitDepth: 10,
        range: 'hdr10',
      },
    })).toBeUndefined();
  });

  it('says nothing about a source that is encoded on request', async () => {
    const memory = new MeasuredMemory();

    await memory.add(FILM, STOPPED);

    expect(memory.find({
      ...FILM,
      videoAction: 'encode',
      soundAction: 'copy',
    })).toBeUndefined();
  });

  it('keeps silence with the sound, so another sound track is still tried', async () => {
    const memory = new MeasuredMemory();
    const otherSound: SourceVersion = {
      ...FILM,
      sound: [{
        codec: 'Ac3',
        channels: 6,
      }],
    };

    await memory.add(FILM, SILENT);

    expect([memory.find(FILM), memory.find(otherSound)]).toEqual([SILENT, undefined]);
  });

  it('bans no other file when nobody knows the picture of the one that failed', async () => {
    const memory = new MeasuredMemory();
    const unknown: SourceVersion = {
      id: '0',
      url: 'https://example.com/film.mp4',
      container: 'mp4',
      sound: [],
    };

    await memory.add(unknown, STOPPED);

    expect(memory.find(unknown)).toBeUndefined();
  });

  it.each([
    ['the same versions', '2.0.0', 'Browser/143', STOPPED],
    ['a new player', '2.0.1', 'Browser/143', undefined],
    ['a new browser', '2.0.0', 'Browser/144', undefined],
  ])('asks again after an update: %s', async (_name, playerVersion, device, expected) => {
    const storage = new MemoryStorageBackend();
    const before = new MeasuredMemory({
      storage,
      device: 'Browser/143',
      playerVersion: '2.0.0',
    });
    const after = new MeasuredMemory({
      storage,
      device,
      playerVersion,
    });

    await before.add(FILM, STOPPED);
    await after.ready();

    expect(after.find(FILM)).toEqual(expected);
  });

  it('starts empty when the storage holds a reason that is never remembered', async () => {
    const storage = new MemoryStorageBackend();
    const before = new MeasuredMemory({ storage });

    await before.add(FILM, STOPPED);

    const stored = storage.get('nm-measured-sources') ?? '';

    storage.set('nm-measured-sources', stored.replace('measured_decode_error', 'line_too_slow'));

    const after = new MeasuredMemory({ storage });

    await after.ready();

    expect([stored.includes(STOPPED.reason), after.find(FILM)]).toEqual([true, undefined]);
  });
});
