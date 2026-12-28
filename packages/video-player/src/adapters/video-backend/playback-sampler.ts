// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { MeasuredResult, PlaybackSample } from '@nomercy-entertainment/nomercy-player-core';
import { PlaybackWatch } from '@nomercy-entertainment/nomercy-player-core';

const SAMPLE_INTERVAL_MS = 1_000;

/** Later than this, the machine slept or the page was held back, and nothing was playing. */
const LONGEST_GAP_MS = 3_000;

/** Above this speed a browser may drop frames on purpose. */
const FASTEST_WATCHED_RATE = 1.05;

/** What the backend knows about the source that plays, and the element does not tell. */
export interface WatchedSource {
  id: string;
  /** The playlist names a picture, so an element without one is a black picture. */
  namesPicture: boolean;
  /** The playlist names sound; without that a silent file is no fault. */
  namesSound: boolean;
}

export interface PlaybackSamplerOptions {
  element: () => HTMLVideoElement;
  /** `undefined` while nothing should be measured, for example during a switch. */
  source: () => WatchedSource | undefined;
  onResult: (result: MeasuredResult) => void;
}

function bufferedAhead({ buffered, currentTime, mediaKeys }: HTMLVideoElement): number {
  // A key that did not come also stops the picture, with data in the buffer.
  if (mediaKeys)
    return 0;

  for (let i = 0; i < buffered.length; i++) {
    if (buffered.start(i) <= currentTime && buffered.end(i) >= currentTime)
      return buffered.end(i) - currentTime;
  }

  return 0;
}

function soundBytesOf(element: HTMLVideoElement): number | undefined {
  if (element.muted || element.volume === 0 || !('webkitAudioDecodedByteCount' in element))
    return undefined;

  return typeof element.webkitAudioDecodedByteCount === 'number'
    ? element.webkitAudioDecodedByteCount
    : undefined;
}

/** Looks at the element one time per second while it plays, and tells each finding once. */
export class PlaybackSampler {
  private readonly _watch = new PlaybackWatch();
  private readonly _told = new Set<string>();
  private _timer: ReturnType<typeof setInterval> | undefined;
  private _sampledAtMs: number | undefined;
  private _hasShownFrame = false;

  constructor(private readonly _options: PlaybackSamplerOptions) {}

  start(): void {
    this._timer ??= setInterval(() => this._sample(), SAMPLE_INTERVAL_MS);
  }

  stop(): void {
    clearInterval(this._timer);
    this._timer = undefined;
    this._sampledAtMs = undefined;
    this._watch.restart();
  }

  /** The element is empty, or goes to another place: what was counted before does not hold. */
  restart(): void {
    const element = this._options.element();

    this._watch.restart();
    this._hasShownFrame = false;

    if (typeof element.requestVideoFrameCallback === 'function') {
      element.requestVideoFrameCallback(() => {
        this._hasShownFrame = true;
      });
    }
  }

  /** Another source may show the same thing, and that is a new finding. */
  forget(): void {
    this._told.clear();
    this.restart();
  }

  private _sample(): void {
    const source = this._options.source();
    const nowMs = performance.now();
    const gapMs = nowMs - (this._sampledAtMs ?? nowMs);

    this._sampledAtMs = nowMs;

    if (!source || gapMs > LONGEST_GAP_MS) {
      this._watch.restart();

      return;
    }

    const result = this._watch.take(this._sampleOf(source, nowMs));
    const finding = result && `${source.id} ${result.reason}`;

    if (!finding || this._told.has(finding)) return;

    this._told.add(finding);
    this._options.onResult(result);
  }

  private _sampleOf(source: WatchedSource, nowMs: number): PlaybackSample {
    const element = this._options.element();
    const frames = this._framesOf(element, source);
    const soundBytes = source.namesSound
      ? soundBytesOf(element)
      : undefined;
    const isRunning = !element.paused && !element.seeking && !element.ended;

    return {
      seconds: element.currentTime,
      nowMs,
      isWatchable: isRunning &&
        document.visibilityState !== 'hidden' &&
        element.playbackRate <= FASTEST_WATCHED_RATE,
      bufferedAheadSeconds: bufferedAhead(element),
      ...(frames
        ? { frames }
        : {}),
      ...(soundBytes === undefined
        ? {}
        : { soundBytes }),
    };
  }

  /** Safari counts zero frames for its own playlists, so zero needs a second witness. */
  private _framesOf(
    element: HTMLVideoElement,
    { namesPicture }: WatchedSource,
  ): PlaybackSample['frames'] {
    const hasPicture = namesPicture || element.videoWidth > 0;

    if (!hasPicture || typeof element.getVideoPlaybackQuality !== 'function')
      return undefined;

    const { totalVideoFrames, droppedVideoFrames } = element.getVideoPlaybackQuality();
    const hasWitness = typeof element.requestVideoFrameCallback === 'function';

    if (totalVideoFrames === 0 && (this._hasShownFrame || !hasWitness))
      return undefined;

    return {
      presented: totalVideoFrames - droppedVideoFrames,
      dropped: droppedVideoFrames,
    };
  }
}
