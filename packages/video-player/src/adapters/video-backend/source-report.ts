// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { AnsweredVariant, MeasuredResult, SourceVersion } from '@nomercy-entertainment/nomercy-player-core';
import type { HlsSourceEvents, LevelMeasure } from './hls-source-events';
import type { HlsLevelChoice, HlsVariants } from './hls-variants';
import type { BackendEventPayload } from './IVideoBackend';
import type { OfferedVersions } from './offered-versions';
import { panePixels } from '@nomercy-entertainment/nomercy-player-core';

export interface SourceReportOptions {
  element: () => HTMLVideoElement;
  hls: () => HlsLevelChoice | undefined;
  variants: () => HlsVariants;
  hdr: () => boolean;
  bandwidth: () => number | undefined;
  events: () => HlsSourceEvents;
  offered: () => OfferedVersions | undefined;
  playingVersion: () => string | undefined;
  tellChosen: (chosen: BackendEventPayload['source:chosen']) => void;
  tellSwitched: (change: BackendEventPayload['source:switched']) => void;
  tellMeasured: (change: BackendEventPayload['source:measured']) => void;
}

/** Says which source plays, what changed and what was measured, through the backend's events. */
export class SourceReport {
  constructor(private readonly _options: SourceReportOptions) {}

  judgedLevels(): AnsweredVariant[] {
    const hls = this._options.hls();

    return hls
      ? this._options.variants().judged(hls, this._options.hdr(), this._options.bandwidth())
      : [];
  }

  versionAt(level: number): SourceVersion | undefined {
    return this._options.offered()?.versionOf(this._options.hls()?.levels[level]);
  }

  levelMeasure(): LevelMeasure {
    const element = this._options.element();
    const { widthPx, heightPx } = panePixels(element);

    return {
      atSeconds: element.currentTime,
      line: this._options.bandwidth(),
      boxWidth: widthPx,
      boxHeight: heightPx,
    };
  }

  emitPlayingSource(level: number): void {
    const { chosen, switched } = this._options.events().playing(this.judgedLevels(), level, {
      ...this.levelMeasure(),
      isPicked: this._options.hls()?.autoLevelEnabled === false,
    });
    const offered = this._options.offered();

    // The player tells which source of an offer it opened.
    if (chosen && !offered) {
      this._options.tellChosen(chosen);
    }

    const change = switched && offered
      ? offered.withVersionIds(switched, this._options.hls()?.levels ?? [])
      : switched;

    if (change) {
      this._options.tellSwitched(change);
    }
  }

  /** `false` without an offer: then the levels of the playlist are all there is. */
  tellMeasured(result: MeasuredResult): boolean {
    if (!this._options.offered())
      return false;

    const id = this._options.playingVersion();

    this._options.tellMeasured({
      result,
      ...(id === undefined
        ? {}
        : { id }),
    });

    return true;
  }
}
