// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** A decode error this close to where playback started again is the same picture. */
const SAME_PLACE_SECONDS = 1;

/** What a MediaSource that was reset after a decode error has to give back. */
export interface Restart {
  seconds: number;
  /** Set when the picture at `seconds` is left out. */
  skipTo: number | undefined;
  isPlayWanted: boolean;
}

/** The browser pauses on a decode error, so what the viewer wanted is kept here. */
export class DecodeRestart {
  private _isPlayWanted = false;
  private _playedSeconds = 0;
  private _restartedAt: number | undefined;
  private _due: Omit<Restart, 'isPlayWanted'> | undefined;

  get isPlayWanted(): boolean {
    return this._isPlayWanted;
  }

  wantPlay(isPlayWanted: boolean): void {
    this._isPlayWanted = isPlayWanted;
  }

  played(seconds: number): void {
    if (seconds > 0) {
      this._playedSeconds = seconds;
    }
  }

  /** A reset element reads zero, so the last place that played stands in. */
  placeOf(elementSeconds: number): number {
    return elementSeconds || this._playedSeconds;
  }

  isSamePlace(seconds: number): boolean {
    return this._restartedAt !== undefined &&
      Math.abs(seconds - this._restartedAt) <= SAME_PLACE_SECONDS;
  }

  expect(seconds: number): void {
    this._due ??= {
      seconds,
      skipTo: undefined,
    };
  }

  expectPast(seconds: number, skipTo: number): void {
    this._due = {
      seconds,
      skipTo,
    };
  }

  take(): Restart | undefined {
    const due = this._due;

    if (!due)
      return undefined;

    this._due = undefined;
    this._restartedAt = due.skipTo ?? due.seconds;

    return {
      ...due,
      isPlayWanted: this._isPlayWanted,
    };
  }

  /** Another hls.js instance opens the source, and starts it by itself. */
  drop(): void {
    this._due = undefined;
  }

  forget(): void {
    this.drop();
    this._isPlayWanted = false;
    this._playedSeconds = 0;
    this._restartedAt = undefined;
  }
}
