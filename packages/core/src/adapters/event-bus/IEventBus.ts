// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** A listener of one event: receives the event's data. */
export type EventHandler = (data: any) => void;

/** A listener registered under `all`: receives every event's name and data. */
export type FirehoseHandler = (event: string, data: unknown) => void;

/** The player's event bus. Set `eventBus` to watch, record or forward every event. */
export interface IPlayerEventBus {
  on(event: 'all', fn: FirehoseHandler): void;
  on(event: string, fn: EventHandler): void;
  off(event: 'all', fn?: FirehoseHandler): void;
  off(event: string, fn?: EventHandler): void;
  emit(event: string, data?: unknown): void;
  hasListeners(event: string): boolean;
  listenerCount(): number;
  /** Snapshot in registration order; `before*` events walk it one by one. */
  listenersOf(event: string): ReadonlyArray<EventHandler>;
}

/** The typed `EventEmitter` surface. To replace a player's bus, use `IPlayerEventBus`. */
export interface IEventBus<E extends Record<string, any> = Record<string, any>> {
  on<K extends keyof E>(event: K, fn: (data: E[K]) => void): void;
  on(event: string, fn: (data: unknown) => void): void;

  once<K extends keyof E>(event: K, fn: (data: E[K]) => void): void;
  once(event: string, fn: (data: unknown) => void): void;

  off<K extends keyof E>(event: K, fn?: (data: E[K]) => void): void;
  off(event: 'all'): void;
  off(event: string, fn?: (data: unknown) => void): void;

  emit<K extends keyof E>(event: K, data?: E[K]): void;
  emit(event: string, data?: unknown): void;

  hasListeners<K extends keyof E>(event: K): boolean;
  hasListeners(event: string): boolean;

  listenerCount(): number;
}
