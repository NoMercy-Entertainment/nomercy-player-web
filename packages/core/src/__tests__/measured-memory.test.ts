// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { OutputNames } from '../adapters/quality/output-names';
import type { MeasuredResult } from '../adapters/quality/source-judge';
import type { SourceVersion, VideoFacts } from '../adapters/quality/source-offer';
import { afterEach, describe, expect, it, vi } from 'vitest';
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

const STORAGE_KEY = 'nm-measured-sources-4';
const DAY = 24 * 60 * 60 * 1_000;

function fileNamed(name: string): SourceVersion {
  return {
    ...FILM,
    id: name,
    url: `https://example.com/${name}.m3u8`,
  };
}

const OTHER = fileNamed('other');
const FRESH = fileNamed('fresh');

/** Two files of one shape, both wrong from the start: what a later session hears of. */
async function failTwice(memory: MeasuredMemory, result: MeasuredResult): Promise<void> {
  for (const source of [FILM, OTHER]) {
    await memory.add(source, {
      ...result,
      isFromStart: true,
    });
  }
}

function filmWith(video: VideoFacts): SourceVersion {
  return {
    ...FILM,
    video,
  };
}

describe('MeasuredMemory', () => {
  it.each([{ profile: 'High' }, { level: '4.1' }, { isInterlaced: true }])('keeps different decoder facts separate for %o', async (facts) => {
    const memory = new MeasuredMemory();

    await failTwice(memory, STOPPED);
    expect(memory.find({ ...FRESH, video: { ...PICTURE, ...facts } })).toEqual({});
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('finds the result for another file once two files showed it', async () => {
    const memory = new MeasuredMemory();

    await failTwice(memory, STOPPED);

    expect(memory.find(FRESH)).toEqual({ picture: STOPPED });
  });

  it('holds one failure for that file only, under any token', async () => {
    const memory = new MeasuredMemory();

    await memory.add(FILM, {
      ...STOPPED,
      isFromStart: true,
    });

    expect([
      memory.find({
        ...FILM,
        url: `${FILM.url}?token=made-up`,
      }),
      memory.find(OTHER),
    ]).toEqual([{ picture: STOPPED }, {}]);
  });

  it('counts the same file once', async () => {
    const memory = new MeasuredMemory();
    const failed = {
      ...STOPPED,
      isFromStart: true,
    };

    await memory.add(FILM, failed);
    await memory.add(FILM, failed);

    expect(memory.find(FRESH)).toEqual({});
  });

  it('tells no other file of a failure that was not there from the start', async () => {
    const memory = new MeasuredMemory();

    await memory.add(FILM, STOPPED);
    await memory.add(OTHER, STOPPED);

    expect([memory.find(FILM), memory.find(FRESH)]).toEqual([{ picture: STOPPED }, {}]);
  });

  it('keeps no stutter of a moment in which the device was short of something', async () => {
    const memory = new MeasuredMemory({
      restrictions: () => [{
        reason: 'device_hot',
        property: 'temperature',
        source: 0,
        device: 1,
      }],
    });

    await failTwice(memory, STUTTER);

    expect(memory.find(FRESH)).toEqual({});
  });

  it('asks again after seven days, or after the time the app set', async () => {
    vi.useFakeTimers();
    const usual = new MeasuredMemory();
    const short = new MeasuredMemory({ askAgainAfter: 60 });

    await failTwice(usual, STOPPED);
    await failTwice(short, STOPPED);
    vi.advanceTimersByTime(2 * 60 * 1_000);
    const afterMinutes = [usual.find(FRESH), short.find(FRESH)];

    vi.advanceTimersByTime(7 * DAY);

    expect([afterMinutes, usual.find(FRESH)]).toEqual([[{ picture: STOPPED }, {}], {}]);
  });

  it('believes as many files as the app asks for', async () => {
    const memory = new MeasuredMemory({ filesToBelieve: 1 });

    await memory.add(FILM, {
      ...STOPPED,
      isFromStart: true,
    });

    expect(memory.find(FRESH)).toEqual({ picture: STOPPED });
  });

  it('forgets a picture and its sound when a file of that shape plays', async () => {
    const storage = new MemoryStorageBackend();
    const memory = new MeasuredMemory({ storage });

    await failTwice(memory, STOPPED);
    await failTwice(memory, SILENT);

    await memory.add(FRESH, {
      reason: 'measured_smooth',
      atSeconds: 4,
      parts: ['picture', 'sound'],
    });

    const later = new MeasuredMemory({ storage });

    await later.ready();

    expect([memory.find(FRESH), later.find(FRESH)]).toEqual([{}, {}]);
  });

  it('removes what the earlier rule had stored', async () => {
    const storage = new MemoryStorageBackend();

    storage.set('nm-measured-sources', '{}');
    await new MeasuredMemory({ storage }).ready();

    expect(storage.get('nm-measured-sources') ?? null).toBeNull();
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

    await failTwice(before, STOPPED);
    await after.ready();

    expect(after.find(FRESH)).toEqual(expected);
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

    await failTwice(before, SILENT);
    const stored = storage.get(STORAGE_KEY) ?? '';
    const seen = {
      ...STOPPED,
      files: {
        a: Date.now(),
        b: Date.now(),
      },
    };

    storage.set(STORAGE_KEY, stored.replace(
      '"results":{',
      `"results":{${JSON.stringify(withoutScreen)}:${JSON.stringify(seen)},`,
    ));

    const after = new MeasuredMemory({ storage });

    await after.ready();

    expect(after.find(FRESH)).toEqual({ sound: SILENT });
  });

  it('starts empty when the storage holds a reason that is never remembered', async () => {
    const storage = new MemoryStorageBackend();
    const before = new MeasuredMemory({ storage });

    await failTwice(before, STOPPED);

    const stored = storage.get(STORAGE_KEY) ?? '';

    storage.set(STORAGE_KEY, stored.replace('measured_decode_error', 'line_too_slow'));

    const after = new MeasuredMemory({ storage });

    await after.ready();

    expect([stored.includes(STOPPED.reason), after.find(FRESH)]).toEqual([true, {}]);
  });
});
