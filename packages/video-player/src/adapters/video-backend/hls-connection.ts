// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { BackendParts } from './backend-parts';
import type { HlsInstance } from './hls-instance';
import { measuredBandwidth } from './hls-variants';

export type HlsConnectionParts = Pick<BackendParts, 'host'>;

/** The line this device is on: what was measured on it, and when it became another line. */
export class HlsConnection {
  /** Bits per second the last hls.js instance measured; a new one starts without. */
  private _lastBandwidth: number | undefined;
  private _disconnectNetwork: (() => void) | undefined;

  constructor(private readonly _parts: HlsConnectionParts) {}

  watch(stream: HlsInstance): void {
    const connection = Reflect.get(navigator, 'connection');

    if (!(connection instanceof EventTarget)) return;

    let route = Reflect.get(connection, 'type');

    const changed = (): void => {
      const current = Reflect.get(connection, 'type');

      if (current === route || this._parts.host.hls() !== stream) return;

      route = current;
      this._lastBandwidth = undefined;

      const downlink = Reflect.get(connection, 'downlink');
      const bitsPerMegabit = 1_000_000;

      if (typeof downlink === 'number' && downlink > 0) {
        stream.bandwidthEstimate = downlink * bitsPerMegabit;
      } else if (stream.abrEwmaDefaultEstimate) {
        stream.bandwidthEstimate = stream.abrEwmaDefaultEstimate;
      }
    };

    connection.addEventListener('change', changed);
    this._disconnectNetwork = () => connection.removeEventListener('change', changed);
  }

  disconnect(): void {
    this._disconnectNetwork?.();
    this._disconnectNetwork = undefined;
  }

  /** Measured on this connection, by this hls.js instance or the one before it. */
  bandwidth(): number | undefined {
    const hls = this._parts.host.hls();

    return (hls && measuredBandwidth(hls)) ?? this._lastBandwidth;
  }

  /** Call it before the hls.js instance goes: the next one starts with what this one measured. */
  rememberBandwidth(): void {
    this._lastBandwidth = this.bandwidth();
  }
}
