// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlaybackAnswer, VariantAnswer, VideoVariant } from './variant-capabilities';
import { hdrAbrCeiling } from './hdr-policy';
import { sizeAbrCeiling } from './size-policy';

export interface AnsweredVariant extends VideoVariant {
  answer: VariantAnswer;
}

/** The screen and the box the picture is drawn in, in device pixels. */
export interface VariantPane {
  hdr: boolean;
  widthPx: number;
  heightPx: number;
}

/** Lower is better. `'no'` is never ranked. */
const ANSWER_ORDER = {
  smooth: 0,
  plays: 1,
  unknown: 2,
  no: 3,
} as const satisfies Record<PlaybackAnswer, number>;

/** Best picture for the bitrate first. */
const CODEC_FAMILIES = [
  /^(?:av01|dav1)/i,
  /^(?:hvc1|hev1|dvh1|dvhe)/i,
  /^vp0?9/i,
  /^avc/i,
] as const satisfies RegExp[];

function codecOrder(variant: VideoVariant): number {
  const position = CODEC_FAMILIES.findIndex((family) => family.test(variant.videoCodec ?? ''));

  return position === -1
    ? CODEC_FAMILIES.length
    : position;
}

function tallest(variants: ReadonlyArray<VideoVariant>): number {
  return Math.max(...variants.map((variant) => variant.height ?? 0));
}

/** Heights from the best fit for the pane to the worst, by asking the size policy repeatedly. */
function heightsByFit(variants: ReadonlyArray<VideoVariant>, pane: VariantPane): number[] {
  const heights: number[] = [];
  let remaining = [...variants];

  while (remaining.length > 0) {
    const ceiling = sizeAbrCeiling(remaining, pane.widthPx, pane.heightPx);
    const height = ceiling?.height ?? tallest(remaining);

    heights.push(height);
    remaining = remaining.filter((variant) => (variant.height ?? 0) !== height);
  }

  return heights;
}

function compareOrder(first: ReadonlyArray<number>, second: ReadonlyArray<number>): number {
  const deciding = first.findIndex((value, index) => value !== second[index]);

  return (first[deciding] ?? 0) - (second[deciding] ?? 0);
}

/**
 * Orders the variants this device plays, best first: heard before silent, a range the
 * screen shows, smooth, HDR, the size for the pane, frame rate, a decoder chip, then codec.
 */
export function rankVariants(
  variants: ReadonlyArray<AnsweredVariant>,
  pane: VariantPane,
): AnsweredVariant[] {
  const playable = variants.filter((variant) => variant.answer.picture !== 'no');
  const heights = heightsByFit(playable, pane);
  const prefersSdr = hdrAbrCeiling(playable, pane.hdr) !== null;
  const ranked = playable.map((variant) => {
    const isHdr = variant.dynamicRange === 'hdr';

    return {
      variant,
      order: [
        Number(variant.answer.sound === 'no'),
        Number(prefersSdr && isHdr),
        ANSWER_ORDER[variant.answer.picture],
        Number(!isHdr),
        heights.indexOf(variant.height ?? 0),
        -(variant.frameRate ?? 0),
        Number(variant.answer.powerEfficient === false),
        codecOrder(variant),
        -variant.bitrate,
      ],
    };
  });

  ranked.sort((first, second) => compareOrder(first.order, second.order));

  return ranked.map((entry) => entry.variant);
}

export function isSameCodec(first: VideoVariant, second: VideoVariant): boolean {
  return codecOrder(first) === codecOrder(second);
}

/** Same codec and dynamic range, so a player can switch between them without a new decoder. */
export function isSameFamily(first: VideoVariant, second: VideoVariant): boolean {
  return isSameCodec(first, second) && first.transferFunction === second.transferFunction;
}

function isHeardLike(variant: AnsweredVariant, best: AnsweredVariant): boolean {
  return variant.answer.sound !== 'no' || best.answer.sound === 'no';
}

/** Whether `variant` plays as well as `best` here: as smooth, and heard when `best` is. */
export function playsAsWellAs(variant: AnsweredVariant, best: AnsweredVariant): boolean {
  return isHeardLike(variant, best) &&
    ANSWER_ORDER[variant.answer.picture] <= ANSWER_ORDER[best.answer.picture];
}

/** Whether `variant` may stand in for `best`: never silence for sound, nor HDR for SDR. */
function canStandInFor(variant: AnsweredVariant, best: AnsweredVariant): boolean {
  const keepsRange = variant.dynamicRange !== 'hdr' || best.dynamicRange === 'hdr';

  return keepsRange && isHeardLike(variant, best);
}

/** The variants bandwidth may move between, per family, best family first. */
function familiesOf(ranked: ReadonlyArray<AnsweredVariant>): AnsweredVariant[][] {
  const families: AnsweredVariant[][] = [];
  let remaining = [...ranked];

  while (remaining.length > 0) {
    const family = adaptationVariants(remaining);

    families.push(family);

    remaining = remaining.filter((variant) =>
      !family.some((member) => isSameFamily(member, variant)));
  }

  return families;
}

function lowestBitrate(variants: ReadonlyArray<VideoVariant>): number {
  return Math.min(...variants.map((variant) => variant.bitrate));
}

/** In bits per second. hls.js trusts no unmeasured connection above 5 Mbps either. */
export const DEFAULT_START_BITRATE_LIMIT = 5_000_000;

/** Share of a measured connection a better family may use; hls.js moves up at the same 0.7. */
export const BANDWIDTH_SHARE_TO_MOVE_UP = 0.7;

/** The families that may play here, best first. */
function startableFamilies(ranked: ReadonlyArray<AnsweredVariant>): AnsweredVariant[][] {
  const [best] = ranked;

  return best
    ? familiesOf(ranked.filter((variant) => canStandInFor(variant, best)))
    : [];
}

function fits(family: ReadonlyArray<AnsweredVariant>, bandwidth: number): boolean {
  return lowestBitrate(family) <= bandwidth;
}

/**
 * The best family with a variant that fits `bandwidth`, in bits per second, or the family
 * with the smallest variant when nothing fits. Leave `bandwidth` out when it is not measured.
 */
export function startingVariants(
  ranked: ReadonlyArray<AnsweredVariant>,
  bandwidth: number = DEFAULT_START_BITRATE_LIMIT,
): AnsweredVariant[] {
  const families = startableFamilies(ranked);
  const [smallest = []] = [...families].sort((first, second) =>
    lowestBitrate(first) - lowestBitrate(second));

  return families.find((family) => fits(family, bandwidth)) ?? smallest;
}

/** Whether `variant` gives the picture and sound of `best`, whatever its codec. */
function showsAsWellAs(variant: AnsweredVariant, best: AnsweredVariant): boolean {
  const isSamePicture = variant.dynamicRange === best.dynamicRange &&
    variant.height === best.height &&
    (variant.frameRate ?? 0) >= (best.frameRate ?? 0);

  return isSamePicture && playsAsWellAs(variant, best);
}

/** `startingVariants` for a screen that changed while playing: in the same codec when that looks as good. */
export function variantsForNewScreen(
  ranked: ReadonlyArray<AnsweredVariant>,
  current: VideoVariant,
  bandwidth: number = DEFAULT_START_BITRATE_LIMIT,
): AnsweredVariant[] {
  const starting = startingVariants(ranked, bandwidth);
  const sameCodec = startingVariants(
    ranked.filter((variant) => isSameCodec(variant, current)),
    bandwidth,
  );
  const [best] = starting;
  const [bestOfCodec] = sameCodec;
  const canStay = best && bestOfCodec && showsAsWellAs(bestOfCodec, best);

  return canStay && fits(sameCodec, Math.max(bandwidth, lowestBitrate(starting)))
    ? sameCodec
    : starting;
}

/** The best family above `current` that a measured connection carries easily; empty without one. */
export function betterVariants(
  ranked: ReadonlyArray<AnsweredVariant>,
  current: VideoVariant,
  measuredBandwidth: number,
): AnsweredVariant[] {
  const families = startableFamilies(ranked);
  const currentRank = families.findIndex((family) =>
    family.some((variant) => isSameFamily(variant, current)));

  return families
    .slice(0, Math.max(currentRank, 0))
    .find((family) => fits(family, measuredBandwidth * BANDWIDTH_SHARE_TO_MOVE_UP)) ?? [];
}

/** The variants that bandwidth may move between: the best one and its smaller family. */
export function adaptationVariants(ranked: ReadonlyArray<AnsweredVariant>): AnsweredVariant[] {
  const [best] = ranked;

  if (!best)
    return [];

  const bestHeight = best.height ?? 0;

  return ranked.filter((variant) => {
    const fitsPane = (variant.height ?? 0) <= bestHeight;

    return fitsPane && isSameFamily(variant, best) && playsAsWellAs(variant, best);
  });
}
