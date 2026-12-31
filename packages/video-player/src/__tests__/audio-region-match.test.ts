// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { describe, expect, it } from 'vitest';
import { matchAudioTrack } from '../player/track-language-memory';

const us = {
  id: 'us',
  language: 'en-US',
  label: 'English (US)',
};
const gb = {
  id: 'gb',
  language: 'en-GB',
  label: 'English (UK)',
};
const plain = {
  id: 'plain',
  language: 'en',
  label: 'English',
};

describe('matchAudioTrack region matching', () => {
  it('picks the en-GB track when an en-US track comes first', () => {
    const tracks = [us, gb];

    expect(matchAudioTrack(tracks, 'en-GB', null, undefined)).toBe(1);
  });

  it('picks the en-GB track when the en-US track is the default', () => {
    const tracks = [
      {
        ...us,
        default: true,
      },
      gb,
    ];

    expect(matchAudioTrack(tracks, 'en-GB', null, undefined)).toBe(1);
  });

  it('picks the en-GB track when the en-US track has more channels', () => {
    const tracks = [
      {
        ...us,
        channels: 6,
      },
      {
        ...gb,
        channels: 2,
      },
    ];

    expect(matchAudioTrack(tracks, 'en-GB', null, undefined)).toBe(1);
  });

  it('prefers the regionless en track when the wanted tag has no region', () => {
    const tracks = [us, plain];

    expect(matchAudioTrack(tracks, 'en', null, undefined)).toBe(1);
  });

  it('falls back to en-US when no en-GB track exists', () => {
    const tracks = [
      us,
      {
        id: 'fr',
        language: 'fr',
        label: 'Francais',
      },
    ];

    expect(matchAudioTrack(tracks, 'en-GB', null, undefined)).toBe(0);
  });

  it('takes en-US when only en is wanted and only en-US exists', () => {
    const tracks = [us];

    expect(matchAudioTrack(tracks, 'en', null, undefined)).toBe(0);
  });

  it('does not count an unplayable en-GB track as the region match', () => {
    const tracks = [
      us,
      {
        ...gb,
        playable: false,
      },
    ];

    expect(matchAudioTrack(tracks, 'en-GB', null, undefined)).toBe(0);
  });

  it('compares regions without regard to case', () => {
    const tracks = [
      us,
      {
        ...gb,
        language: 'EN-gb',
      },
    ];

    expect(matchAudioTrack(tracks, 'en-GB', null, undefined)).toBe(1);
  });

  it('treats eng-gb as equal to en-GB', () => {
    const tracks = [us, gb];

    expect(matchAudioTrack(tracks, 'eng-gb', null, undefined)).toBe(1);
  });

  it('treats eng as equal to en', () => {
    const tracks = [us, plain];

    expect(matchAudioTrack(tracks, 'eng', null, undefined)).toBe(1);
  });

  it('keeps the main en-GB track over an en-GB commentary listed first', () => {
    const tracks = [
      {
        id: 'ad',
        language: 'en-GB',
        label: 'English (UK) Audio Description',
      },
      gb,
    ];

    expect(matchAudioTrack(tracks, 'en-GB', null, undefined)).toBe(1);
  });

  it('takes the en-GB commentary over a main en-US track', () => {
    const tracks = [
      {
        ...us,
        default: true,
      },
      {
        id: 'ad',
        language: 'en-GB',
        label: 'English (UK) Commentary',
      },
    ];

    expect(matchAudioTrack(tracks, 'en-GB', null, undefined)).toBe(1);
  });

  it('tells zh-Hant-HK apart from zh-Hant-TW', () => {
    const tracks = [
      {
        id: 'hk',
        language: 'zh-Hant-HK',
        label: 'Cantonese',
      },
      {
        id: 'tw',
        language: 'zh-Hant-TW',
        label: 'Mandarin (Traditional)',
      },
    ];

    expect(matchAudioTrack(tracks, 'zh-Hant-TW', null, undefined)).toBe(1);
  });

  it('keeps the viewer pick in the wanted language even with another region', () => {
    const tracks = [us, gb];

    expect(matchAudioTrack(tracks, 'en-GB', 0, undefined)).toBe(0);
  });
});
