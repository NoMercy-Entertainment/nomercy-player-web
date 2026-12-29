// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { EventHandler, FirehoseHandler, IPlayerEventBus } from './IEventBus';

/**
 * The bus every player starts with: listeners kept per event name, in
 * registration order. A listener that throws never stops the ones after it.
 */
export class MapEventBus implements IPlayerEventBus {
  private readonly listeners = new Map<string, Set<EventHandler>>();
  /** Called for every emit with `(event, data)`; registered under `all`. */
  private readonly anyListeners = new Set<FirehoseHandler>();

  on(event: 'all', fn: FirehoseHandler): void;
  on(event: string, fn: EventHandler): void;
  on(event: string, fn: any): void {
    if (event === 'all') {
      this.anyListeners.add(fn);

      return;
    }

    const set = this.listeners.get(event) ?? new Set<EventHandler>();

    set.add(fn);
    this.listeners.set(event, set);
  }

  off(event: 'all', fn?: FirehoseHandler): void;
  off(event: string, fn?: EventHandler): void;
  off(event: string, fn?: any): void {
    if (event === 'all') {
      this.offAll(fn);

      return;
    }

    const set = this.listeners.get(event);

    if (!set) return;

    if (fn) {
      set.delete(fn);
    } else {
      set.clear();
    }

    if (set.size === 0) {
      this.listeners.delete(event);
    }
  }

  private offAll(fn: FirehoseHandler | undefined): void {
    if (fn) {
      this.anyListeners.delete(fn);

      return;
    }

    this.listeners.clear();
    this.anyListeners.clear();
  }

  emit(event: string, data?: unknown): void {
    // Snapshots: a listener that calls off() mid-dispatch affects the next emit only.
    for (const fn of this.listenersOf(event)) {
      this.call(() => fn(data), `listener for "${event}" threw:`);
    }

    for (const fn of [...this.anyListeners]) {
      this.call(() => fn(event, data), `'all' listener threw on "${event}":`);
    }
  }

  private call(listener: () => void, failure: string): void {
    try {
      listener();
    } catch (error) {
      if (typeof console !== 'undefined' && console.error) {
        console.error(`[EventEmitter] ${failure}`, error);
      }
    }
  }

  hasListeners(event: string): boolean {
    return this.listeners.has(event);
  }

  listenerCount(): number {
    let total = this.anyListeners.size;

    for (const set of this.listeners.values()) {
      total += set.size;
    }

    return total;
  }

  listenersOf(event: string): ReadonlyArray<EventHandler> {
    return [...this.listeners.get(event) ?? []];
  }

  /** Hands every registration to `target`; this bus is empty afterwards. */
  moveTo(target: IPlayerEventBus): void {
    for (const [event, set] of this.listeners) {
      for (const fn of set) {
        target.on(event, fn);
      }
    }

    for (const fn of this.anyListeners) {
      target.on('all', fn);
    }

    this.offAll(undefined);
  }
}
