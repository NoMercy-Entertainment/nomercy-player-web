// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { MeasuredMemoryOptions } from './measured-memory';
import type { SourceJudgeOptions } from './source-judge';
import { MeasuredMemory } from './measured-memory';
import { ProcessorLoad } from './processor-load';

/** What this device showed before and what it is short of now, one per player. */
export class HostState {
  readonly memory: MeasuredMemory;
  private readonly _listeners = new Set<() => void>();
  private readonly _load = new ProcessorLoad(() => this._tell());

  constructor(options: MeasuredMemoryOptions = {}) {
    this.memory = new MeasuredMemory({
      restrictions: () => this._load.restrictions(),
      ...options,
    });
  }

  /** The hooks through which every judge of the player hears about it. */
  judgeOptions(): Required<Pick<SourceJudgeOptions, 'measured' | 'restrictions'>> {
    return {
      measured: (source, track) => this.memory.find(source, track),
      restrictions: () => this._load.restrictions(),
    };
  }

  /** `listener` runs when an earlier answer may no longer hold. Returns the call that stops it. */
  onChange(listener: () => void): () => void {
    this._listeners.add(listener);
    this._load.start();

    return () => {
      this._listeners.delete(listener);

      if (this._listeners.size === 0) {
        this._load.stop();
      }
    };
  }

  private _tell(): void {
    this._listeners.forEach((listener) => listener());
  }
}
