// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { Plugin } from '../../core/plugin';
import type { PluginCtorWithId } from '../../types';
import type { ILifecycleRegistry } from '../lifecycle-registry/ILifecycleRegistry';

/** One installed plugin: the instance, its own lifecycle and its class. */
export interface PluginRegistryEntry {
  instance: Plugin;
  lifecycle: ILifecycleRegistry;
  ctor: PluginCtorWithId;
}

/**
 * Where the player keeps installed plugins. Give one through the
 * `pluginRegistry` setup option to watch or share what gets installed.
 */
export interface IPluginRegistry {
  /** Installed plugins in registration order. */
  entries(): ReadonlyArray<PluginRegistryEntry>;
  add(entry: PluginRegistryEntry): void;
  remove(id: string): void;
}
