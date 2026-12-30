// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

export const PROBE_TIMEOUT_MS = 5_000;

/** Ends a small check request in time. Older TV browsers have no `AbortSignal.timeout`. */
export function probeSignal(): AbortSignal {
  const controller = new AbortController();

  setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);

  return controller.signal;
}
