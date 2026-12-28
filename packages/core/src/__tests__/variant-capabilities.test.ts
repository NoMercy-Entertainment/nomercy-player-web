// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { MediaSupportProbe } from '../adapters/quality/playback-host';
import type { VideoVariant } from '../adapters/quality/variant-capabilities';
import type { Part, ReasonCode } from '../adapters/quality/verdicts';
import { describe, expect, it, vi } from 'vitest';
import { VariantCapabilities, variantSource } from '../adapters/quality/variant-capabilities';
import { resultsFor } from './measured-results';

const AV1_1080: VideoVariant = {
  label: '1080p',
  index: 0,
  videoCodec: 'av01.0.09M.10.0.110.09.16.09.0',
  soundCodecs: ['mp4a.40.2'],
  soundChannels: 2,
  width: 1920,
  height: 1080,
  frameRate: 60,
  bitrate: 12_696_800,
  transferFunction: 'pq',
};

const AV1_1440: VideoVariant = {
  ...AV1_1080,
  width: 2560,
  height: 1440,
};

function browser(overrides: Partial<MediaSupportProbe>): MediaSupportProbe {
  return {
    isTypeSupported: () => undefined,
    isUnreliable: () => false,
    ...overrides,
  };
}

async function smooth(
  _question: MediaDecodingConfiguration,
): Promise<{ supported: boolean; smooth: boolean }> {
  return {
    supported: true,
    smooth: true,
  };
}

async function reasonFor(
  capabilities: VariantCapabilities,
  variant: VideoVariant = AV1_1080,
  part: Part = 'video_decoder',
): Promise<ReasonCode | undefined> {
  return (await capabilities.ask(variant)).verdicts[part]?.reason;
}

describe('a playlist entry becomes a source of the handshake', () => {
  it.each([
    ['dvh1.05.06', 'pq', '5'],
    ['dvhe.08.06', 'pq', '8.1'],
    ['dvh1.08.06', 'hlg', '8.4'],
    ['dav1.10.06', 'pq', '10'],
  ] as const)('%s in %s is Dolby Vision %s', (videoCodec, transferFunction, hdrVersion) => {
    const { video } = variantSource({
      ...AV1_1080,
      videoCodec,
      transferFunction,
    });

    expect(video).toMatchObject({
      range: 'dolbyvision',
      hdrVersion,
    });
  });

  it('names what the playlist leaves out', () => {
    const { video } = variantSource({
      label: 'auto',
      index: 0,
      soundCodecs: [],
      bitrate: 0,
      transferFunction: 'srgb',
    });

    expect(video?.unknown).toEqual(['codec', 'size', 'frame_rate']);
  });

  it.each([
    ['avc1.640028', undefined],
    ['avc1.6E0033', undefined],
    ['avc1.7A0033', ['chroma']],
    ['avc1.F40033', ['chroma']],
    ['hvc1.2.4.L153.90', undefined],
    ['hvc1.4.10.L153.90', ['chroma']],
    ['av01.0.13M.10', undefined],
    ['av01.1.13M.10', ['chroma']],
    ['vp09.02.51.10', undefined],
    ['vp09.03.51.10', ['chroma']],
  ])('leaves the color detail of %s open only when its profile does', (videoCodec, expected) => {
    const { video } = variantSource({
      ...AV1_1080,
      videoCodec,
    });

    expect(video?.unknown).toEqual(expected);
  });
});

describe('VariantCapabilities asks about the exact variant', () => {
  it('sends codec, size, frame rate, bitrate, transfer function and gamut', async () => {
    const decodingInfo = vi.fn(smooth);

    await new VariantCapabilities({ probe: browser({ decodingInfo }) }).ask(AV1_1080);

    expect(decodingInfo.mock.calls).toContainEqual([{
      type: 'media-source',
      video: {
        contentType: 'video/mp4; codecs="av01.0.09M.10.0.110.09.16.09.0"',
        width: 1920,
        height: 1080,
        framerate: 60,
        bitrate: 12_696_800,
        transferFunction: 'pq',
        colorGamut: 'rec2020',
      },
    }]);
  });

  it('asks for the sound codec with its channels', async () => {
    const decodingInfo = vi.fn(smooth);

    await new VariantCapabilities({ probe: browser({ decodingInfo }) }).ask(AV1_1080);

    expect(decodingInfo.mock.calls).toContainEqual([{
      type: 'media-source',
      audio: {
        contentType: 'audio/mp4; codecs="mp4a.40.2"',
        channels: '2',
      },
    }]);
  });

  it('gives two sizes of one codec their own answer', async () => {
    const capabilities = new VariantCapabilities({
      probe: browser({
        decodingInfo: async ({ video }) => ({
          supported: (video?.width ?? 0) < 2560,
          smooth: true,
        }),
      }),
    });

    expect([await reasonFor(capabilities), await reasonFor(capabilities, AV1_1440)])
      .toEqual(['system_says_smooth', 'video_size_unsupported']);
  });

  it('asks the browser the same question once', async () => {
    const decodingInfo = vi.fn(smooth);
    const capabilities = new VariantCapabilities({ probe: browser({ decodingInfo }) });

    await capabilities.ask(AV1_1080);
    await capabilities.ask(AV1_1080);

    expect(decodingInfo.mock.calls.filter(([question]) => question.video)).toHaveLength(1);
  });
});

describe('VariantCapabilities gives a reason for every answer', () => {
  it.each([
    [true, true, 'system_says_smooth'],
    [true, false, 'system_says_rough'],
    [false, false, 'video_codec_missing'],
    // A phone browser answered "not supported" and "smooth" in one reply.
    [false, true, 'video_codec_missing'],
  ])('supported %s with smooth %s is "%s"', async (supported, isSmooth, expected) => {
    const capabilities = new VariantCapabilities({
      probe: browser({
        decodingInfo: async () => ({
          supported,
          smooth: isSmooth,
        }),
      }),
    });

    expect(await reasonFor(capabilities)).toBe(expected);
  });

  it.each([
    [false, 'video_codec_missing'],
    [true, 'system_no_answer'],
    [undefined, 'system_no_answer'],
  ])('without MediaCapabilities, isTypeSupported %s is "%s"', async (supported, expected) => {
    const capabilities = new VariantCapabilities({
      probe: browser({ isTypeSupported: () => supported }),
    });

    expect(await reasonFor(capabilities)).toBe(expected);
  });

  it('falls back to isTypeSupported when the browser rejects the question', async () => {
    const capabilities = new VariantCapabilities({
      probe: browser({
        decodingInfo: async () => {
          throw new TypeError('unknown transfer function');
        },
        isTypeSupported: () => false,
      }),
    });

    expect(await reasonFor(capabilities)).toBe('video_codec_missing');
  });

  it('is unreliable for a codec this browser is known to answer wrongly', async () => {
    const capabilities = new VariantCapabilities({
      probe: browser({
        decodingInfo: smooth,
        isUnreliable: () => true,
      }),
    });

    expect(await reasonFor(capabilities)).toBe('system_unreliable');
  });

  it('stops waiting after the set time when the browser never answers', async () => {
    const capabilities = new VariantCapabilities({
      probe: browser({ decodingInfo: () => new Promise(() => {}) }),
      timeoutMs: 1,
    });

    expect(await reasonFor(capabilities)).toBe('system_no_answer');
  });

  it('is silent only when every sound codec is refused', async () => {
    const capabilities = new VariantCapabilities({
      probe: browser({
        decodingInfo: async (question) => ({
          supported: question.audio?.contentType !== 'audio/mp4; codecs="ec-3"',
          smooth: true,
        }),
      }),
    });
    const outputs = await Promise.all([['ec-3'], ['ec-3', 'mp4a.40.2']].map((soundCodecs) =>
      reasonFor(capabilities, {
        ...AV1_1080,
        soundCodecs,
      }, 'sound_output')));

    expect(outputs).toEqual(['output_passthrough_unsupported', 'output_plays']);
  });
});

describe('a smooth promise without a decoder chip', () => {
  const chipless = browser({
    decodingInfo: async () => ({
      supported: true,
      smooth: true,
      powerEfficient: false,
    }),
  });

  it.each([
    [true, 'no_decoder_chip'],
    [false, 'system_says_smooth'],
  ])('on a device that needs a chip (%s) is "%s"', async (needsChip, expected) => {
    const capabilities = new VariantCapabilities({
      probe: chipless,
      needsChip,
    });

    expect(await reasonFor(capabilities)).toBe(expected);
  });

  it('is known without the frame rate of the variant', async () => {
    const { frameRate, ...withoutFrameRate } = AV1_1080;
    const capabilities = new VariantCapabilities({
      probe: chipless,
      needsChip: true,
    });

    expect(await reasonFor(capabilities, withoutFrameRate)).toBe('no_decoder_chip');
  });

  it('gives way to what playback measured', async () => {
    const capabilities = new VariantCapabilities({
      probe: chipless,
      needsChip: true,
      measured: () => resultsFor('measured_smooth', 60),
    });

    expect(await reasonFor(capabilities)).toBe('measured_smooth');
  });

  it('counts as rough on a phone without any option set', async () => {
    vi.resetModules();
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Linux; Android 14) Mobile' });
    const fresh = await import('../adapters/quality/variant-capabilities');
    const reason = await reasonFor(new fresh.VariantCapabilities({ probe: chipless }));

    vi.unstubAllGlobals();

    expect(reason).toBe('no_decoder_chip');
  });
});

describe('a measured answer', () => {
  it('beats the browser, also when it comes after the browser answered', async () => {
    let playedSmoothly = false;
    const capabilities = new VariantCapabilities({
      probe: browser({
        decodingInfo: async () => ({
          supported: true,
          smooth: false,
        }),
      }),
      measured: () =>
        playedSmoothly
          ? resultsFor('measured_smooth', 60)
          : undefined,
    });
    const before = await reasonFor(capabilities);

    playedSmoothly = true;
    const after = await reasonFor(capabilities);

    expect([before, after]).toEqual(['system_says_rough', 'measured_smooth']);
  });
});
