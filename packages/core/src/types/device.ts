// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Device capability snapshot. Returned by `player.device()`. Aggregates
 * environment detection (`isTv`, `isMobile`, `isDesktop`) with capability
 * probes (`pipSupported`, `autoplayAllowed`, etc.) so plugins and consumers
 * can make a single call to branch on the runtime environment.
 */
export interface DeviceCapabilities {
  formFactor?: 'tv' | 'phone' | 'tablet' | 'desktop';
  hasPointer?: boolean;
  hasTouch?: boolean;
  hasHdrDisplay?: boolean;
  prefersFocusNavigation?: boolean;
  /** `true` when the browser is running on an Android TV / smart TV user-agent. */
  isTv: boolean;
  /** `true` when the browser is running on a phone or tablet. */
  isMobile: boolean;
  /** `true` when neither `isTv` nor `isMobile` is true. */
  isDesktop: boolean;
  /** `true` when the Picture-in-Picture API is available in this browser. */
  pipSupported: boolean;
  /** `true` when the Fullscreen API is available in this browser. */
  fullscreenSupported: boolean;
  /** `true` when the Web Locks API is available (used by the wake-lock polyfill). */
  webLocksSupported: boolean;
  /**
   * Result of the autoplay probe. `true` = silent autoplay permitted;
   * `false` = blocked; `'unknown'` = probe not yet run or inconclusive.
   */
  autoplayAllowed: boolean | 'unknown';
  /**
   * Recommended decode preference for this device. `'smooth'` for
   * capable machines; `'powerEfficient'` for battery-constrained devices.
   * Derived from the `MediaCapabilities` API.
   */
  preferred: 'smooth' | 'powerEfficient';
  /**
   * `true` when this screen can actually render HDR — see `detectDisplayHdr`.
   * Defaults to `false` when it cannot be asked, deliberately: an SDR
   * decision on an HDR panel is a correct picture one rung lower, while an
   * HDR decision on an SDR panel is the washed-out one a viewer reports.
   */
  hdrDisplay: boolean;
}
