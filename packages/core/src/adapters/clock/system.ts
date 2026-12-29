// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { IClock } from './IClock';

/** Nothing reads this. To give the player a clock, use `setup({ clockSource })`, a `() => number`. */
export const systemClock: IClock = {
  now: () => Date.now(),
};
