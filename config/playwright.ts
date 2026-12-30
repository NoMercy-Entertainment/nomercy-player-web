// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { globSync } from 'node:fs';
import { delimiter } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';

// A test that calls `ffmpeg` gets the encoder of the fixture script, also on a machine without one.
const encoders = globSync(fileURLToPath(new URL('../.cache/ffmpeg/*', import.meta.url)));

process.env.PATH = [...encoders, process.env.PATH].join(delimiter);

export interface PlayerPlaywrightOptions {
  /** Dev server port. Each package has its own so both suites can run at once. */
  port: number;
  workers?: number;
  retries?: number;
}

export function playerPlaywrightConfig(options: PlayerPlaywrightOptions) {
  // Two worktrees on one machine each set their own `E2E_PORT`, or one tests the other's code.
  const port = Number(process.env.E2E_PORT ?? options.port);

  return defineConfig({
    testDir: 'e2e',
    timeout: 30_000,
    workers: options.workers ?? (process.env.CI
      ? 2
      : undefined),
    retries: options.retries ?? (process.env.CI
      ? 1
      : 0),
    // The report never opens a server: one that waits for Ctrl+C holds the build queue.
    reporter: [['html', {
      outputFolder: 'reports/playwright',
      open: 'never',
    }]],
    use: {
      baseURL: `http://localhost:${port}`,
      headless: true,
    },
    webServer: {
      command: `yarn run -T vite --port ${port} --force`,
      port,
      reuseExistingServer: !process.env.CI,
    },
  });
}
