// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlayerError } from '@nomercy-entertainment/nomercy-player-core';
import type { HlsLevel } from './hls-variants';
import type { BackendEventPayload, BackendState } from './IVideoBackend';
import type { OfferedVersions } from './offered-versions';

export interface StoppedPlace {
  atSeconds?: number;
  level?: number;
  wasPlaying?: boolean;
  isFromStart?: boolean;
}

/** What the viewer had when a level stopped; the next one starts with it. */
export interface LevelSwitch {
  seconds: number;
  isPlaying: boolean;
  audioTrack: number;
  /** `null` when the viewer turned them off during the switch, -1 when hls.js shows none. */
  subtitleTrack: number | null;
}

/** The state of the open source. Every part of the backend reads and sets this one object. */
export class SourceSession {
  currentUrl: string | undefined;
  /** The versions of an offer that this url holds; without an offer the levels are the versions. */
  offered: OfferedVersions | undefined;
  state: BackendState = 'idle';
  live = false;
  liveStart = 0;
  readonly openingPieces: BackendEventPayload['stream:fragment-loaded'][] = [];
  timeWhileLoading: Event | undefined;
  hadError = false;
  ended = false;
  /** This source has been on screen, so what fails now was not wrong from its start. */
  hasPlayed = false;

  /** The first load ended, so a failure from here on reaches nobody through `load()`. */
  isOpen = false;
  isStopped = false;
  isEndedByRecovery = false;
  stoppedWhileLoading: PlayerError | undefined;
  isScreenRefused = false;
  /** Where the source was opened again after broken data; the same place twice is the source. */
  reopenedAt: number | undefined;
  parsedLevels: HlsLevel[] = [];

  /**
   * Timestamp (ms) when the first media-error recovery was attempted.
   *  Used to detect a second media error within the 5-second escalation window.
   */
  mediaRecoveryStartMs = 0;
  switching: LevelSwitch | undefined;
  /** Recovery empties the element, so what the viewer had is read before it. */
  beforeRecovery: LevelSwitch | undefined;
  /** The element's error on a plain file, told only once the file is given up. */
  decodeEvent: Event | undefined;

  /** What the source does on `element`. */
  stateOn(element: HTMLVideoElement): BackendState {
    if (this.hadError)
      return 'error';

    if (!this.currentUrl)
      return 'idle';

    if (this.state === 'loading')
      return 'loading';

    if (!element.paused && !element.ended)
      return 'playing';

    if (element.paused && element.readyState >= 2 && !this.ended)
      return 'paused';

    if (element.readyState >= 1)
      return 'ready';

    return this.state;
  }
}
