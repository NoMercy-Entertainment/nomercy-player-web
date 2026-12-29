// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Puts the parts a developer gave `setup()` in place of the ones the
 * constructor made, and carries over what was registered before `setup()`.
 */

import type { Internals } from './state';
import { hlsFactory } from '../adapters/stream/hls';
import { nativeFactory } from '../adapters/stream/native';

export function adoptReplacements(self: Internals): void {
  const { eventBus, pluginRegistry } = self.options;

  if (eventBus) {
    self._useEventBus(eventBus());
  }

  if (pluginRegistry) {
    self._plugins = pluginRegistry();
  }

  adoptMediaLists(self);
  adoptCueParserRegistry(self);
  adoptStreamRegistry(self);
}

function adoptMediaLists(self: Internals): void {
  const make = self.options.mediaList;

  if (!make) return;

  const earlierQueue = self._queueList;
  const earlierBacklog = self._backlogList;

  self._queueList = make();
  self._backlogList = make();
  self._queueList.set([...earlierQueue.get()]);
  self._backlogList.set([...earlierBacklog.get()]);

  const current = earlierQueue.current();

  if (current) {
    self._queueList.setCurrent(current);
  }

  // Items moved above reach no listener; the next queue call wires the new lists.
  self._queueWired = false;
}

function adoptCueParserRegistry(self: Internals): void {
  const make = self.options.cueParserRegistry;

  if (!make) return;

  const earlier = self._cueParsers;

  self._cueParsers = make();

  // Lowest priority first, so the order of registration is kept.
  for (const id of earlier.list().reverse()) {
    const parser = earlier.findById(id);

    if (parser) {
      self._cueParsers.register(parser);
    }
  }
}

function adoptStreamRegistry(self: Internals): void {
  const make = self.options.streamRegistry;

  if (!make) return;

  const earlier = self._streamRegistry;
  const registry = make();

  self._streamRegistry = registry;

  for (const id of earlier?.list().reverse() ?? []) {
    const factory = earlier?.findById(id);
    const isBuiltIn = factory === nativeFactory || factory === hlsFactory;

    // A given registry that brings its own `native` or `hls` keeps it.
    if (factory && !(isBuiltIn && registry.has(id))) {
      registry.register(factory);
    }
  }
}
