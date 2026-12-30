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
  private readonly _sessions = new Map<string, MediaKeySession>();
  private readonly expired = new Set<MediaKeySession>();
  private _openRequests = 0;
  private _isTold = false;

  constructor(
    private readonly _onRefused: (session: MediaKeySession) => void,
    private readonly onError: (session: MediaKeySession, error: Error) => void,
  ) {}

  startItem(): void {
    for (const id of this._sessions.keys()) {
      this.close(id);
    }

    this._openRequests = 0;
    this._isTold = false;
  }

  open(keys: MediaKeys, id: string): MediaKeySession | undefined {
    if (this._sessions.has(id)) return;

    const session = keys.createSession();

    this._sessions.set(id, session);

    return session;
  }

  close(id: string): void {
    const session = this._sessions.get(id);

    if (!session) return;

    this._sessions.delete(id);
    this.expired.delete(session);
    void session.close?.().catch((error: Error) => this.onError(session, error));
  }

  owns(id: string, session: MediaKeySession): boolean {
    return this._sessions.get(id) === session;
  }

  read(id: string, session: MediaKeySession): void {
    if (!this.owns(id, session)) return;

    const statuses = statusesOf(session);

    if (statuses.some((status) => PLAYABLE_STATUSES.has(status))) {
      this.expired.delete(session);

      return;
    }

    if (statuses.includes('output-restricted')) {
      this._tell(session);
    } else if (statuses.includes('expired') && !this.expired.has(session)) {
      this.expired.add(session);
      this.onError(session, new Error('The playback license expired.'));
    }
  }

  /** The picture waits for a key. A license that is on its way may still bring it. */
  waitForKey(): void {
    const refused = [...this._sessions.values()].find(hasRestrictedKey);

    if (refused && this._openRequests === 0) {
      this._tell(refused);
    }
  }

  /** Holds `waitForKey` back while `license` is on its way. */
  async during(license: Promise<void>, signal: AbortSignal): Promise<void> {
    this._openRequests += 1;

    try {
      await license;
    } finally {
      if (!signal.aborted) {
        this._openRequests -= 1;
      }
    }
  }

  private _tell(session: MediaKeySession): void {
    if (this._isTold) return;

    this._isTold = true;
    this._onRefused(session);
  }
}
