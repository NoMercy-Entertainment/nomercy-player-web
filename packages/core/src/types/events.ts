// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Cancellable, mutable, async-aware event payload for every `before*` event.
 *
 *  - `data` is mutable. Listeners modify it; the player reads back the mutated
 *    value when running the default action and when emitting the post-action
 *    event (`play`, `seek`, etc.).
 *  - `preventDefault()` skips the default action AND its post-event chain.
 *    Consumers see a `<action>Prevented` event instead.
 *  - `stopImmediatePropagation()` skips remaining listeners on this event.
 *    Does NOT prevent default — combine with `preventDefault()` if needed.
 *  - `delay(promise)` blocks the player on the given promise. Multiple delays
 *    compose via `Promise.all`. One rejection = `preventDefault`. Bounded by
 *    `setup({ beforeEventTimeoutMs })` (default 10000 ms).
 */
export interface BeforeEvent<TData> {
  data: TData;
  preventDefault(): void;
  isDefaultPrevented(): boolean;
  stopImmediatePropagation(): void;
  isPropagationStopped(): boolean;
  delay(promise: Promise<unknown>): void;
  isDelayed(): boolean;
}

/**
 * The complete event map that every player built on the kit emits, generated from the
 * player contract.
 */
export type { BaseEventMap } from './event-map';

declare module './event-map' {
  interface BaseEventMap {
    seekStep: { seconds: number };
  }
}
