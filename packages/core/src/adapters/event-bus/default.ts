// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { AnyPluginCtor, PluginEventMap } from '../../core/plugin';
import type { IPlayerEventBus } from './IEventBus';
import { MapEventBus } from './map';

/**
 * Handler type for string-keyed (untyped) events. Consumers that subscribe to
 * plugin-namespaced events (`plugin:<id>:<event>`) or other dynamic event names
 * via the string fallback overload may annotate the callback parameter with the
 * concrete plugin-event type — TypeScript permits this because `any` is bivariant
 * at function parameters. Typed-event consumers should use the `K extends keyof E`
 * overload; this type is the escape hatch, not the default path.
 */
type AnyHandler = (data: any) => void;
/** Internal impl-signature handler: accepts any so overload implementations compile. */
type ImplHandler = (data: any) => void;

/**
 * Event names removed or renamed in a past release. `on()` warns instead of
 * silently registering a listener that will never fire.
 *
 * This is a runtime backstop, not a type fix: `on()`'s bare-`string` escape
 * hatch (needed for `plugin:<id>:<event>` namespaced events) can't be
 * narrowed to exclude only-known-stale names without breaking
 * `Plugin.on()`'s internal implementation, which routes BOTH bare core
 * event names and namespaced plugin ones through this same string-typed
 * call — narrowing the type here would make that call site un-typeable
 * without its own cast. See `IPlayer.on()`'s escape-hatch overload docs.
 *
 * Append an entry whenever a documented event is renamed; never remove one
 * once added — a consumer pinned to an older package version can still hit
 * this warning for years after the rename ships.
 */
const RENAMED_EVENTS: Readonly<Record<string, string>> = {
  current: 'item',
};

/**
 * Typed event emitter. Both player classes extend this; plugins consume it
 * via `this.on` / `this.once` / `this.off` / `this.emit`, which delegate to
 * a player-scoped instance.
 *
 * Design choices:
 * - Plain `Map<event, Set<handler>>` over `EventTarget` for reliable removal:
 *   `Set.delete(fn)` works without matching options; `EventTarget.removeEventListener`
 *   needs the exact same function reference and doesn't compose with `once`.
 * - `once()` wraps the caller's handler so it self-removes after the first
 *   call. Wrappers are stored per handler and event so
 *   `off(event, userHandler)` can locate and remove the wrapper even though the
 *   caller passes their original function reference.
 * - `emit()` snapshots the listener set before iterating, so a listener that
 *   calls `off()` mid-dispatch doesn't mutate the live iteration.
 * - `emit()` catches handler exceptions rather than letting one bad listener
 *   abort the dispatch chain. The `Plugin` base routes plugin-handler throws
 *   through the `plugin:handler-threw` error path; for raw consumer listeners
 *   the error surfaces to `console.error` so developers see it in dev tools.
 */
export class EventEmitter<E extends Record<string, any> = Record<string, any>> {
  /**
   * Phantom type brand — never assigned at runtime. Exists solely so
   * `PlayerEventMap<P>` can infer `E` from a plain `P extends EventEmitter<infer E>`
   * check without being confused by the overloaded `on()` signatures.
   */
  declare readonly __eventMap__: E;

  private bus: IPlayerEventBus = new MapEventBus();
  private readonly onceWrappers = new WeakMap<AnyHandler, Map<string, AnyHandler>>();
  private readonly _lcPending = new Set<string>();
  private readonly pendingEvents: Array<() => void> = [];

  private get closing(): boolean {
    return '_disposeAsked' in this && this._disposeAsked === true;
  }

  private _tap: ((event: string, data: unknown) => void) | undefined;

  /** Sees every emit, also one nobody listens to; `off('all')` leaves it. */
  _useTap(tap: (event: string, data: unknown) => void): void {
    this._tap = tap;
  }

  private _scheduleListenersChanged(name: string): void {
    if (this._lcPending.has(name)) return;

    this._lcPending.add(name);

    queueMicrotask(() => {
      this._lcPending.delete(name);

      this.emit('listeners-changed', {
        name,
        count: this.bus.listenersOf(name).length,
      });
    });
  }

  /** @internal */
  _useEventBus(bus: IPlayerEventBus): void {
    if (bus === this.bus) return;

    if (this.bus instanceof MapEventBus) {
      this.bus.moveTo(bus);
    }

    this.bus = bus;
  }

  /**
   * Register `fn` to be called every time `event` is emitted.
   *
   * Registering the same function reference twice for the same event adds it
   * only once — the underlying `Set` deduplicates. Registering for a
   * previously empty event fires a microtask-delayed `listeners-changed`
   * event so interested parties (e.g. lazy-load logic) can react.
   *
   * The string overload accepts any event name and is intended for dynamic
   * event names inside plugin internals. Prefer the typed `K` overload in
   * application code so TypeScript catches event-name typos.
   *
   * `on('all', fn)` registers a firehose listener called for EVERY emit with
   * `(event, data)` — the debugging hook v1 consumers rely on
   * (`player.on('all', console.log)`). Remove with `off('all', fn)`.
   */
  on(_event: 'all', _fn: (event: string, data: unknown) => void): void;
  on<K extends keyof E>(_event: K, _fn: (data: E[K]) => void): void;
  on(_event: string, _fn: AnyHandler): void;
  on<C extends AnyPluginCtor, K extends keyof PluginEventMap<C> & string>(_plugin: C, _event: K, _fn: (data: PluginEventMap<C>[K]) => void): void;
  on(event: any, fn: any, third?: any): void {
    if (this.closing) return;

    if (typeof event === 'function')
      return this.on(`plugin:${event.id}:${fn}`, third);

    const key = String(event);
    const renamedTo = RENAMED_EVENTS[key];

    if (renamedTo && typeof console !== 'undefined' && console.warn) {
      console.warn(`[nomercy-player] on('${key}', ...) will never fire — '${key}' was renamed to '${renamedTo}'. Update the listener.`);
    }

    const wasEmpty = !this.bus.hasListeners(key);

    this.bus.on(key, fn);

    if (wasEmpty && key !== 'all' && key !== 'listeners-changed') {
      this._scheduleListenersChanged(key);
    }
  }

  /**
   * Register `fn` to be called the next time `event` is emitted, then
   * automatically removed.
   *
   * `off(event, fn)` can still cancel the subscription before it fires —
   * pass the same `fn` reference that was passed to `once()`.
   */
  once<K extends keyof E>(_event: K, _fn: (data: E[K]) => void): void;
  once(_event: string, _fn: AnyHandler): void;
  once<C extends AnyPluginCtor, K extends keyof PluginEventMap<C> & string>(_plugin: C, _event: K, _fn: (data: PluginEventMap<C>[K]) => void): void;
  once(event: any, fn: any, third?: any): void {
    if (this.closing) return;

    if (typeof event === 'function')
      return this.once(`plugin:${event.id}:${fn}`, third);

    const key = String(event);
    let byEvent = this.onceWrappers.get(fn);

    if (byEvent?.has(key)) return;

    // Spread-through so firehose listeners receive both (event, data) args.
    const wrapper = (...args: unknown[]): void => {
      this.removeOnceWrapper(key, fn, wrapper);
      (fn as (...args: unknown[]) => void)(...args);
    };

    if (!byEvent) {
      byEvent = new Map();
      this.onceWrappers.set(fn, byEvent);
    }

    byEvent.set(key, wrapper);
    this.on(event, wrapper);
  }

  private removeOnceWrapper(key: string, fn: AnyHandler, wrapper: AnyHandler): void {
    const byEvent = this.onceWrappers.get(fn);

    if (byEvent?.get(key) === wrapper) {
      byEvent.delete(key);
    }

    this.off(key as any, wrapper);
  }

  /**
   * Remove a listener (or all listeners for an event).
   *
   * - `off(event, fn)` — remove the specific function. Works for both `on`
   *   and `once` registrations; pass the original handler reference in both
   *   cases.
   * - `off(event)` — remove all listeners for that event.
   * - `off('all', fn)` — remove a firehose listener registered via `on('all', fn)`.
   * - `off('all')` — remove every listener across all events (firehose
   *   included). Used during player disposal to prevent leaks.
   */
  off<K extends keyof E>(_event: K, _fn?: (data: E[K]) => void): void;
  off(_event: 'all', _fn?: (event: string, data: unknown) => void): void;
  off(_event: string, _fn?: AnyHandler): void;
  off<C extends AnyPluginCtor, K extends keyof PluginEventMap<C> & string>(_plugin: C, _event: K, _fn?: (data: PluginEventMap<C>[K]) => void): void;
  off(event: any, fn?: any, third?: any): void {
    if (typeof event === 'function')
      return this.off(`plugin:${event.id}:${fn}`, third);

    const key = String(event);
    const hadListeners = this.bus.hasListeners(key);
    const wrapper = fn
      ? this.onceWrappers.get(fn)?.get(key)
      : undefined;

    if (wrapper) {
      this.onceWrappers.get(fn)?.delete(key);
    }

    this.bus.off(key, wrapper ?? fn);

    if (hadListeners && !this.bus.hasListeners(key) && key !== 'listeners-changed') {
      this._scheduleListenersChanged(key);
    }
  }

  /**
   * Emit `event` with `data`, calling every registered listener in insertion
   * order.
   *
   * Returns immediately if no listeners are registered. Exceptions thrown by
   * individual listeners are caught and logged; the remaining listeners still
   * run. The listener set is snapshotted before iteration, so `off()` calls
   * inside a handler take effect on the next emit, not the current one.
   */
  emit<K extends keyof E>(_event: K, _data?: E[K]): void;
  emit(_event: string, _data?: unknown): void;
  emit(event: any, data?: any): void {
    const name = String(event);
    const teardownWarning = name === 'warning' && '_phase' in this && this._phase === 'disposing';
    const lifecycle = name === 'beforeDispose' || name === 'dispose' || name === 'phase';

    this.pendingEvents.push(() => {
      if (this.closing && !lifecycle && !teardownWarning) return;

      this._tap?.(name, data);
      this.bus.emit(name, data);
    });

    if (this.pendingEvents.length > 1) return;

    try {
      for (const deliver of this.pendingEvents) {
        deliver();
      }
    } finally {
      this.pendingEvents.length = 0;
    }
  }

  /**
   * Returns `true` if at least one listener is registered for `event`.
   *
   * Useful before constructing an expensive payload that would be discarded if
   * no one is listening.
   */
  hasListeners<K extends keyof E>(_event: K): boolean;
  hasListeners(_event: string): boolean;
  hasListeners(event: any): boolean {
    return this.bus.hasListeners(String(event));
  }

  /**
   * Total live listener count across all events. Used by the leak harness in
   * `testing/leak-harness.ts` to assert plugins don't leak handlers across
   * use → dispose cycles.
   */
  listenerCount(): number {
    return this.bus.listenerCount();
  }

  /**
   * Internal: snapshot of the listeners registered for `event`, in insertion
   * order. Returns an empty array when no listeners are registered.
   *
   * Used by `Plugin.dispatchBefore` to iterate listeners with a
   * `BeforeEvent` payload so `stopImmediatePropagation()` can break the chain.
   * The standard `emit()` path is fire-and-forget and can't honour that
   * semantic.
   *
   * Plugin authors: do not call this — use `on(event, fn)` to listen.
   */
  listenersOf<K extends keyof E>(event: K): ReadonlyArray<(data: E[K]) => void>;
  listenersOf(event: string): ReadonlyArray<AnyHandler>;
  listenersOf(event: any): ReadonlyArray<ImplHandler> {
    return this.bus.listenersOf(String(event));
  }
}
