// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlaybackAnswer } from '../adapters/quality/variant-capabilities';
import type { AnsweredVariant } from '../adapters/quality/variant-ranking';
import shared from '@nomercy-entertainment/test-support/variant-ranking.json';
import { describe, expect, it } from 'vitest';
import {
  adaptationVariants,
  rankVariants,
  startingVariants,
} from '../adapters/quality/variant-ranking';

type RankingCase = Pick<
  (typeof shared.cases)[number],
  'device' | 'ladder' | 'pane' | 'measured'
>;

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

function pictureAnswer(name: string, shape: RankingCase): PlaybackAnswer {
  const device = required(devices.get(shape.device), shape.device);
  const answers = new Map<string, string>([
    ...Object.entries(device.answers),
    ...Object.entries(shape.measured),
  ]);
  const answer = answers.get(name) ?? 'smooth';

  if (!isPlaybackAnswer(answer))
    throw new Error(`"${answer}" is not an answer`);

  return answer;
}

function answered(name: string, index: number, shape: RankingCase): AnsweredVariant {
  const variant = required(variants.get(name), name);
  const silentCodecs: string[] = required(devices.get(shape.device), shape.device).silentCodecs;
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
    answer: {
      picture: pictureAnswer(name, shape),
      sound: variant.soundCodecs.every((codec) => silentCodecs.includes(codec))
        ? 'no'
        : 'smooth',
    },
  };
}

function rank(shape: RankingCase): AnsweredVariant[] {
  const ladder = required(ladders.get(shape.ladder), shape.ladder);
  const [widthPx = 0, heightPx = 0] = shape.pane;

  return rankVariants(
    ladder.map((name, index) => answered(name, index, shape)),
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
  it.each(shared.cases)('$name', (shape) => {
    expect(labels(rank(shape))[0]).toBe(shape.best);
  });

  it.each(shared.cases)('leaves out only what is refused: $name', (shape) => {
    const ladder = required(ladders.get(shape.ladder), shape.ladder);
    const playable = ladder.filter((name) => pictureAnswer(name, shape) !== 'no');

    expect(labels(rank(shape)).sort()).toEqual(playable.sort());
  });

  it.each(shared.cases)('never ranks a refused variant: $name', (shape) => {
    const refused: string[] = shape.refused;

    expect(labels(rank(shape)).filter((name) => refused.includes(name))).toEqual([]);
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
  it.each(shared.slowConnections)('$name', (shape) => {
    const starting = startingVariants(rank(shape), shape.bandwidth ?? undefined);

    expect(labels(starting)).toEqual(shape.startsIn);
  });
});

describe('adaptationVariants keeps bandwidth switches inside the best family', () => {
  it.each(shared.cases)('$name', (shape) => {
    expect(labels(adaptationVariants(rank(shape))).sort()).toEqual([...shape.adaptsOver].sort());
  });
});
