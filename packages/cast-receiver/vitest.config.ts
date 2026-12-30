// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { playerVitestConfig } from '../../config/vitest';

const config = playerVitestConfig({
  configUrl: import.meta.url,
  environment: 'happy-dom',
  include: ['src/**/*.test.ts'],
});

export default {
  ...config,
  resolve: {
    ...config.resolve,
    tsconfigPaths: true,
  },
};
