// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { AnsweredVariant, MeasuredResult, SourceFailure } from '@nomercy-entertainment/nomercy-player-core';
import type { BackendParts } from './backend-parts';
import type { WatchedSource } from './playback-sampler';
import { MediaFormatError } from '@nomercy-entertainment/nomercy-player-core';
import { unansweredVariant } from './hls-variants';
import { PlaybackSampler } from './playback-sampler';

export type PlaybackMeasureParts = Pick<
  BackendParts,
  'host' | 'session' | 'outage' | 'report' | 'variants' | 'levelLimits' | 'source'
>;

/** Watches how the source plays, and acts on what it finds. */
export class PlaybackMeasure {
  readonly sampler = new PlaybackSampler({
    element: () => this._parts.host.element(),
    source: () => this._watchedSource(),
    onResult: (result) => this._onMeasured(result),
  });

  constructor(private readonly _parts: PlaybackMeasureParts) {}

  /** The level that plays. A plain file, or Safari's own player, is a playlist of one. */
  playingVariant(): AnsweredVariant {
    const { host, report } = this._parts;
    const level = report.judgedLevels()[host.backend.currentLevel()];
    const { videoWidth: width, videoHeight: height } = host.element();

    return level ?? unansweredVariant({
      width,
      height,
    });
  }

  private _watchedSource(): WatchedSource | undefined {
    const { host, session, outage } = this._parts;

    if (!session.isOpen || session.isStopped || session.switching || outage.isRecovering)
      return undefined;

    const { index, videoCodec, soundCodecs } = this.playingVariant();
    const version = this._parts.report.versionAt(host.backend.currentLevel());

    return {
      id: String(index),
      namesPicture: videoCodec !== undefined || version?.video !== undefined,
      namesSound: soundCodecs.length > 0 || Boolean(version?.sound.length),
    };
  }

  private _onMeasured(result: MeasuredResult): void {
    const { report } = this._parts;

    switch (result.reason) {
      case 'measured_smooth':
        if (!report.tellMeasured(result)) {
          this._parts.variants.remember(this.playingVariant(), result);
        }

        return;
      case 'measured_dropped_frames':
        report.tellMeasured(result);
        this._playLighter(result);

        return;
      case 'measured_no_sound':
        // A silent picture is better than an error, so nothing stops here.
        if (!report.tellMeasured(result)) {
          this._parts.source.fail(result);
        }

        return;
      default:
        this._onFailedSource(result);
    }
  }

  private _onFailedSource(failure: SourceFailure): void {
    const reason = this._parts.source.fail(failure);

    if (!reason) return;

    this._parts.source.stop(new MediaFormatError({
      code: 'core:media/decode-fatal-all',
      scope: {
        kind: 'backend',
        id: 'html5',
      },
      message: 'No version of this source plays here.',
      reason,
    }), failure.isFromStart === undefined
      ? {}
      : { isFromStart: failure.isFromStart });
  }

  /** Lets automatic quality choose again. A level the viewer picked stays. */
  private _playLighter(result: MeasuredResult): void {
    const hls = this._parts.host.hls();

    if (!hls || hls.autoLevelEnabled === false) return;

    this._parts.variants.remember(this.playingVariant(), result);
    void this._parts.levelLimits.prepare(hls);
  }
}
