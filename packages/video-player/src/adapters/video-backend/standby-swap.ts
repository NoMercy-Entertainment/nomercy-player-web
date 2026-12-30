// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { AuthHeaderProvider, IStreamSource } from '@nomercy-entertainment/nomercy-player-core';
import type { HlsConstructor, HlsInstance } from './hls-instance';
import { createAuthorizationXhrSetup } from '@nomercy-entertainment/nomercy-player-core';
import { StandbyDecoder } from './standby-decoder';

/** How far ahead the standby decoder buffers: enough for the first frame and a little play. */
const STANDBY_BUFFER_SECONDS = 12;

export interface StandbySwapOptions {
  element: () => HTMLVideoElement;
  currentUrl: () => string | undefined;
  hls: () => HlsInstance | undefined;
  hlsCtor: () => HlsConstructor | undefined;
  ownsElement: () => boolean;
  live: () => boolean;
  customSource: () => IStreamSource | undefined;
  soundNode: () => MediaElementAudioSourceNode | undefined;
  currentLevel: () => number;
  authHeader: () => AuthHeaderProvider | undefined;
  hlsControllers: (Hls: HlsConstructor) => Record<string, unknown>;
  route: (element: HTMLVideoElement) => Promise<void>;
}

/** A second element, decoded ahead of a seek, that the backend can swap in. */
export class StandbySwap {
  private _standbyEnabled = false;
  private _standby: StandbyDecoder<HlsInstance> | undefined;

  constructor(private readonly _options: StandbySwapOptions) {}

  setStandbyDecoder(enabled: boolean): void {
    this._standbyEnabled = enabled;

    if (!enabled) {
      this._standby?.dispose();
      this._standby = undefined;
    }
  }

  // Held bytes still decode from the segment keyframe before the first frame shows,
  // so only a decoded standby frame counts (KMP prerollAt).
  isPrerolled(seconds: number): boolean {
    return this._standby?.isReady(this._options.currentUrl(), seconds) ?? false;
  }

  standbyElement(): HTMLVideoElement | undefined {
    return this._standby?.element;
  }

  take() {
    return this._standby?.take();
  }

  dispose(): void {
    this._standby?.dispose();
  }

  /** Whether a swap can carry this playback over: a plain hls.js VOD on an element the backend created. */
  private _canStandby(): boolean {
    return this._standbyEnabled &&
      this._options.ownsElement() &&
      this._options.hls() !== undefined &&
      this._options.hlsCtor() !== undefined &&
      !this._options.live() &&
      !this._options.customSource() &&
      this._options.soundNode() === undefined &&
      !this._options.element().mediaKeys;
  }

  async prerollAt(seconds: number): Promise<void> {
    const url = this._options.currentUrl();
    const Hls = this._options.hlsCtor();

    if (!url || !Hls || !this._canStandby()) return;

    this._standby ??= new StandbyDecoder<HlsInstance>({
      errorEvent: Hls.Events.ERROR,
      createElement: () => this._createStandbyElement(),
      route: (element) => this._options.route(element),
      createHls: (startPosition) => this._createStandbyHls(Hls, startPosition),
    });

    await this._standby.prepare(url, seconds);
  }

  private _createStandbyElement(): HTMLVideoElement {
    const element = this._options.element();
    const standby = element.ownerDocument.createElement('video');

    standby.playsInline = element.playsInline;

    standby.muted = true;
    standby.preload = 'auto';
    standby.preservesPitch = true;
    standby.style.display = 'none';
    element.after(standby);

    return standby;
  }

  private _createStandbyHls(Hls: HlsConstructor, startPosition: number): HlsInstance {
    const playingLevel = this._options.currentLevel();

    return new Hls({
      ...this._options.hlsControllers(Hls),
      ...(playingLevel >= 0
        ? { startLevel: playingLevel }
        : {}),
      autoStartLoad: true,
      enableWorker: true,
      maxBufferLength: STANDBY_BUFFER_SECONDS,
      startPosition,
      xhrSetup: createAuthorizationXhrSetup(this._options.authHeader()),
    });
  }
}
