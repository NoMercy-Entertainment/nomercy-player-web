// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** Nothing reads this. To give the player a clock, use `setup({ clockSource })`, a `() => number`. */
export interface IClock {
  now(): number;
}
