// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlaybackCapabilities } from '../../adapters/quality/playback-capabilities';
import type { JudgeContext, SourceJudge } from '../../adapters/quality/source-judge';
import type { RequestableSource, SourceVersion } from '../../adapters/quality/source-offer';
import type { Verdicts } from '../../adapters/quality/verdicts';
import type { CanPlayResult } from '../../types';
import type { Internals } from '../state';

import { browserPlatform } from '../../adapters/platform/browser';
import { HostState } from '../../adapters/quality/host-state';
import { browserOutputNames } from '../../adapters/quality/output-names';
import { playbackCapabilities } from '../../adapters/quality/playback-capabilities';

/**
 * The ABR mixin's slice of player state — composed into `PlayerCoreState`.
 * Declared here, beside the `bandwidthEstimator()` method that writes it.
 */
export interface AbrState {
  /** Override estimator function. When set, ABR queries this instead of stream defaults. */
  _bandwidthEstimator: (() => number) | undefined;
  /** A player with its own way to open HLS replaces it with one that asks its own host. */
  _sourceJudge: SourceJudge;
  _hostState?: HostState;
}

/**
 * Narrow backend interface — local to this mixin. Any backend may
 * optionally expose a live throughput estimate (bits per second); the
 * kit probes it structurally via `_peekBackendTyped` the same way
 * `time.ts` probes `buffered()` / `bufferedRanges()`. There is
 * deliberately no cached `_bandwidthEstimate` field on `Internals` — the
 * two-field split (a cached value nothing wrote, and a consumer-override
 * function nothing read) is exactly what left `bandwidth()` hardcoded at
 * 0 for so long. One override field (`_bandwidthEstimator`), one live
 * backend pass-through — no second name to silently diverge from it.
 */
interface _BackendWithBandwidthEstimate {
  bandwidthEstimate?: () => number;
  /** Bits per second; `undefined` while the estimate is only a default that nobody measured. */
  measuredBandwidth?: () => number | undefined;
}

// ──────────────────────────────────────────────────────────────────────────
// Mixin: ABR — `bandwidth`, `bandwidthEstimator`, `canPlay`.
// ──────────────────────────────────────────────────────────────────────────

export const abrMethods = {
  /**
   * Last-known throughput estimate in bits per second. A consumer-set
   * `bandwidthEstimator(fn)` always wins. Otherwise queries the active
   * backend's own live estimate (e.g. hls.js's EWMA `bandwidthEstimate`)
   * when the backend exposes one. Returns 0 when neither is available —
   * never `NaN`, never a stale cache.
   */
  bandwidth(this: Internals): number {
    if (this._bandwidthEstimator)
      return this._bandwidthEstimator();

    const backend = this._peekBackendTyped<_BackendWithBandwidthEstimate>();

    return backend?.bandwidthEstimate?.() ?? 0;
  },
  /**
   * Read or override the bandwidth estimator. Reading returns the current
   * estimator function (or undefined). Writing replaces it; the new
   * function is queried by the active stream source on every level decision.
   */
  bandwidthEstimator(this: Internals, fn?: () => number): (() => number) | void {
    if (fn === undefined)
      return this._bandwidthEstimator;

    this._bandwidthEstimator = fn;
  },
  /**
   * Probe whether a media profile can be decoded smoothly. Delegates to the
   * platform's `capabilities.canDecode` bridge. Returns the standard
   * `MediaCapabilitiesDecodingInfo` shape.
   */
  async canPlay(this: Internals, profile: {
    contentType: string;
    width?: number;
    height?: number;
    bitrate?: number;
    framerate?: number;
  }): Promise<CanPlayResult> {
    const platform = this._platform ?? browserPlatform;
    const result = await platform.capabilities.canDecode(profile);

    return {
      supported: result.supported,
      smooth: result.smooth,
      powerEfficient: result.powerEfficient,
    };
  },
  /** What this device plays: a verdict with its reason per container, codec, range and output. */
  capabilities(this: Internals): Promise<PlaybackCapabilities> {
    return playbackCapabilities(this._sourceJudge);
  },
  /** One verdict per part of `source`, against the connection as it is measured now. */
  async judge(this: Internals, source: SourceVersion | RequestableSource): Promise<Verdicts> {
    const { verdicts } = await this._sourceJudge.judge(source, this._judgeContext());

    return verdicts;
  },
  /** @internal */
  _judgeContext(this: Internals): JudgeContext {
    const backend = this._peekBackendTyped<_BackendWithBandwidthEstimate>();
    const bandwidth = this._bandwidthEstimator?.() ?? backend?.measuredBandwidth?.();

    return bandwidth === undefined
      ? {}
      : { bandwidth };
  },
  /** @internal */
  _playerHost(this: Internals): HostState {
    this._hostState ??= new HostState({
      outputs: () => browserOutputNames(this._audioContext),
      ...(this.options?.storage
        ? { storage: this.options.storage }
        : {}),
    });

    return this._hostState;
  },
} as const;
