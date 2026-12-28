// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { RequestedSource, SourceRequest, SourceRequester } from './source-offer';

export const REQUEST_TIMEOUT_MS = 30_000;

/** The contract: after this many refused requests in a row, no target is asked for any more. */
const REFUSALS_IN_A_ROW = 2;

type RequestAnswer = Awaited<ReturnType<SourceRequester>>;

function isReady(answer: RequestAnswer | undefined): answer is RequestedSource {
  return answer !== undefined && !('refused' in answer);
}

/** Settles with `undefined` when `answer` fails or takes too long. */
export async function inTime<Answer>(answer: Promise<Answer>): Promise<Answer | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const limit = new Promise<undefined>((resolve) => {
    timer = setTimeout(resolve, REQUEST_TIMEOUT_MS, undefined);
  });

  try {
    return await Promise.race([answer, limit]);
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

/** Asks the app for targets one at a time, and ends each one that nobody plays any more. */
export class TargetRequests {
  private readonly _leaving = new AbortController();
  private _refusalsInARow = 0;

  constructor(
    private readonly _requester: SourceRequester | undefined,
    private _released: Promise<unknown> = Promise.resolve(),
  ) {}

  /** Settles when the last target that was released is ended. */
  get released(): Promise<unknown> {
    return this._released;
  }

  get isLeft(): boolean {
    return this._leaving.signal.aborted;
  }

  get canAsk(): boolean {
    return this._requester !== undefined && this._refusalsInARow < REFUSALS_IN_A_ROW;
  }

  /** `undefined` when the app failed or took too long: that target cannot be had now. */
  async ask(request: () => SourceRequest): Promise<RequestAnswer | undefined> {
    await this._released;

    if (!this._requester || this.isLeft)
      return undefined;

    const stop = new AbortController();
    const onLeave = (): void => stop.abort();

    this._leaving.signal.addEventListener('abort', onLeave, { once: true });

    const pending = this._requester(request(), stop.signal);
    const answer = await inTime(pending);

    this._leaving.signal.removeEventListener('abort', onLeave);

    if (!answer) {
      stop.abort();
    }

    this._refusalsInARow = isReady(answer)
      ? 0
      : this._refusalsInARow + 1;

    // What the app made too late, or for an item that is over, is ended at once.
    if (!answer || this.isLeft) {
      this._released = pending.then((late) => {
        if (isReady(late)) {
          this.release(late);
        }
      }, () => undefined);

      return undefined;
    }

    return answer;
  }

  /** The next request waits for it. A server also ends what nobody watches, so it may fail. */
  release(requested: RequestedSource): void {
    this._released = inTime(requested.release());
  }

  /** Stops an open request. */
  leave(): void {
    this._leaving.abort();
  }
}
