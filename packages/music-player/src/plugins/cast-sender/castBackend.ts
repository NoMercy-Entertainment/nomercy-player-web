// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { CrossfadeCurve } from '@nomercy-entertainment/nomercy-player-core';
import type { BackendEventPayload, IAudioBackend } from '../../adapters/audio-backend/IAudioBackend';
import { CastBackend as CoreCastBackend } from '@nomercy-entertainment/nomercy-player-core';

export class CastBackend extends CoreCastBackend<BackendEventPayload, IAudioBackend>
  implements IAudioBackend {
  readonly kind: IAudioBackend['kind'];

  constructor(inner: IAudioBackend) {
    super(inner);
    this.kind = inner.kind;
  }

  async load(url: string, opts?: { preload: 'auto' | 'metadata' | 'none' }): Promise<void> {
    await this.inner.load(url, opts);

    // A queue move during a cast: the next item goes to the receiver; the player's play() starts it.
    await this.loadRemote(0);
  }

  duration(): number {
    const remote = this.remote?.duration() ?? 0;

    return remote > 0
      ? remote
      : this.inner.duration();
  }

  mute(): void {
    this.inner.mute();
  }

  unmute(): void {
    this.inner.unmute();
  }

  outputNode(ctx: AudioContext): AudioNode {
    return this.inner.outputNode(ctx);
  }

  analyserSource(ctx: AudioContext): AudioNode {
    return this.inner.analyserSource(ctx);
  }

  mediaElement(): HTMLMediaElement {
    return this.inner.mediaElement();
  }

  /** A receiver plays one stream: no local crossfade while casting. */
  supportsCrossfade(): boolean {
    return !this.remote && this.inner.supportsCrossfade();
  }

  loadSecondary(url: string): Promise<void> {
    return this.inner.loadSecondary(url);
  }

  disposeSecondary(): void {
    this.inner.disposeSecondary();
  }

  primeSecondary(seekMs?: number): Promise<void> {
    return this.inner.primeSecondary(seekMs);
  }

  crossfade(durationMs: number, curve?: CrossfadeCurve, at?: number): Promise<void> {
    return at === undefined
      ? this.inner.crossfade(durationMs, curve)
      : this.inner.crossfade(durationMs, curve, at);
  }

  secondaryGain(): number;
  secondaryGain(value: number): void;
  secondaryGain(value?: number): number | undefined {
    if (value === undefined)
      return this.inner.secondaryGain();

    this.inner.secondaryGain(value);

    return undefined;
  }
}
