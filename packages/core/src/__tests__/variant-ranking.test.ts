// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { MediaSupportProbe } from '../adapters/quality/playback-host';
import type { MeasuredResult } from '../adapters/quality/source-judge';
import type { VideoVariant } from '../adapters/quality/variant-capabilities';
import type { AnsweredVariant } from '../adapters/quality/variant-ranking';
import shared from '@nomercy-entertainment/test-support/variant-ranking.json';
import { describe, expect, it } from 'vitest';
import { VariantCapabilities } from '../adapters/quality/variant-capabilities';
import {
  adaptationVariants,
  BANDWIDTH_SHARE_TO_STAY,
  bandwidthShareToMoveUp,
  bandwidthShareToStay,
  betterVariants,
  bufferToKeep,
  rankVariants,
  startingVariants,
  variantsForNewScreen,
} from '../adapters/quality/variant-ranking';
import { resultsFor } from './measured-results';

interface RankingCase {
  device: string;
  ladder: string;
  pane: number[];
  measured: object;
}

type PlaybackAnswer = 'smooth' | 'plays' | 'no' | 'unknown';

const MEASURED_REASONS = {
  smooth: 'measured_smooth',
  plays: 'measured_dropped_frames',
  no: 'measured_decode_error',
} as const satisfies Record<string, MeasuredResult['reason']>;

const variants = new Map(Object.entries(shared.variants));
const ladders = new Map(Object.entries(shared.ladders));
const devices = new Map(Object.entries(shared.devices));

function isPlaybackAnswer(value: string): value is PlaybackAnswer {
  return ['smooth', 'plays', 'no', 'unknown'].includes(value);
}

function required<Value>(value: Value | undefined, name: string): Value {
  if (value === undefined)
    throw new Error(`variant-ranking.json has no "${name}"`);

  return value;
}

function answerIn(answers: object, name: string): PlaybackAnswer | undefined {
  const answer = new Map<string, string>(Object.entries(answers)).get(name);

  if (answer !== undefined && !isPlaybackAnswer(answer))
    throw new Error(`"${answer}" is not an answer`);

  return answer;
}

function variantNamed(name: string, index: number): VideoVariant {
  const variant = required(variants.get(name), name);
  const isHdr = variant.transferFunction === 'pq';

  return {
    ...variant,
    label: name,
    index,
    transferFunction: isHdr
      ? 'pq'
      : 'srgb',
    dynamicRange: isHdr
      ? 'hdr'
      : 'sdr',
  };
}

/** The browser of the device in `shape`: it answers a question as that device did. */
function browserOf(shape: RankingCase, ladder: ReadonlyArray<VideoVariant>): MediaSupportProbe {
  const { answers, silentCodecs, withoutChip } = required(devices.get(shape.device), shape.device);
  const silent: string[] = silentCodecs;
  const chipless: string[] = withoutChip;

  return {
    isTypeSupported: () => undefined,
    isUnreliable: () => false,
    decodingInfo: async ({ video, audio }) => {
      const asked = ladder.find(({ videoCodec, height }) =>
        video?.contentType.includes(`"${videoCodec}"`) && video.height === height);
      const answer = asked
        ? answerIn(answers, asked.label) ?? 'smooth'
        : 'smooth';

      if (answer === 'unknown')
        throw new TypeError('the browser does not know');

      return {
        supported: answer !== 'no' &&
          !silent.some((codec) => audio?.contentType.includes(`"${codec}"`)),
        smooth: answer === 'smooth',
        powerEfficient: !asked || !chipless.includes(asked.label),
      };
    },
  };
}

async function rank(shape: RankingCase): Promise<AnsweredVariant[]> {
  const ladder = required(ladders.get(shape.ladder), shape.ladder).map(variantNamed);
  const [widthPx = 0, heightPx = 0] = shape.pane;
  const { preferred } = required(devices.get(shape.device), shape.device);
  const capabilities = new VariantCapabilities({
    probe: browserOf(shape, ladder),
    needsChip: preferred === 'powerEfficient',
    measured: ({ id }) => {
      const answer = answerIn(shape.measured, ladder[Number(id)]?.label ?? '');

      return answer && answer !== 'unknown'
        ? resultsFor(MEASURED_REASONS[answer], 60)
        : undefined;
    },
  });
  const answered = await Promise.all(ladder.map(async (variant) => ({
    ...variant,
    answer: await capabilities.ask(variant),
  })));

  return rankVariants(
    answered,
    {
      hdr: required(devices.get(shape.device), shape.device).hdr,
      widthPx,
      heightPx,
    },
  );
}

function labels(ranked: ReadonlyArray<AnsweredVariant>): string[] {
  return ranked.map((variant) => variant.label);
}

describe('rankVariants on a measured device', () => {
  it.each(shared.cases)('$name', async (shape) => {
    const [best] = await rank(shape);

    expect(best?.label).toBe(shape.best);
  });

  it.each(shared.cases)('leaves out only what is refused: $name', async (shape) => {
    const ladder = required(ladders.get(shape.ladder), shape.ladder);
    const { answers } = required(devices.get(shape.device), shape.device);
    const playable = ladder.filter((name) =>
      (answerIn(shape.measured, name) ?? answerIn(answers, name)) !== 'no');

    expect(labels(await rank(shape)).sort()).toEqual(playable.sort());
  });

  it.each(shared.cases)('never ranks a refused variant: $name', async (shape) => {
    const refused: string[] = shape.refused;
    const ranked = labels(await rank(shape));

    expect(ranked.filter((name) => refused.includes(name))).toEqual([]);
  });

  it('answers an empty ladder with an empty ranking', () => {
    const ranked = rankVariants([], {
      hdr: true,
      widthPx: 1920,
      heightPx: 1080,
    });

    expect(ranked).toEqual([]);
  });
});

describe('startingVariants picks the family this connection carries', () => {
  it.each(shared.slowConnections)('$name', async (shape) => {
    const starting = startingVariants(await rank(shape), shape.bandwidth ?? undefined);

    expect(labels(starting)).toEqual(shape.startsIn);
  });
});

describe('moving up on a measured line', () => {
  const levels = [
    { height: 360, bitrate: 580_000 },
    { height: 540, bitrate: 1_200_000 },
    { height: 720, bitrate: 2_390_000 },
  ];
  const sample = {
    levels,
    current: 1,
    next: 2,
    bandwidth: 3_280_000,
    seconds: 18,
    duration: 3.2,
    wait: 0.1,
    metered: false,
    replaced: false,
  };

  it.each([
    [2.99, 0.7],
    [3.01, 0.70026667],
    [8.99, 0.85973333],
    [9.01, 0.86],
  ])('uses the headroom at %s seconds', (seconds, share) => {
    expect(bandwidthShareToMoveUp(seconds)).toBeCloseTo(share, 6);
  });

  it('keeps two pieces when 720p fits on the steady line', () => {
    expect(bufferToKeep(sample)).toBe(6.4);
  });

  it.each([
    [8, 1_670_000, true],
    [7.6, 1_670_000, false],
    [8, 820_000, false],
    [8, undefined, false],
    [8, 0, false],
  ])('protects the reserve at %s seconds and %s bps', (seconds, latest, hold) => {
    const bandwidth = 2_100_000;
    const bitrate = 2_390_000;
    const share = bandwidthShareToStay({
      seconds,
      latest,
      bandwidth,
      bitrate,
      duration: sample.duration,
      wait: sample.wait,
    });

    expect(share * bandwidth >= bitrate).toBe(hold);
  });

  it('allows for the playlist and first piece on a slow server', () => {
    expect(bufferToKeep({ ...sample, wait: 3 })).toBeCloseTo(8.332);
  });

  it('still has room for the same step after the buffer shrinks', () => {
    expect(bufferToKeep({ ...sample, bandwidth: 2_790_000 })).toBe(9);
  });

  it('can replace the tail just beyond two pieces', () => {
    expect(bufferToKeep({ ...sample, seconds: 6.41 })).toBe(6.4);
  });

  it.each([
    { bandwidth: undefined },
    { bandwidth: Number.NaN },
    { seconds: 6.4 },
    { seconds: 6.39 },
    { bandwidth: 2_770_000 },
    { duration: 0 },
    { levels: levels.slice(0, 1), current: 0 },
    { levels: [...levels.slice(0, 2), { height: 720, bitrate: 1_200_000 }] },
    { levels: [...levels.slice(0, 2), { height: 540, bitrate: 2_390_000 }] },
    { levels: [...levels.slice(0, 2), { height: 544, bitrate: 2_390_000 }] },
    { metered: true },
    { replaced: true },
    { current: 2, next: 1 },
  ])('leaves the buffer alone for %o', (change) => {
    expect(bufferToKeep({ ...sample, ...change })).toBeUndefined();
  });

  it('does not drop back when the line crosses the upgrade threshold again', () => {
    const rates = [2_770_000, 2_790_000, 2_770_000, 2_790_000];
    let height = 540;
    const shown = rates.map((bandwidth) => {
      const share = height === 720
        ? BANDWIDTH_SHARE_TO_STAY
        : bandwidthShareToMoveUp(sample.seconds);

      height = bandwidth * share >= 2_390_000
        ? 720
        : 540;

      return height;
    });

    expect(shown).toEqual([540, 720, 720, 720]);
  });
});

describe('betterVariants moves up when the measured connection has room', () => {
  it('takes the better family with nine seconds in reserve at 35 Mbps', async () => {
    const shape = required(shared.measuredWhilePlaying[0], 'HDR ladder');
    const better = betterVariants(await rank(shape), variantNamed(shape.playing, 0), 35_000_000, 9);

    expect(labels(better)).toEqual(['hevc-hdr10-2160']);
  });

  it.each(shared.measuredWhilePlaying)('$name', async (shape) => {
    const better = betterVariants(
      await rank(shape),
      variantNamed(shape.playing, 0),
      shape.bandwidth,
    );

    expect(labels(better)).toEqual(shape.movesTo);
  });
});

describe('variantsForNewScreen changes the codec only for a better picture', () => {
  it.each(shared.screenTurnedHdr)('$name', async (shape) => {
    const chosen = variantsForNewScreen(
      await rank(shape),
      variantNamed(shape.playing, 0),
      shape.bandwidth,
    );

    expect(labels(chosen)).toEqual(shape.movesTo);
  });
});

describe('adaptationVariants keeps bandwidth switches inside the best family', () => {
  it.each(shared.cases)('$name', async (shape) => {
    const adapting = adaptationVariants(await rank(shape));

    expect(labels(adapting).sort()).toEqual([...shape.adaptsOver].sort());
  });
});
