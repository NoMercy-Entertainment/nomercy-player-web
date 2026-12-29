// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SubtitleStyle } from '@nomercy-entertainment/nomercy-player-core';

/**
 * Contract for anything that can persist and restore the user's subtitle
 * style preferences across sessions.
 *
 * Pass one as `setup({ subtitleStyleStore })`: the player applies `load()` after
 * `ready()` and calls `save(style)` on every change. Without one the style lasts
 * until dispose. `StorageBackedSubtitleStyleStore` uses the kit's `IStorage`.
 */
export interface ISubtitleStyleStore {
  /** The persisted style, or `null` when nothing has been saved yet. */
  load(): Promise<Partial<SubtitleStyle> | null>;

  /** Persist the full merged `style` so it survives page reloads. */
  save(style: SubtitleStyle): Promise<void>;

  /** Clear any persisted preference (e.g. "reset to defaults" action). */
  clear(): Promise<void>;
}
