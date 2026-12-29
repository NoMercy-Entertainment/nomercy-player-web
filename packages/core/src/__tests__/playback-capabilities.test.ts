// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlaybackHost } from '../adapters/quality/playback-host';
import { describe, expect, it } from 'vitest';
import { playbackCapabilities } from '../adapters/quality/playback-capabilities';
import { SourceJudge } from '../adapters/quality/source-judge';

/** A desktop browser that plays H.264, AAC and, only as a file, FLAC, on an HDR screen. */
const HOST: PlaybackHost = {
  isTypeSupported: () => undefined,
  isUnreliable: () => false,
  opens: (container) => container === 'mp4' || container === 'hls_fmp4',
  screen: () => ({
    ranges: 'hdr',
    mapsRange: true,
  }),
  output: () => ({}),
  decodingInfo: async ({ type, video, audio }) => {
    const contentType = video?.contentType ?? audio?.contentType ?? '';
    const isFlacFile = type === 'file' && contentType.includes('"flac"');

    return {
      supported: /"avc1|"mp4a\.40/.test(contentType) || isFlacFile,
      smooth: true,
    };
  },
};

async function reasonsOf(part: 'containers' | 'video' | 'ranges' | 'sound' | 'output'): Promise<object> {
  const capabilities = await playbackCapabilities(new SourceJudge({
    host: () => HOST,
    needsChip: false,
  }));

  return Object.fromEntries(Object.entries(capabilities[part]).map(([name, { reason }]) =>
    [name, reason]));
}

describe('playbackCapabilities gives a reason per name', () => {
  it.each([
    ['containers', {
      mp4: 'system_says_yes',
      mkv: 'container_unsupported',
    }],
    ['video', {
      H264: 'system_says_smooth',
      Av1: 'video_codec_missing',
    }],
    ['ranges', {
      sdr: 'screen_shows_range',
      hdr10: 'screen_shows_range',
      hdr10plus: 'screen_shows_base_range',
      hlg: 'screen_shows_range',
      dolbyvision: 'screen_shows_base_range',
    }],
    ['sound', {
      Aac: 'system_says_smooth',
      Flac: 'system_says_smooth',
      Dts: 'sound_codec_missing',
    }],
    ['output', {
      Aac: 'output_plays',
      Dts: 'output_passthrough_unsupported',
    }],
  ] as const)('%s', async (part, reasons) => {
    expect(await reasonsOf(part)).toMatchObject(reasons);
  });

  it('distinguishes HEVC Main10 from AVC High10 when judging 10-bit sources', async () => {
    const judge = new SourceJudge({
      host: () => ({
        ...HOST,
        decodingInfo: async ({ video }) => ({
          supported: /"(?:hvc1\.[12]\.|avc1\.6400)/.test(video?.contentType ?? ''),
          smooth: true,
        }),
      }),
      needsChip: false,
    });
    const { video } = await playbackCapabilities(judge);

    expect(video).toMatchObject({
      H265: { answer: 'plays_well' },
      H264: { answer: 'plays_well' },
    });

    const answers = await Promise.all(['H265', 'H264'].map(async (codec) => {
      const { verdicts } = await judge.judge({
        id: codec,
        url: `https://media.example.com/${codec}.mp4`,
        container: 'mp4',
        sound: [],
        video: {
          codec,
          bitDepth: 10,
          width: 1920,
          height: 1080,
          frameRate: 24,
          range: 'sdr',
        },
      });

      return verdicts.video_decoder?.answer;
    }));

    expect(answers).toEqual(['plays_well', 'no']);
  });
});
