// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { IPluginRegistry, PluginRegistryEntry } from './IPluginRegistry';

/** The registry every player starts with. */
export class PluginRegistry implements IPluginRegistry {
  private readonly installed: PluginRegistryEntry[] = [];

  entries(): ReadonlyArray<PluginRegistryEntry> {
    return this.installed;
  }

  add(entry: PluginRegistryEntry): void {
    this.installed.push(entry);
  }

  remove(id: string): void {
    const index = this.installed.findIndex((entry) => entry.ctor.id === id);

    if (index >= 0) {
      this.installed.splice(index, 1);
    }
  }
}
