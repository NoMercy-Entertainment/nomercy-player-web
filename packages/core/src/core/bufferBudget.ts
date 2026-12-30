// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

export interface BufferConfig {
  minBufferMs: number;
  maxBufferMs: number;
  bufferForPlaybackMs: number;
  bufferForPlaybackAfterRebufferMs: number;
  backBufferMs: number;
  retainBackBufferFromKeyframe: boolean;
  targetBufferBytes: number;
  isTvDevice: boolean;
}

const BYTES_PER_MB = 1024 * 1024;
const DESIGN_BYTES_PER_MS = 3750;
const BACK_BUFFER_SHARE = 0.2;
const REFERENCE_MB = 50;

function bounded(value: number, floor: number, ceiling: number): number {
  return Math.max(floor, Math.min(ceiling, Math.trunc(value)));
}

function budgetMb(availableMb: number, isTv: boolean, isLowRam: boolean): number {
  const ordinaryShare = 0.15;
  const televisionShare = 0.12;

  if (isLowRam)
    return bounded(availableMb * ordinaryShare, 25, 32);

  if (isTv)
    return bounded(availableMb * televisionShare, 32, 100);

  return bounded(availableMb * ordinaryShare, 32, 175);
}

/** A per-engine recommendation from the host's available memory. It does not change browser buffering. */
function forMemory(availableMb: number, isTv = false, isLowRam = false): BufferConfig {
  const budget = budgetMb(availableMb, isTv, isLowRam);
  const scale = Math.max(0.5, Math.min(2, budget / REFERENCE_MB));
  const targetBufferBytes = budget * BYTES_PER_MB;
  const capMs = Math.trunc(targetBufferBytes * BACK_BUFFER_SHARE / DESIGN_BYTES_PER_MS);

  return {
    minBufferMs: bounded(20000 * scale, 15000, 40000),
    maxBufferMs: bounded(90000 * scale, 50000, 180000),
    bufferForPlaybackMs: isTv
      ? bounded(2000 * scale, 1500, 3000)
      : bounded(5000 * scale, 3000, 10000),
    bufferForPlaybackAfterRebufferMs: isTv
      ? bounded(6000 * scale, 4000, 10000)
      : bounded(12000 * scale, 8000, 20000),
    backBufferMs: Math.min(capMs, bounded(20000 * scale, 10000, 40000)),
    retainBackBufferFromKeyframe: true,
    targetBufferBytes,
    isTvDevice: isTv,
  };
}

export const BufferBudget = { forMemory };
