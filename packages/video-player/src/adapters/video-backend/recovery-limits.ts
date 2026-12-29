// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { IFetch, IRetryPolicy } from '@nomercy-entertainment/nomercy-player-core';

/** How long the player waits, and how much it gets over, before it ends with a reason. */
export interface RecoveryLimits {
  /** A request that is open and sends nothing for this long ends the source. */
  silentPieceSeconds: number;
  /** A picture that stands this long with nothing coming in ends the source. */
  noLineSeconds: number;
  /** How long a 401 halfway may wait for a new sign-in. */
  signInSeconds: number;
  /** This many missing pieces in a row end the source; fewer are skipped. */
  missingPiecesInARow: number;
  /** Waiting this long while bytes still come in says `line_too_slow`. */
  slowLineSeconds: number;
  /** How far a plain file jumps past a damaged place, times the jump count. */
  damagedSkipSeconds: number;
  /** This many jumps in a row end a damaged plain file. */
  damagedSkipsInARow: number;
}

export const DEFAULT_RECOVERY_LIMITS: Readonly<RecoveryLimits> = {
  silentPieceSeconds: 45,
  noLineSeconds: 140,
  signInSeconds: 40,
  missingPiecesInARow: 3,
  slowLineSeconds: 5,
  damagedSkipSeconds: 1,
  damagedSkipsInARow: 5,
};

export interface FaultRecoveryOptions {
  limits?: Partial<RecoveryLimits> | undefined;
  /** The app's `retryPolicy`; a playlist that does not come is tried again by it. */
  retryPolicy?: IRetryPolicy | undefined;
  /** Asks the app for a new sign-in. */
  renewSignIn?: (() => Promise<void>) | undefined;
  /** `true` while the server still writes the source that plays; a missing piece is waited for. */
  isMadeNow?: (() => boolean) | undefined;
  fetch?: IFetch | undefined;
}
