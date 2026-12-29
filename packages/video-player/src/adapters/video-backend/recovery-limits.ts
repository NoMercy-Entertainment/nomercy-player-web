// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { IFetch, IRetryPolicy } from '@nomercy-entertainment/nomercy-player-core';
import type { RecoveryLimits } from './recovery-limit-values';
import { DEFAULT_RECOVERY_LIMITS } from './recovery-limit-values';

export { DEFAULT_RECOVERY_LIMITS };
export type { RecoveryLimits };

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
