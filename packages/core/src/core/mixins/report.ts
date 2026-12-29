// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlayerReport } from '../playback-report';
import type { Internals } from '../state';

import { playbackCapabilities } from '../../adapters/quality/playback-capabilities';
import { reportText } from '../playback-report';
import { metricsMethods } from './metrics';

export const reportMethods = {
  /** The story of this playback for a bug report, without addresses or secrets. */
  async playbackReport(this: Internals): Promise<PlayerReport> {
    const log = this._reportLog;
    const capabilities = await playbackCapabilities(this._sourceJudge);
    const report = {
      ...(typeof navigator === 'undefined'
        ? {}
        : { device: navigator.userAgent }),
      capabilities,
      offered: this._offered?.verdicts() ?? {},
      ...(log.chosen === undefined
        ? {}
        : { chosen: log.chosen }),
      refused: [...log.refused],
      switched: [...log.switched],
      lies: [...log.lies],
      failed: log.takeFailed(),
      events: [...log.events],
      metrics: metricsMethods.metrics.call(this),
    };

    return {
      ...report,
      asText: () => reportText(report),
    };
  },
} as const;
