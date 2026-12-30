// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import {
  DecodeRestart,
  DEFAULT_RECOVERY_LIMITS,
  DrmPlugin,
  HlsFaultRecovery,
  parseSpriteVtt,
  StallWatch,
} from '@nomercy-entertainment/nomercy-player-core';
import { expect, it } from 'vitest';
import { DecodeRestart as LegacyRestart } from '../adapters/video-backend/decode-restart';
import { HlsFaultRecovery as LegacyRecovery } from '../adapters/video-backend/hls-fault-recovery';
import { StallWatch as LegacyWatch } from '../adapters/video-backend/stall-watch';
import { DEFAULT_RECOVERY_LIMITS as legacyLimits } from '../index';
import { parseSpriteVtt as legacyReader } from '../plugins/desktop-ui/helpers/sprite';
import { drmPlugin, DrmPlugin as LegacyDrm } from '../plugins/drm';

it('keeps a single implementation through legacy imports', () => {
  expect(LegacyRestart).toBe(DecodeRestart);
  expect(LegacyWatch).toBe(StallWatch);
  expect(LegacyRecovery).toBe(HlsFaultRecovery);
  expect(legacyLimits).toBe(DEFAULT_RECOVERY_LIMITS);
  expect(legacyReader).toBe(parseSpriteVtt);
  expect(LegacyDrm).toBe(DrmPlugin);
  expect(drmPlugin).toBe(DrmPlugin);
});
