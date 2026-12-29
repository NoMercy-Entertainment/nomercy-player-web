// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SourceChosen } from '../adapters/quality/source-events';
import type { Verdict } from '../adapters/quality/verdicts';
import type { Internals } from './state';
import { unexplainedVerdict } from '../adapters/quality/source-events';

/** Tells the app which source of an offer plays, and why it is not the one before. */
export class PlayingSource {
  private _id: string | undefined;
  private _because: Verdict | undefined;

  constructor(private readonly _player: Internals) {}

  /** `id` cannot go on. The first verdict since a source played is the reason of the switch. */
  failed(id: string, verdict: Verdict | undefined): void {
    // The viewer may have picked another version after the last source was told.
    if (this._id !== undefined && !this._because) {
      this._id = id;
    }

    this._because ??= verdict;
  }

  /** `source` is open now. */
  tell(source: SourceChosen): void {
    const from = this._id;
    const known = this._because;
    const { id, fileId, atSeconds } = source;

    this._id = id;
    this._because = undefined;

    if (from === undefined || from === id) {
      this._player.emit('source:chosen', source);

      return;
    }

    const because = known ?? unexplainedVerdict(atSeconds, {
      from,
      to: id,
    });

    this._player.emit('source:switched', {
      from,
      to: id,
      ...(fileId === undefined
        ? {}
        : { fileId }),
      because,
      atSeconds,
      verdicts: source.verdicts,
    });
  }
}
