// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { MeasuredResult, MeasuredResults } from '../adapters/quality/source-judge';

/** What the memory gives for `reason`: silence is of the sound, all else of the picture. */
export function resultsFor(reason: MeasuredResult['reason'], atSeconds: number): MeasuredResults {
  return reason === 'measured_no_sound'
    ? {
        sound: {
          reason,
          atSeconds,
        },
      }
    : {
        picture: {
          reason,
          atSeconds,
        },
      };
}
