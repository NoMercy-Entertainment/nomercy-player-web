// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Performance metrics tracked automatically by the player. Snapshotted via
 * `player.metrics()`; emitted periodically via the `playback:metrics` event.
 * All timing values are in milliseconds unless noted otherwise.
 *
 * Backend availability matrix:
 *
 * | Counter        | html5VideoBackend        | html5AudioBackend |
 * |----------------|--------------------------|-------------------|
 * | ttfb           | null (not wired)         | null              |
 * | ttff           | number (firstFrame event)| number            |
 * | rebufferRatio  | number (backend:waiting) | number            |
 * | avgBitrate     | null (not wired)         | null              |
 * | presentedFrames | number (getVideoPlaybackQuality) | null     |
 * | droppedFrames  | number (getVideoPlaybackQuality) | null      |
 * | decoderStalls  | waits during playback    | waits during playback |
 * | joinTime       | number (firstFrame event)| number            |
 * | sessionDurationMs | number (timer)        | number            |
 *
 * `null` means the counter is structurally unavailable from the current
 * backend. Consumers must guard: `if (metrics.droppedFrames !== null) { ... }`.
 * The extension slot `[customMetric]` always holds `number` (plugins write real values).
 *
 * The index signature `[customMetric: string]: number | null` lets plugins
 * publish their own numeric counters under a namespaced key.
 */
export interface PlaybackMetrics {
  ttfbMs?: number | null;
  ttffMs?: number;
  joinTimeMs?: number;
  startupSeconds?: number;
  bufferingSeconds?: number;
  bufferingEvents?: number;
  totalFrames?: number | null;
  bitrate?: number | null;
  /**
   * Deprecated. Use ttfbMs for time to first byte.
   * `null` — no backend currently reports this; reserved for a future
   * HLS/DASH segment-timing probe.
   */
  ttfb: number | null;
  /** Deprecated. Use ttffMs for time to first frame. */
  ttff: number;
  /** Ratio of stalled time to total playback time (0–1). */
  rebufferRatio: number;
  /**
   * Average received bitrate over the session (bits per second).
   * `null` — no backend currently reports this; reserved for HLS level-change
   * tracking in a future instrumentation pass.
   */
  avgBitrate: number | null;
  /** Video frames of this item that were shown. `null` where nothing counts frames. */
  presentedFrames: number | null;
  /**
   * Video frames of this item that were dropped, zero again for a new item. `null` on
   * audio-only backends and in a browser without `getVideoPlaybackQuality()`.
   */
  droppedFrames: number | null;
  /**
   * Number of times the decoder stalled waiting for data.
   * `null` until the first wait outside startup and seeking.
   */
  decoderStalls: number | null;
  /** Deprecated. Use joinTimeMs for setup to first frame. */
  joinTime: number;
  /** Total active playback time in this session (ms). */
  sessionDurationMs: number;
  /** Extension slot — plugins add namespaced numeric counters here. */
  [customMetric: string]: number | null;
}

/** Keep the flat numeric counters accessible to existing consumers. */
export type PlaybackSnapshot = PlaybackMetrics & {
  readonly custom?: Readonly<Record<string, number>>;
};
