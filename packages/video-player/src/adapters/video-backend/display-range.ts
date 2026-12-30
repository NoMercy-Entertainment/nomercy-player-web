// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { DisplayRangeProbe } from '@nomercy-entertainment/nomercy-player-core';
import { detectDisplayHdr } from '@nomercy-entertainment/nomercy-player-core';

export interface DisplayRangeOptions {
  /** Called when the display's HDR capability is read: once per probe, and on each change. */
  onChange: (displayNowHdr: boolean) => void;
}

/** Tracks whether the active display can show HDR, from the probe and a matchMedia listener. */
export class DisplayRange {
  /** Whether the active display reported HDR capability at the last check. */
  private _displayHdr: boolean = false;
  /**
   * matchMedia query for display HDR capability. Tracked so we can remove
   *  the listener on dispose without leaking the closure.
   */
  private _hdrMql: MediaQueryList | undefined;
  /**
   * Bound listener for `_hdrMql` change events. Stored so we can call
   *  `removeEventListener` with the same reference on dispose.
   */
  private _hdrMqlListener: (() => void) | undefined;
  private _displayRangeProbe: DisplayRangeProbe | undefined;

  constructor(private readonly _options: DisplayRangeOptions) {}

  /** Whether the active display reported HDR capability at the last check. */
  get hdr(): boolean {
    return this._displayHdr;
  }

  /** Keeps the value the ABR pass last applied. */
  record(displayHdr: boolean): void {
    this._displayHdr = displayHdr;
  }

  setDisplayRangeProbe(probe: DisplayRangeProbe): void {
    this._displayRangeProbe = probe;
    this._displayHdr = detectDisplayHdr(probe);
    this._options.onChange(this._displayHdr);
  }

  /**
   * Wire a combined-query matchMedia listener once. The comma joins the two
   * queries as an OR at the CSS level, so one listener catches a change in
   * either signal; the boolean answer itself always comes from
   * `detectDisplayHdr`, which asks them in priority order (video plane
   * before page) rather than trusting whichever one the event fired for.
   */
  wire(): void {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const mql = window.matchMedia('(video-dynamic-range: high), (dynamic-range: high)');

    this._displayHdr = detectDisplayHdr(this._displayRangeProbe);
    this._hdrMql = mql;

    const listener = (): void => {
      this._options.onChange(detectDisplayHdr(this._displayRangeProbe));
    };

    this._hdrMqlListener = listener;
    mql.addEventListener('change', listener);
  }

  /** Remove the matchMedia listener. Called from `dispose()`. */
  teardown(): void {
    if (this._hdrMql && this._hdrMqlListener) {
      this._hdrMql.removeEventListener('change', this._hdrMqlListener);
    }

    this._hdrMql = undefined;
    this._hdrMqlListener = undefined;
  }
}
