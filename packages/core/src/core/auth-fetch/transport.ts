// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { BasePlayerConfig } from '../../types';
import type { AuthFetchBase } from './types';

/** The `setup()` fields that every one of the player's requests carries. */
export function transportOptions(config: BasePlayerConfig | undefined, currentBaseUrl?: string): Pick<AuthFetchBase, 'baseUrl' | 'fetch' | 'retryPolicy'> {
  const baseUrl = currentBaseUrl ?? config?.baseUrl;

  return {
    ...(baseUrl === undefined
      ? {}
      : { baseUrl }),
    ...(config?.fetch === undefined
      ? {}
      : { fetch: config.fetch }),
    ...(config?.retryPolicy === undefined
      ? {}
      : { retryPolicy: config.retryPolicy }),
  };
}
