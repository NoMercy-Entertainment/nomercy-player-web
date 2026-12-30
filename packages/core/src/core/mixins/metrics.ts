// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { AriaLiveLevel, PlaybackMetrics } from '../../types';

import type { Internals } from '../state';
import { elementsFor } from '../../adapters/element-factory/dom';

/**
 * The metrics mixin's slice of player state — composed into `PlayerCoreState`.
 * `recordMetric()` mutates the live `_metrics` map; the surrounding timing
 * fields (`_metricsStartedAt`, `_metricsTimer`, `_lastProgressEmit`) are
 * written by the setup orchestrator in `lifecycle.ts` and stay central.
 */
export interface MetricsState {
  /** Live mutable metrics map. Snapshotted via `metrics()`, written via `recordMetric()`. */
  _metrics: PlaybackMetrics;
  _announcement?: HTMLElement;
}

// ──────────────────────────────────────────────────────────────────────────
// Mixin: metrics / clock / accessibility — grouped because they share the
// same "instrumentation surface" semantics across both libraries.
// ──────────────────────────────────────────────────────────────────────────

export function elapsedMs(start: number): number {
  return Math.max(0, Date.now() - start);
}

export const metricsMethods = {
  /**
   * Snapshot of current playback metrics. Spreads the running counters tracked
   * by the backend (`ttfb`, `avgBitrate`, `droppedFrames`, ...) and appends a
   * live `sessionDurationMs` derived from when the current item started. The
   * same shape is emitted periodically as `playback:metrics`.
   */
  metrics(this: Internals): PlaybackMetrics {
    return {
      ...this._metrics,
      sessionDurationMs: this._metricsStartedAt
        ? elapsedMs(this._metricsStartedAt)
        : 0,
    };
  },
  /** Write a single named counter into the live metrics store. Backends call this to update their instrumented values; consumers may also use it for custom counters. */
  recordMetric(this: Internals, name: string, value: number): void {
    this._metrics[name] = value;
  },
  /**
   * Distributed-clock timestamp source. Returns `options.clockSource()` if
   * configured, else `Date.now()`. Used by the kit's auth / event timestamps
   * + plugins coordinating across machines.
   */
  now(this: Internals): number {
    const cs = this.options?.clockSource;

    return typeof cs === 'function'
      ? cs()
      : Date.now();
  },
  announce(this: Internals, text: string, level?: AriaLiveLevel): void {
    if (typeof document === 'undefined' || !this.container) return;

    const priority = level === 'assertive'
      ? 'assertive'
      : 'polite';
    const previous = this._announcement;

    if (previous?.textContent === text && previous.getAttribute('aria-live') === priority) return;

    const node = elementsFor(this.options).create('div');

    node.setAttribute('role', 'status');
    node.setAttribute('aria-live', priority);

    node.style.position = 'absolute';
    node.style.left = '-9999px';
    node.style.width = '1px';
    node.style.height = '1px';
    node.style.overflow = 'hidden';
    node.textContent = text;
    this._announcement = node;
    this.container.appendChild(node);

    const clear = (): void => {
      clearTimeout(timer);
      this.off('item', clear);
      node.remove();

      if (this._announcement === node) {
        delete this._announcement;
      }
    };

    const timer = setTimeout(clear, 1500);

    this.on('item', clear);
  },
} as const;
