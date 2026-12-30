// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { VideoCodec } from './codec-strings';
import type { JudgeContext, JudgedVerdicts, SourceJudge } from './source-judge';
import type {
  RequestableSource,
  SourceOffer,
  SourceRequest,
  SourceRequestReason,
  SourceVersion,
} from './source-offer';
import type { Part, Verdict, Verdicts } from './verdicts';
import { sizeAbrCeiling } from './size-policy';
import { isRequestable } from './source-offer';
import { isLoadReason, SOURCE_PARTS } from './verdicts';

export interface JudgedSource extends JudgedVerdicts {
  source: SourceVersion | RequestableSource;
}

/** The box the picture is drawn in, in device pixels. */
export interface PictureBox {
  widthPx: number;
  heightPx: number;
}

export interface RankingPane extends PictureBox {
  /** The codecs the app wants first; the others follow in the default order. */
  codecOrder?: ReadonlyArray<VideoCodec>;
}

type SourceDecision =
  | {
    kind: 'play';
    version: SourceVersion;
    startSeconds: number;
  } |
  { kind: 'request'; request: SourceRequest } |
  { kind: 'nothingLeft' };

export interface OfferAnswer {
  /** Best first. Empty when nothing of the offer plays here. */
  ranked: JudgedSource[];
  verdicts?: Readonly<Record<string, Verdicts>>;
  decision?: SourceDecision;
  /** Every version and target, the refused ones too. */
  judged: JudgedSource[];
  /** Why the version with the best picture does not play as it should. */
  because?: SourceRequestReason;
}

/** Best picture for the bitrate first. */
const CODECS_BY_PICTURE = ['Av1', 'H265', 'Vp9', 'H264'] as const satisfies VideoCodec[];

function isRefused(verdicts: Verdicts, part: Part): boolean {
  return verdicts[part]?.answer === 'no';
}

export function isTooHeavyNow({ video_decoder: picture }: Verdicts): boolean {
  return picture !== undefined && isLoadReason(picture.reason);
}

/** `true` when no picture comes out of it here. Heat, power and memory never do that. */
export function isUnplayable(verdicts: Verdicts): boolean {
  return isRefused(verdicts, 'container') ||
    (isRefused(verdicts, 'video_decoder') && !isTooHeavyNow(verdicts)) ||
    isRefused(verdicts, 'screen');
}

/** Nobody hears it. A sound decoder that only says no may not be needed; one that stopped was. */
export function isSilent(verdicts: Verdicts): boolean {
  return isRefused(verdicts, 'sound_output') ||
    verdicts.sound_decoder?.reason === 'measured_decode_error';
}

/** The group of the contract, 1 to 7; `undefined` for a source that never goes in the list. */
export function groupOf({ source, verdicts }: JudgedSource): number | undefined {
  const isTarget = isRequestable(source);
  const isUnheard = isSilent(verdicts);

  if (isUnplayable(verdicts) || (isTarget && isUnheard))
    return undefined;

  if (isUnheard)
    return 7;

  if (isTooHeavyNow(verdicts) || isRefused(verdicts, 'line'))
    return 6;

  const { container, video_decoder: picture, sound_decoder: sound } = verdicts;
  // A picture that was measured has played, so nothing about its source is open any more.
  const isUnknown = picture?.proof.kind !== 'measured' &&
    [container, picture, verdicts.screen, sound].some((verdict) =>
      verdict?.answer === 'not_known');
  const isRough = picture?.answer === 'plays';

  if (isTarget) {
    return isUnknown || isRough || source.slow
      ? 5
      : 3;
  }

  if (isUnknown)
    return 2;

  return isRough
    ? 4
    : 1;
}

function heightOf({ source }: JudgedSource): number {
  return source.video?.height ?? 0;
}

/** Heights from the best fit for the box to the worst, by asking the size policy repeatedly. */
export function heightsByFit(allHeights: ReadonlyArray<number>, box: PictureBox): number[] {
  const heights: number[] = [];
  let remaining = [...new Set(allHeights)];

  while (remaining.length > 0) {
    const levels = remaining.map((height, index) => ({
      height,
      index,
      bitrate: 0,
      label: '',
    }));
    const best = sizeAbrCeiling(levels, box.widthPx, box.heightPx)?.height ??
      Math.max(...remaining);

    heights.push(best);
    remaining = remaining.filter((height) => height !== best);
  }

  return heights;
}

export function compareOrder(
  first: ReadonlyArray<number>,
  second: ReadonlyArray<number>,
): number {
  const deciding = first.findIndex((value, index) => value !== second[index]);

  return (first[deciding] ?? 0) - (second[deciding] ?? 0);
}

/** 0 when the screen uses the extra HDR data, 2 when it shows only the base picture, else 1. */
function extraDataOrder({ source, verdicts: { screen } }: JudgedSource): number {
  const range = source.video?.range;
  const hasExtraData = range === 'hdr10plus' || range === 'dolbyvision';

  if (screen?.reason === 'screen_shows_base_range')
    return 2;

  return hasExtraData && screen?.reason === 'screen_shows_range'
    ? 0
    : 1;
}

/** The order inside a group. A decoder chip only decides between two equal pictures. */
function pictureOrder(
  judged: JudgedSource,
  heights: ReadonlyArray<number>,
  codecOrder: ReadonlyArray<VideoCodec> = [],
): number[] {
  const { source, verdicts, powerEfficient } = judged;
  const codecs: string[] = [...new Set([...codecOrder, ...CODECS_BY_PICTURE])];
  const codec = codecs.indexOf(source.video?.codec ?? '');
  const range = source.video?.range ?? 'sdr';

  return [
    Number(verdicts.screen?.reason === 'screen_range_mapped'),
    Number(range === 'sdr'),
    heights.indexOf(heightOf(judged)),
    -(source.video?.frameRate ?? 0),
    extraDataOrder(judged),
    Number(isRequestable(source) && source.videoAction === 'encode'),
    Number(powerEfficient === false),
    codec === -1
      ? codecs.length
      : codec,
    -(source.bitrate ?? 0),
  ];
}

/** One list of versions and targets that play here, best first. */
export function rankSources<Judged extends JudgedSource>(
  judged: ReadonlyArray<Judged>,
  pane: RankingPane,
): Judged[] {
  const heights = heightsByFit(judged.map(heightOf), pane);
  const entries = judged.flatMap((entry) => {
    const group = groupOf(entry);

    if (group === undefined)
      return [];

    const smallestFirst = group === 6
      ? [entry.source.bitrate ?? 0]
      : [];

    return [{
      entry,
      order: [group, ...smallestFirst, ...pictureOrder(entry, heights, pane.codecOrder)],
    }];
  });

  entries.sort((first, second) => compareOrder(first.order, second.order));

  return entries.map(({ entry }) => entry);
}

function reasonOf(part: Part, verdict: Verdict): SourceRequestReason {
  return {
    part,
    reason: verdict.reason,
    ...(verdict.answer === 'no' && verdict.scope === 'property'
      ? { property: verdict.property }
      : {}),
  };
}

/** The first part that keeps `verdicts` from playing as it should. */
export function firstObstacle(verdicts: Verdicts): SourceRequestReason | undefined {
  const { sound_output: output } = verdicts;
  const isOutputRestricted = output?.answer === 'no' && 'lasts' in output;
  const skipsDecoder = isOutputRestricted || output?.reason === 'output_passthrough';
  const parts = SOURCE_PARTS.filter((part) => part !== 'sound_decoder' || !skipsDecoder);
  const refused = parts.find((part) => isRefused(verdicts, part));
  const rough = parts.find((part) => part !== 'screen' && verdicts[part]?.answer === 'plays');
  const part = refused ?? rough;
  const verdict = part && verdicts[part];

  return part && verdict && reasonOf(part, verdict);
}

function hasPlainSibling(source: SourceVersion | RequestableSource, offer: SourceOffer): boolean {
  return 'url' in source && offer.versions.some(({ url, video }) =>
    url === source.url && (video?.range === 'sdr' || video?.range === 'hlg'));
}

/** The answer of this device to an offer; what playback showed (`known`, per id) goes over it. */
function decisionOf(offerId: string, first?: JudgedSource, because?: SourceRequestReason): SourceDecision {
  if (!first)
    return { kind: 'nothingLeft' };

  const startSeconds = 0;

  if (!isRequestable(first.source)) {
    return {
      kind: 'play',
      version: first.source,
      startSeconds,
    };
  }

  return {
    kind: 'request',
    request: {
      offerId,
      target: first.source,
      startSeconds,
      ...(because
        ? { because }
        : {}),
    },
  };
}

export async function answerOffer(
  judge: SourceJudge,
  offer: SourceOffer,
  pane: RankingPane,
  context: JudgeContext = {},
  known: ReadonlyMap<string, Verdicts> = new Map(),
): Promise<OfferAnswer> {
  const judged = await Promise.all([...offer.versions, ...offer.targets].map(async (source) => {
    const { verdicts, ...details } = await judge.judge(source, {
      ...context,
      hasPlainSibling: hasPlainSibling(source, offer),
    });

    return {
      source,
      ...details,
      verdicts: {
        ...verdicts,
        ...known.get(source.id),
      },
    };
  }));
  const versions = judged.filter(({ source }) => !isRequestable(source));
  const heights = heightsByFit(versions.map(heightOf), pane);
  const [best] = versions
    .map((entry) => ({
      entry,
      order: pictureOrder(entry, heights, pane.codecOrder),
    }))
    .sort((first, second) => compareOrder(first.order, second.order));
  const because = best && firstObstacle(best.entry.verdicts);
  const ranked = rankSources(judged, pane);

  return {
    ranked,
    decision: decisionOf(offer.id, ranked[0], because),
    verdicts: Object.fromEntries(judged.map(({ source, verdicts }) => [source.id, verdicts])),
    judged,
    ...(because
      ? { because }
      : {}),
  };
}
