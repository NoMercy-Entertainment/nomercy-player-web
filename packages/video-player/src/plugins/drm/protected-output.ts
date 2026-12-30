// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** With one of these a session still gives a picture, or may do so in a moment. */
const PLAYABLE_STATUSES: ReadonlySet<MediaKeyStatus> = new Set<MediaKeyStatus>([
  'usable',
  'output-downscaled',
  'status-pending',
]);

function statusesOf({ keyStatuses }: MediaKeySession): MediaKeyStatus[] {
  return [...keyStatuses.values()];
}

function hasRestrictedKey(session: MediaKeySession): boolean {
  return statusesOf(session).includes('output-restricted');
}

/** Tells one time per item that the cable or the screen keeps its picture back. */
export class ProtectedOutput {
  private readonly _sessions = new Set<MediaKeySession>();
  private _openRequests = 0;
  private _isTold = false;

  constructor(
    private readonly _onRefused: (session: MediaKeySession) => void,
    private readonly onCloseError: (session: MediaKeySession, error: Error) => void,
  ) {}

  startItem(): void {
    for (const session of this._sessions) {
      void session.close?.().catch((error: Error) => this.onCloseError(session, error));
    }

    this._sessions.clear();
    this._isTold = false;
  }

  open(session: MediaKeySession): void {
    this._sessions.add(session);
  }

  /** Reads the keys of `session` after a change. One of an earlier item says nothing here. */
  read(session: MediaKeySession): void {
    if (!this._sessions.has(session)) return;

    const isPlayable = statusesOf(session).some((status) => PLAYABLE_STATUSES.has(status));

    if (hasRestrictedKey(session) && !isPlayable) {
      this._tell(session);
    }
  }

  /** The picture waits for a key. A license that is on its way may still bring it. */
  waitForKey(): void {
    const refused = [...this._sessions].find(hasRestrictedKey);

    if (refused && this._openRequests === 0) {
      this._tell(refused);
    }
  }

  /** Holds `waitForKey` back while `license` is on its way. */
  async during(license: Promise<void>): Promise<void> {
    this._openRequests += 1;

    try {
      await license;
    } finally {
      this._openRequests -= 1;
    }
  }

  private _tell(session: MediaKeySession): void {
    if (this._isTold) return;

    this._isTold = true;
    this._onRefused(session);
  }
}
