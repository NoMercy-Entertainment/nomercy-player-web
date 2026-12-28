// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { JudgedVerdicts } from './source-judge';
import type { PictureBox } from './source-ranking';
import type { VideoVariant } from './variant-capabilities';
import type { Verdicts } from './verdicts';
import { videoFactsOf } from './codec-strings';
import { lineVerdict, screenVerdict } from './source-judge';
import { groupOf, rankSources } from './source-ranking';
import { mediaSourceScreen, variantSource } from './variant-capabilities';

export interface AnsweredVariant extends VideoVariant {
  answer: JudgedVerdicts;
}

/** The screen and the box the picture is drawn in, in device pixels. */
export interface VariantPane extends PictureBox {
  hdr: boolean;
}

/** The variant with the verdict of the screen as it is now; the screen can change while playing. */
function onScreen(variant: AnsweredVariant, isHdr: boolean): AnsweredVariant {
  const { video } = variantSource(variant);

  return video
    ? withVerdicts(variant, {
        screen: screenVerdict(mediaSourceScreen(isHdr), video, variant.answer),
      })
    : variant;
}

function withVerdicts(variant: AnsweredVariant, verdicts: Verdicts): AnsweredVariant {
  return {
    ...variant,
    answer: {
      ...variant.answer,
      verdicts: {
        ...variant.answer.verdicts,
        ...verdicts,
      },
    },
  };
}

/** The variant with the verdicts that move while playing: the screen, and the line in bits per second. */
export function judgedNow(
  variant: AnsweredVariant,
  isHdr: boolean,
  bandwidth: number | undefined,
): AnsweredVariant {
  const shown = onScreen(variant, isHdr);

  return variant.bitrate
    ? withVerdicts(shown, { line: lineVerdict(variant.bitrate, bandwidth) })
    : shown;
}

/** The variants this device plays, best first, in the one order that every source has. */
export function rankVariants(
  variants: ReadonlyArray<AnsweredVariant>,
  pane: VariantPane,
): AnsweredVariant[] {
  const judged = variants.map((variant) => {
    const shown = onScreen(variant, pane.hdr);

    return {
      ...shown.answer,
      source: variantSource(variant),
      variant: shown,
    };
  });

  return rankSources(judged, pane).map(({ variant }) => variant);
}

export function isSameCodec(first: VideoVariant, second: VideoVariant): boolean {
  return videoFactsOf(first.videoCodec ?? '').codec === videoFactsOf(second.videoCodec ?? '').codec;
}

/** Same codec and dynamic range, so a player can switch between them without a new decoder. */
export function isSameFamily(first: VideoVariant, second: VideoVariant): boolean {
  return isSameCodec(first, second) && first.transferFunction === second.transferFunction;
}

function isSilent({ answer }: AnsweredVariant): boolean {
  return answer.verdicts.sound_output?.answer === 'no';
}

function isHeardLike(variant: AnsweredVariant, best: AnsweredVariant): boolean {
  return !isSilent(variant) || isSilent(best);
}

function variantGroup(variant: AnsweredVariant): number {
  return groupOf({
    ...variant.answer,
    source: variantSource(variant),
  }) ?? Infinity;
}

/** Whether `variant` plays as well as `best` here: as smooth, and heard when `best` is. */
export function playsAsWellAs(variant: AnsweredVariant, best: AnsweredVariant): boolean {
  return variantGroup(variant) <= variantGroup(best);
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
