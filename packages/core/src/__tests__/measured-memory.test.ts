// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { OutputNames } from '../adapters/quality/output-names';
import type { SourceVersion, VideoFacts } from '../adapters/quality/source-offer';
import { describe, expect, it } from 'vitest';
import { MeasuredMemory } from '../adapters/quality/measured-memory';
import { MemoryStorageBackend } from '../adapters/storage';

const SIZE = {
  codec: 'H265',
  width: 3840,
  height: 2160,
} as const satisfies VideoFacts;

const PICTURE = {
  ...SIZE,
  frameRate: 24,
  bitDepth: 10,
  range: 'hdr10',
} as const satisfies VideoFacts;

const FILM: SourceVersion = {
  id: 'film',
  url: 'https://example.com/film.m3u8',
  container: 'hls_fmp4',
  video: PICTURE,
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

const STUTTER = {
  reason: 'measured_dropped_frames',
  atSeconds: 8,
} as const;

function filmWith(video: VideoFacts): SourceVersion {
  return {
    ...FILM,
    video,
  };
}

describe('MeasuredMemory', () => {
  it('finds the result for another file with exactly the same values', async () => {
    const memory = new MeasuredMemory();

    await memory.add(FILM, STOPPED);

    expect(memory.find({
      ...FILM,
      id: 'other-film',
      url: 'https://example.com/other.m3u8',
    })).toEqual({ picture: STOPPED });
  });

  it.each<[string, Partial<SourceVersion>]>([
    ['size', {
      video: {
        ...PICTURE,
        width: 1920,
        height: 1080,
      },
    }],
    ['frame rate', {
      video: {
        ...PICTURE,
        frameRate: 60,
      },
    }],
    ['container', { container: 'mkv' }],
  ])('says nothing about the same codec with another %s', async (_name, other) => {
    const memory = new MeasuredMemory();

    await memory.add(FILM, STOPPED);

    expect(memory.find({
      ...FILM,
      ...other,
    })).toEqual({});
  });

  it('knows a file again when only one side tells its codec text and its range', async () => {
    const memory = new MeasuredMemory();
    const played = {
      codec: 'H264',
      width: 1920,
      height: 1080,
      bitDepth: 8,
    } as const satisfies VideoFacts;

    await memory.add(filmWith({
      ...played,
      frameRate: 23.976,
    }), STOPPED);

    expect(memory.find(filmWith({
      ...played,
      frameRate: 24,
      range: 'sdr',
      codecTag: 'avc1.640028',
      bitrate: 8_000_000,
    }))).toEqual({ picture: STOPPED });
  });

  it.each<[string, VideoFacts]>([
    ['frame rate', {
      ...SIZE,
      bitDepth: 10,
      range: 'hdr10',
    }],
    ['bit depth', {
      ...SIZE,
      frameRate: 24,
      range: 'hdr10',
    }],
    ['range', {
      ...SIZE,
      frameRate: 24,
      bitDepth: 10,
    }],
    ['color detail', {
      ...PICTURE,
      unknown: ['chroma'],
    }],
    ['interlacing', {
      ...PICTURE,
      unknown: ['interlaced'],
    }],
  ])('counts an unknown %s only where it is unknown too', async (_name, incomplete) => {
    const memory = new MeasuredMemory();

    await memory.add(filmWith(incomplete), STOPPED);

    expect([memory.find(filmWith(incomplete)), memory.find(FILM)])
      .toEqual([{ picture: STOPPED }, {}]);
  });

  it('says nothing about a source that is encoded on request', async () => {
    const memory = new MeasuredMemory();

    await memory.add(FILM, STOPPED);

    expect(memory.find({
      ...FILM,
      videoAction: 'encode',
      soundAction: 'copy',
    })).toEqual({});
  });

  it('keeps silence with the sound, whatever the picture is', async () => {
    const memory = new MeasuredMemory();
    const otherPicture = filmWith({
      ...PICTURE,
      codec: 'H264',
    });
    const otherTrack = {
      codec: 'Ac3',
      channels: 6,
    } as const;

    await memory.add(FILM, SILENT);

    expect([memory.find(otherPicture), memory.find(FILM, otherTrack)])
      .toEqual([{ sound: SILENT }, {}]);
  });

  it('keeps a stutter and the silence of the same source beside each other', async () => {
    const memory = new MeasuredMemory();

    await memory.add(FILM, SILENT);
    await memory.add(FILM, STUTTER);

    expect(memory.find(FILM)).toEqual({
      picture: STUTTER,
      sound: SILENT,
    });
  });

  it('keeps a sound decoder that stopped apart from the picture', async () => {
    const memory = new MeasuredMemory();
    const mute: SourceVersion = {
      ...FILM,
      sound: [],
    };

    await memory.add(FILM, STOPPED, 'sound');

    expect([memory.find(FILM), memory.find(mute)]).toEqual([{ sound: STOPPED }, {}]);
  });

  it.each([
    ['DTS-HD MA', { version: 'hd_ma' }, [{ version: 'hd_ma' }]],
    ['DTS of a version nobody told', {}, [{}]],
  ])('holds the silence of %s for that version only', async (_name, silent, expected) => {
    const memory = new MeasuredMemory();
    const track = {
      codec: 'Dts',
      channels: 6,
    } as const;
    const versions = [{}, ...['core', 'hra', 'hd_ma', 'x'].map((version) => ({ version }))];

    await memory.add({
      ...FILM,
      sound: [{
        ...track,
        ...silent,
      }],
    }, SILENT);

    expect(versions.filter((version) => memory.find(FILM, {
      ...track,
      ...version,
    }).sound)).toEqual(expected);
  });

  it('keeps no silence of a sound without a codec', async () => {
    const memory = new MeasuredMemory();
    const unnamed: SourceVersion = {
      ...FILM,
      sound: [{
        codec: 'Other',
        channels: 6,
      }],
    };

    await memory.add(unnamed, SILENT);

    expect(memory.find(unnamed)).toEqual({});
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

    expect(memory.find(unknown)).toEqual({});
  });

  it.each([
    ['the same versions', '2.0.0', 'Browser/143', { picture: STOPPED }],
    ['a new player', '2.0.1', 'Browser/143', {}],
    ['a new browser', '2.0.0', 'Browser/144', {}],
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

  it('keeps a picture failure with the screen, and a sound failure with the output', async () => {
    let outputs: OutputNames = {
      screen: 'laptop',
      sound: '2',
    };

    const memory = new MeasuredMemory({ outputs: () => outputs });

    await memory.add(FILM, STOPPED);
    await memory.add(FILM, SILENT);

    const found = [
      outputs,
      {
        screen: 'television',
        sound: '2',
      },
      {
        screen: 'laptop',
        sound: '8',
      },
      {},
    ].map((names) => {
      outputs = names;

      return memory.find(FILM);
    });

    expect(found).toEqual([
      {
        picture: STOPPED,
        sound: SILENT,
      },
      { sound: SILENT },
      { picture: STOPPED },
      {},
    ]);
  });

  it('reads results that were stored without a screen, and counts them for none', async () => {
    const storage = new MemoryStorageBackend();
    const before = new MeasuredMemory({ storage });
    const withoutScreen = '["picture","hls_fmp4","H265",3840,2160,24,10,"hdr10",null,"420",false]';

    await before.add(FILM, SILENT);
    const stored = storage.get('nm-measured-sources') ?? '';

    storage.set('nm-measured-sources', stored.replace(
      '"results":{',
      `"results":{${JSON.stringify(withoutScreen)}:${JSON.stringify(STOPPED)},`,
    ));

    const after = new MeasuredMemory({ storage });

    await after.ready();

    expect(after.find(FILM)).toEqual({ sound: SILENT });
  });

  it('starts empty when the storage holds a reason that is never remembered', async () => {
    const storage = new MemoryStorageBackend();
    const before = new MeasuredMemory({ storage });

    await before.add(FILM, STOPPED);

    const stored = storage.get('nm-measured-sources') ?? '';

    storage.set('nm-measured-sources', stored.replace('measured_decode_error', 'line_too_slow'));

    const after = new MeasuredMemory({ storage });

    await after.ready();

    expect([stored.includes(STOPPED.reason), after.find(FILM)]).toEqual([true, {}]);
  });
});
