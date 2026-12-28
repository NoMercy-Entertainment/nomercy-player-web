// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { HostState } from './host-state';
import { PAGE_RANGE_QUERY, VIDEO_RANGE_QUERY } from './display-range';

/** Changes of the device that come together count as one: this long without a new one. */
export const DEVICE_QUIET_MS = 1000;

/** The default of `deviceMoveIntervalMs`. */
export const DEVICE_MOVE_INTERVAL_MS = 30_000;

export interface DeviceMoveCall {
  /** The source that plays may not play on, so the move does not wait. */
  isRefused: boolean;
  follow: () => Promise<void>;
}

export interface DeviceWatchRules {
  /** The move that the answer of the device asks for now. */
  review: () => Promise<DeviceMoveCall | undefined>;
  moveIntervalMs: () => number;
}

/** `screen` is only an event target in browsers that tell about screen changes. */
function isListenable(target: unknown): target is EventTarget {
  return typeof target === 'object' && target !== null && 'addEventListener' in target;
}

/** The screen and the sound output, as far as the browser tells about them. */
function deviceTargets(): EventTarget[] {
  const hasMatchMedia = typeof globalThis.matchMedia === 'function';
  const ranges = hasMatchMedia
    ? [VIDEO_RANGE_QUERY, PAGE_RANGE_QUERY].map((query) => globalThis.matchMedia(query))
    : [];
  const all: ReadonlyArray<unknown> = [
    ...ranges,
    globalThis.screen,
    globalThis.navigator?.mediaDevices,
  ];

  return all.filter(isListenable);
}

/** Calls `listener` when the screen, the sound output or the load changes. Returns the stop. */
function listenToDevice(host: HostState, listener: () => void): () => void {
  const targets = deviceTargets();
  const events = ['change', 'devicechange'] as const satisfies string[];

  targets.forEach((target) =>
    events.forEach((event) => target.addEventListener(event, listener)));

  const stopLoad = host.onChange(listener);

  return () => {
    stopLoad();

    targets.forEach((target) =>
      events.forEach((event) => target.removeEventListener(event, listener)));
  };
}

/** Waits for the device to be quiet, and keeps the time between two moves. */
export class DeviceWatch {
  private _stopListening: (() => void) | undefined;
  private _quiet: ReturnType<typeof setTimeout> | undefined;
  private _rest: ReturnType<typeof setTimeout> | undefined;
  private _isHeldBack = false;
  private _turn = 0;

  constructor(private readonly _rules: DeviceWatchRules) {}

  start(host: HostState): void {
    this.stop();
    this._stopListening = listenToDevice(host, this._onChange);
  }

  stop(): void {
    this._stopListening?.();
    this._stopListening = undefined;
    clearTimeout(this._quiet);
    clearTimeout(this._rest);
    this._rest = undefined;
    this._isHeldBack = false;
    this._turn += 1;
  }

  private readonly _onChange = (): void => {
    this._turn += 1;
    clearTimeout(this._quiet);
    this._quiet = setTimeout(this._answer, DEVICE_QUIET_MS);
  };

  private readonly _onRested = (): void => {
    this._rest = undefined;

    if (this._isHeldBack) {
      this._isHeldBack = false;
      void this._answer();
    }
  };

  private readonly _answer = async (): Promise<void> => {
    const turn = this._turn;
    const move = await this._rules.review();

    // A newer change asks again by itself.
    if (!move || turn !== this._turn) return;

    if (!move.isRefused && this._rest !== undefined) {
      this._isHeldBack = true;

      return;
    }

    clearTimeout(this._rest);
    this._rest = setTimeout(this._onRested, this._rules.moveIntervalMs());
    await move.follow();
  };
}
