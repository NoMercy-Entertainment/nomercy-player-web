// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { MediaSupportProbe, VideoVariant } from '../adapters/quality/variant-capabilities';
import { describe, expect, it, vi } from 'vitest';
import { VariantCapabilities } from '../adapters/quality/variant-capabilities';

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
        decodingInfo: async (question) => ({
          supported: question.video?.width !== 2560,
          smooth: true,
        }),
      }),
    });
    const answers = await Promise.all([capabilities.ask(AV1_1080), capabilities.ask(AV1_1440)]);

    expect(answers.map((answer) => answer.picture)).toEqual(['smooth', 'no']);
  });

  it('asks the browser the same question once', async () => {
    const decodingInfo = vi.fn(smooth);
    const capabilities = new VariantCapabilities({ probe: browser({ decodingInfo }) });

    await capabilities.ask(AV1_1080);
    await capabilities.ask(AV1_1080);

    expect(decodingInfo.mock.calls.filter(([question]) => question.video)).toHaveLength(1);
  });
});

describe('VariantCapabilities turns the browser into one word', () => {
  it.each([
    [true, true, 'smooth'],
    [true, false, 'plays'],
    [false, false, 'no'],
    // A phone browser answered "not supported" and "smooth" in one reply.
    [false, true, 'no'],
  ])('supported %s with smooth %s is "%s"', async (supported, isSmooth, expected) => {
    const capabilities = new VariantCapabilities({
      probe: browser({
        decodingInfo: async () => ({
          supported,
          smooth: isSmooth,
        }),
      }),
    });

    expect((await capabilities.ask(AV1_1080)).picture).toBe(expected);
  });

  it.each([
    [false, 'no'],
    [true, 'unknown'],
    [undefined, 'unknown'],
  ])('without MediaCapabilities, isTypeSupported %s is "%s"', async (supported, expected) => {
    const capabilities = new VariantCapabilities({
      probe: browser({ isTypeSupported: () => supported }),
    });

    expect((await capabilities.ask(AV1_1080)).picture).toBe(expected);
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

    expect((await capabilities.ask(AV1_1080)).picture).toBe('no');
  });

  it('is "unknown" for a codec this browser is known to answer wrongly', async () => {
    const capabilities = new VariantCapabilities({
      probe: browser({
        decodingInfo: smooth,
        isUnreliable: () => true,
      }),
    });

    expect((await capabilities.ask(AV1_1080)).picture).toBe('unknown');
  });

  it('is "unknown" after the set time when the browser never answers', async () => {
    const capabilities = new VariantCapabilities({
      probe: browser({ decodingInfo: () => new Promise(() => {}) }),
      timeoutMs: 1,
    });

    expect((await capabilities.ask(AV1_1080)).picture).toBe('unknown');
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
    const answers = await Promise.all([
      capabilities.ask({
        ...AV1_1080,
        soundCodecs: ['ec-3'],
      }),
      capabilities.ask({
        ...AV1_1080,
        soundCodecs: ['ec-3', 'mp4a.40.2'],
      }),
    ]);

    expect(answers.map((answer) => answer.sound)).toEqual(['no', 'smooth']);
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
    ['powerEfficient', 'plays'],
    ['smooth', 'smooth'],
  ] as const)('on a device that prefers "%s" is "%s"', async (preferred, expected) => {
    const capabilities = new VariantCapabilities({
      probe: chipless,
      preferred,
    });

    // Sound is always decoded without a chip, so it keeps its promise.
    expect(await capabilities.ask(AV1_1080)).toEqual({
      picture: expected,
      sound: 'smooth',
      powerEfficient: false,
    });
  });

  it('gives way to what playback measured', async () => {
    const capabilities = new VariantCapabilities({
      probe: chipless,
      preferred: 'powerEfficient',
      measured: () => ({ picture: 'smooth' }),
    });

    expect(await capabilities.ask(AV1_1080)).toEqual({
      picture: 'smooth',
      sound: 'smooth',
    });
  });

  it('counts as "plays" on a phone without any option set', async () => {
    vi.resetModules();
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Linux; Android 14) Mobile' });
    const fresh = await import('../adapters/quality/variant-capabilities');
    const { picture } = await new fresh.VariantCapabilities({ probe: chipless }).ask(AV1_1080);

    vi.unstubAllGlobals();

    expect(picture).toBe('plays');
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
          ? { picture: 'smooth' }
          : undefined,
    });
    const before = await capabilities.ask(AV1_1080);

    playedSmoothly = true;
    const after = await capabilities.ask(AV1_1080);

    expect([before.picture, after.picture]).toEqual(['plays', 'smooth']);
  });
});
