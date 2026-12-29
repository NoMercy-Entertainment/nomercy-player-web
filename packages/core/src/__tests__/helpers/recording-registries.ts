// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** Replacement registries: the shipped behavior plus a record of what reached them. */

import type { BasePlaylistItem, IPlayerEventBus, IPluginRegistry, PluginRegistryEntry } from '../../index';
import {
  CueParserRegistry,
  LifecycleRegistry,
  MapEventBus,
  MediaList,
  StreamRegistry,
} from '../../index';

export class RecordingEventBus extends MapEventBus implements IPlayerEventBus {
  readonly emitted: string[] = [];

  override emit(event: string, data?: unknown): void {
    this.emitted.push(event);
    super.emit(event, data);
  }
}

export class RecordingMediaList<T extends BasePlaylistItem> extends MediaList<T> {
  readonly appended: T[] = [];

  override append(item: T | T[]): void {
    this.appended.push(...(Array.isArray(item)
      ? item
      : [item]));

    super.append(item);
  }
}

export class RecordingCueParserRegistry extends CueParserRegistry {}

export class RecordingStreamRegistry extends StreamRegistry {}

export class RecordingLifecycleRegistry extends LifecycleRegistry {
  disposeCalls = 0;

  override dispose(): void {
    this.disposeCalls += 1;
    super.dispose();
  }
}

export class RecordingPluginRegistry implements IPluginRegistry {
  readonly added: string[] = [];
  readonly removed: string[] = [];
  private readonly kept = new Map<string, PluginRegistryEntry>();

  entries(): ReadonlyArray<PluginRegistryEntry> {
    return [...this.kept.values()];
  }

  add(entry: PluginRegistryEntry): void {
    this.added.push(entry.ctor.id);
    this.kept.set(entry.ctor.id, entry);
  }

  remove(id: string): void {
    this.removed.push(id);
    this.kept.delete(id);
  }
}
