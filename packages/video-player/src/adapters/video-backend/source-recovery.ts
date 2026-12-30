// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlayerError, ReasonCode, SourceFailure } from '@nomercy-entertainment/nomercy-player-core';
import type { BackendParts } from './backend-parts';
import type { LevelSwitch, StoppedPlace } from './source-session';
import { explanationOf } from '@nomercy-entertainment/nomercy-player-core';

/** A second failure within this time, or this near, means that the recovery did not help. */
export const REPEATED_ERROR_MS = 5_000;

export type SourceRecoveryParts = Pick<
  BackendParts,
  'host' |
  'session' |
  'restart' |
  'variants' |
  'quality' |
  'sourceEvents' |
  'recovery' |
  'liveEdge' |
  'report' |
  'measure' |
  'errors' |
  'opening'
>;

/** Goes on after a source failed: in its next version, at the same place again, or not at all. */
export class SourceRecovery {
  constructor(private readonly _parts: SourceRecoveryParts) {}

  viewerState(): LevelSwitch {
    const { host, restart } = this._parts;

    return {
      seconds: host.element().currentTime,
      isPlaying: !host.element().paused || restart.isPlayWanted,
      audioTrack: host.hls()?.audioTrack ?? -1,
      subtitleTrack: host.hls()?.subtitleTrack ?? -1,
    };
  }

  /** Refuses the source that plays and goes on in the next. Gives the reason when it cannot. */
  fail(
    failure: SourceFailure,
    state = this.viewerState(),
  ): ReasonCode | undefined {
    const { host, session } = this._parts;

    // With an offer the player knows the next source, and refuses this one itself.
    if (session.offered)
      return failure.reason;

    const url = session.currentUrl;
    const playing = this._parts.measure.playingVariant();
    const { hasNext, ...refusal } =
      this._parts.variants.fail(playing, host.hls()?.levels ?? [], {
        isFromStart: !session.hasPlayed,
        ...failure,
      });
    const { verdict } = refusal;

    host.backend.emit('source:refused', {
      id: String(playing.index),
      ...refusal,
      atSeconds: failure.atSeconds,
    });

    if (!url || !hasNext)
      return verdict.reason;

    this._parts.quality.forgetPick();
    this._parts.sourceEvents.failed(playing.index, verdict);
    session.mediaRecoveryStartMs = 0;

    this._openAgain(url, {
      ...state,
      seconds: failure.atSeconds,
    }).catch((cause: unknown) => this.stop(cause));

    return undefined;
  }

  stopSource(cause: PlayerError): void {
    const { session } = this._parts;

    if (session.state === 'loading') {
      session.stoppedWhileLoading = cause;
    }

    this.stop(cause);
  }

  /** The source ends here: the player hears it once, whatever fails after it. */
  stop(
    cause: unknown,
    {
      atSeconds = this._parts.host.backend.currentTime(),
      level = this._parts.host.backend.currentLevel(),
      wasPlaying,
      isFromStart = !this._parts.session.hasPlayed,
    }: StoppedPlace = {},
  ): void {
    const { host, session } = this._parts;

    if (!session.isOpen || session.isStopped) return;

    const id = this._parts.report.versionAt(level)?.id;

    session.isStopped = true;
    this._parts.recovery.reset();

    host.backend.emit('source:stopped', {
      cause,
      atSeconds,
      isFromStart,
      ...(id === undefined
        ? {}
        : { id }),
      ...(wasPlaying === undefined
        ? {}
        : { wasPlaying }),
    });
  }

  /** Opens the source again where broken data stopped it, one time per place. */
  reopen(url: string, details: string, usual: ReasonCode): void {
    const { host, session, errors } = this._parts;
    const reason = explanationOf(this._parts.measure.playingVariant().answer.verdicts)?.verdict.reason ?? usual;
    const next = { ...(session.switching ?? this.viewerState()) };
    const isSamePlace = session.reopenedAt !== undefined &&
      Math.abs(next.seconds - session.reopenedAt) < REPEATED_ERROR_MS / 1000;

    if (isSamePlace) {
      errors.escalate(details, `HLS fatal after destroy-reload: ${details}`, { reason });

      return;
    }

    host.backend.emit('stream:recovering', {
      details,
      attempt: 1,
      maxAttempts: 1,
    });

    this._parts.opening.destroyHls();
    session.reopenedAt = next.seconds;

    this._openAgain(url, next).catch(() => {
      errors.escalate(details, `HLS fatal after destroy-reload: ${details}`, { reason });
    });
  }

  /** The viewer moves in a source that was ended: it is watched and can end again. */
  takeUpAgain(): boolean {
    const { host, session } = this._parts;

    if (!session.isEndedByRecovery)
      return false;

    session.isEndedByRecovery = false;
    session.isStopped = false;
    session.hadError = false;
    session.state = 'ready';
    this._parts.recovery.loaded();
    host.hls()?.startLoad();

    return true;
  }

  openAtViewer(): void {
    const { session } = this._parts;
    const url = session.currentUrl;

    if (!url) return;

    const next = { ...(session.switching ?? this.viewerState()) };

    this._parts.opening.destroyHls();

    this._openAgain(url, next).catch(() => {
      this._parts.errors.escalate('fragParsingError', 'The source did not open again.', { reason: 'engine_failed' });
    });
  }

  finishSwitch(next: LevelSwitch): void {
    const { host, session } = this._parts;

    // A newer load or another failed level took over.
    if (session.switching !== next) return;

    session.switching = undefined;

    if (!host.backend.isLive() && host.element().currentTime !== next.seconds) {
      host.element().currentTime = next.seconds;
    }

    if (next.audioTrack >= 0) {
      host.backend.setAudioTrack(next.audioTrack);
    }

    if (next.subtitleTrack === null || next.subtitleTrack >= 0) {
      host.backend.setSubtitleTrack(next.subtitleTrack);
    }

    host.backend.playbackRate(this._parts.liveEdge.viewerRate());

    if (next.isPlaying) {
      void host.backend.play();
    }
  }

  /** Opens the same source at the same second, with the tracks and the play state it had. */
  private async _openAgain(url: string, next: LevelSwitch): Promise<void> {
    this._parts.restart.drop();
    this._parts.session.switching = next;
    await this._parts.opening.open(url, { startTime: next.seconds });
    this.finishSwitch(next);
  }
}
