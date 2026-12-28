// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { Restriction } from './source-judge';

/** How long the processor stays busy before a smaller picture is worth a switch. */
export const BUSY_AFTER_MS = 10_000;

/** Longer than `BUSY_AFTER_MS`: a smaller picture itself makes the processor less busy. */
export const FREE_AFTER_MS = 60_000;

const BUSY = {
  reason: 'device_busy',
  property: 'load',
  source: null,
  device: null,
} as const satisfies Restriction;

/** One change that a `PressureObserver` tells about. */
interface PressureRecord {
  state: 'nominal' | 'fair' | 'serious' | 'critical';
}

interface PressureObserverLike {
  observe: (source: 'cpu') => Promise<void>;
  disconnect: () => void;
}

type PressureObserverConstructor = new (
  callback: (records: ReadonlyArray<PressureRecord>) => void,
) => PressureObserverLike;

/** The DOM types of TypeScript do not have it, and only Chromium does. */
function browserPressureObserver(): PressureObserverConstructor | undefined {
  const host: typeof globalThis & { PressureObserver?: PressureObserverConstructor } = globalThis;

  return host.PressureObserver;
}

/** Tells when other work keeps the processor busy. A browser that cannot tell never does. */
export class ProcessorLoad {
  private _observer: PressureObserverLike | undefined;
  private _isBusy = false;
  private _settling: { isBusy: boolean; timer: ReturnType<typeof setTimeout> } | undefined;

  constructor(private readonly _onChange: () => void) {}

  start(): void {
    const Observer = browserPressureObserver();

    if (this._observer || !Observer) return;

    this._observer = new Observer((records) => {
      const latest = records.at(-1);

      if (latest) {
        this._settle(latest.state === 'serious' || latest.state === 'critical');
      }
    });

    // A page policy may refuse it; then nobody tells and nothing is restricted.
    this._observer.observe('cpu').catch(() => this.stop());
  }

  stop(): void {
    clearTimeout(this._settling?.timer);
    this._observer?.disconnect();
    this._observer = undefined;
    this._settling = undefined;
    this._isBusy = false;
  }

  restrictions(): ReadonlyArray<Restriction> {
    return this._isBusy
      ? [BUSY]
      : [];
  }

  private _settle(isBusy: boolean): void {
    if (isBusy === (this._settling?.isBusy ?? this._isBusy)) return;

    clearTimeout(this._settling?.timer);
    this._settling = undefined;

    if (isBusy === this._isBusy) return;

    this._settling = {
      isBusy,
      timer: setTimeout(() => {
        this._settling = undefined;
        this._isBusy = isBusy;
        this._onChange();
      }, isBusy
        ? BUSY_AFTER_MS
        : FREE_AFTER_MS),
    };
  }
}
