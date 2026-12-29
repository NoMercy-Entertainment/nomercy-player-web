// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * hls.js stub for tests that build a player without exercising HLS itself.
 * `playerVitestConfig({ hlsMock: true })` aliases every `hls.js` import to it.
 * A test that needs HLS internals uses an inline `vi.mock('hls.js', ...)`.
 */

type HlsListener = (event: string, data: unknown) => void;

class FakeHls {
  levels: unknown[] = [];
  audioTracks: unknown[] = [];
  subtitleTracks: unknown[] = [];
  audioTrack = 0;
  subtitleTrack = -1;
  currentLevel = -1;
  loadLevel = -1;
  nextLevel = -1;
  autoLevelCapping = -1;
  bandwidthEstimate = 0;

  private _listeners = new Map<string, HlsListener[]>();

  static isSupported = (): boolean => true;

  static Events: Record<string, string> = {
    MANIFEST_PARSED: 'hlsManifestParsed',
    ERROR: 'hlsError',
    FRAG_LOADED: 'hlsFragLoaded',
    LEVEL_SWITCHING: 'hlsLevelSwitching',
    LEVEL_SWITCHED: 'hlsLevelSwitched',
    FRAG_CHANGED: 'hlsFragChanged',
  };

  static ErrorTypes: Record<string, string> = {
    NETWORK_ERROR: 'networkError',
    MEDIA_ERROR: 'mediaError',
  };

  on(event: string, fn: HlsListener): void {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, []);
    }

    this._listeners.get(event)!.push(fn);
  }

  /** Set by the scenarios' fake engine; the other tests leave it out. */
  static onLoadSource: ((hls: FakeHls, url: string) => void) | undefined;

  media: HTMLVideoElement | undefined;

  fire(event: string | undefined, data: unknown = {}): void {
    for (const listener of this._listeners.get(String(event)) ?? []) {
      listener(String(event), data);
    }
  }

  attachMedia(element: HTMLVideoElement): void {
    this.media = element;
  }

  loadSource(url: string): void {
    FakeHls.onLoadSource?.(this, url);
  }

  detachMedia(): void { /* stub */ }
  destroy(): void { /* stub */ }
  startLoad(): void { /* stub */ }
  stopLoad(): void { /* stub */ }
  recoverMediaError(): void { /* stub */ }
}

export default FakeHls;
