// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { ActionOptions, BeforeEvent, LoadOptions } from '@nomercy-entertainment/nomercy-player-core';
import type { NMMusicPlayer } from '../../index';
import type { MusicPlaylistItem } from '../../types';
import { Plugin } from '@nomercy-entertainment/nomercy-player-core';
import { RepeatState } from '../../types';

/** A server-supplied file to sound between the playing item and `nextItem`. */
export interface TransitionRequest {
  /** The item that takes over after the file; may be the playing item. */
  nextItem: MusicPlaylistItem;
  /** File URL, relative to the server like every item URL. */
  url: string;
  /** File length in milliseconds. */
  durationMs: number;
  /** Position in the playing item where the file starts. */
  outgoingStopMs: number;
  /** Position in `nextItem` where it goes on after the file. */
  incomingResumeMs: number;
  /** Opaque server data, kept for the app. */
  data?: unknown;
}

/** Options for {@link TransitionPlugin}. */
export interface TransitionOptions {
  /** Length of each switch fade in milliseconds. Default `30`. */
  fadeMs?: number;
  /** How far before the stop a seek still keeps the transition. Default `10000`. */
  windowMs?: number;
  /** How often `position` fires while the file sounds, in milliseconds. Default `250`. */
  positionIntervalMs?: number;
}

export type TransitionCancelReason =
  | 'not-ready' |
  'load-failed' |
  'skip' |
  'seek' |
  'pause' |
  'queue-changed' |
  'item-changed' |
  'repeat-one' |
  'replaced';

/** The item the listener hears while the file sounds, and its position in milliseconds. */
export interface TransitionPosition {
  item: MusicPlaylistItem;
  position: number;
}

/** Events emitted by {@link TransitionPlugin}. */
export interface TransitionEvents {
  /** The file took over; `duration` is its length in milliseconds. */
  started: { duration: number };
  /** `item` took over from the file at `position` (milliseconds). */
  ended: { item: MusicPlaylistItem; position: number };
  /** The transition was dropped; `position` is where the file stood (0 before it sounded). */
  canceled: { reason: TransitionCancelReason; position: number };
  /** While the file sounds: the item and position to show instead of the file's own. */
  position: TransitionPosition;
}

type Phase = 'idle' | 'waiting' | 'file';

/**
 * Plays item, a transition file, then the next item from a resume position,
 * with both switches planned on the audio clock. On any failure it emits
 * `canceled` and normal playback (and the normal crossfade) carries on.
 */
export class TransitionPlugin extends Plugin<NMMusicPlayer, TransitionOptions, TransitionEvents> {
  static override readonly id: string = 'transition';
  static override readonly version: string = '1.0.0';
  static override readonly description: string = 'Server-supplied transition file between two items';

  private phase: Phase = 'idle';
  private generation = 0;
  private request?: TransitionRequest;
  private outgoing?: MusicPlaylistItem;
  private fileStartClock = 0;
  private allowedCrossfadeId: string | number | undefined;
  private pendingNext?: Promise<void>;

  override use(): void {
    this.on('beforeCrossfade', this.onBeforeCrossfade);
    this.on('beforeNext', this.onBeforeNext);
    this.on('beforeSeek', this.onBeforeSeek);
    this.on('beforePause', this.onBeforePause);
    this.on('item', this.onItem);
    this.on('queue', this.onQueueChange);
    this.on('queue:remove', this.onQueueChange);
    this.on('queue:insert', this.onQueueChange);
    this.on('queue:move', this.onQueueChange);
    this.on('queue:prepend', this.onQueueChange);
    this.on('repeat', this.onRepeat);
  }

  override dispose(): void {
    if (this.phase !== 'idle') {
      this.abort();
    }
  }

  /** Plan a transition for the playing item. A newer prepare replaces a planned one. */
  prepare(request: TransitionRequest): void {
    if (this.phase === 'file') return;

    if (this.phase === 'waiting') {
      this.cancel('replaced');
    }

    const outgoing = this.player.item();

    if (!outgoing) return;

    if (this.player.repeatState() === RepeatState.ONE) {
      this.emit('canceled', {
        reason: 'repeat-one',
        position: 0,
      });

      return;
    }

    if (!this.nextStillFollows(request.nextItem, outgoing)) {
      this.emit('canceled', {
        reason: 'queue-changed',
        position: 0,
      });

      return;
    }

    this.request = request;
    this.outgoing = outgoing;
    this.plan(this.player.backend().currentTime() * 1000);
  }

  /** While the file sounds: the item the listener hears and its position; `undefined` otherwise. */
  position(): TransitionPosition | undefined {
    const request = this.request;
    const outgoing = this.outgoing;

    if (this.phase !== 'file' || !request || !outgoing)
      return undefined;

    const elapsed = this.fileElapsedMs();

    if (elapsed < request.durationMs / 2) {
      const end = typeof outgoing.duration === 'number' && outgoing.duration > 0
        ? outgoing.duration * 1000
        : Infinity;

      return {
        item: outgoing,
        position: Math.round(Math.min(request.outgoingStopMs + elapsed, end)),
      };
    }

    return {
      item: request.nextItem,
      position: Math.round(Math.max(0, request.incomingResumeMs - (request.durationMs - elapsed))),
    };
  }

  private plan(positionMs: number): void {
    const request = this.request!;
    const generation = ++this.generation;
    const at = this.player.audioClock() + (request.outgoingStopMs - positionMs) / 1000;

    this.phase = 'waiting';
    this.fileStartClock = at;

    this.player.crossfadeToSource(request.url, {
      duration: this.fadeMs() / 1000,
      at,
    }).then(
      () => this.onFileStarted(generation),
      (error: unknown) => this.onFileFailed(generation, error),
    );
  }

  private onFileStarted(generation: number): void {
    if (generation !== this.generation) return;

    const request = this.request!;

    this.phase = 'file';
    this.emit('started', { duration: request.durationMs });
    this.emitPositionLoop(generation);

    const at = this.fileStartClock + (request.durationMs - this.fadeMs()) / 1000;

    this.pendingNext = this.crossfadeAs(request.nextItem, request.incomingResumeMs, at).then(
      () => this.onNextStarted(generation),
      () => this.onNextFailed(generation),
    );
  }

  private onFileFailed(generation: number, error: unknown): void {
    if (generation !== this.generation) return;

    const late = (error as { code?: string } | undefined)?.code === 'core:player/source-late';

    this.abort();

    this.emit('canceled', {
      reason: late
        ? 'not-ready'
        : 'load-failed',
      position: 0,
    });
  }

  private onNextStarted(generation: number): void {
    if (generation !== this.generation) return;

    const request = this.request!;

    this.reset();

    this.emit('ended', {
      item: request.nextItem,
      position: request.incomingResumeMs,
    });
  }

  private onNextFailed(generation: number): void {
    if (generation !== this.generation) return;

    const request = this.request!;

    this.reset();

    this.emit('canceled', {
      reason: 'load-failed',
      position: request.durationMs,
    });

    const resume: LoadOptions = { startAt: request.incomingResumeMs / 1000 };

    this.player.item(request.nextItem, resume);
  }

  private emitPositionLoop(generation: number): void {
    this.timeout(() => {
      const position = this.position();

      if (generation !== this.generation || !position) return;

      this.emit('position', position);
      this.emitPositionLoop(generation);
    }, this.opts?.positionIntervalMs ?? 250);
  }

  private readonly onBeforeCrossfade = (event: BeforeEvent<{ to: MusicPlaylistItem }>): void => {
    if (this.phase !== 'idle' && event.data.to.id !== this.allowedCrossfadeId) {
      event.preventDefault();
    }
  };

  private readonly onBeforeNext = (event: BeforeEvent<ActionOptions>): void => {
    if (this.phase !== 'file') return;

    event.preventDefault();
    const request = this.request!;
    const elapsed = this.fileElapsedMs();

    void this.cutTo(request.nextItem, Math.max(0, request.incomingResumeMs - (request.durationMs - elapsed)), 'skip');
  };

  private readonly onBeforeSeek = (event: BeforeEvent<{ time: number }>): void => {
    const targetMs = event.data.time * 1000;

    if (this.phase === 'file') {
      event.preventDefault();
      void this.cutTo(this.position()!.item, targetMs, 'seek');

      return;
    }

    if (this.phase !== 'waiting') return;

    const stop = this.request!.outgoingStopMs;

    if (targetMs >= stop || stop - targetMs > (this.opts?.windowMs ?? 10_000)) {
      this.cancel('seek');

      return;
    }

    this.player.cancelCrossfade();
    this.plan(targetMs);
  };

  private readonly onBeforePause = (event: BeforeEvent<ActionOptions>): void => {
    if (this.phase === 'waiting') {
      this.cancel('pause');

      return;
    }

    if (this.phase !== 'file') return;

    event.preventDefault();
    const seen = this.position()!;

    void this.cutTo(seen.item, seen.position, 'pause').then(() => this.player.pause());
  };

  private readonly onItem = ({ item }: { item: MusicPlaylistItem | undefined }): void => {
    if (this.phase === 'waiting' && item?.id !== this.outgoing?.id) {
      this.cancel('item-changed');
    }
  };

  private readonly onQueueChange = (): void => {
    if (this.phase === 'waiting' && !this.nextStillFollows(this.request!.nextItem, this.outgoing!)) {
      this.cancel('queue-changed');
    }
  };

  private readonly onRepeat = ({ state }: { state: RepeatState }): void => {
    if (this.phase === 'waiting' && state === RepeatState.ONE) {
      this.cancel('repeat-one');
    }
  };

  /** Drop the transition and fade (30 ms) to `item` at `startMs`; the file position goes in `canceled`. */
  private async cutTo(item: MusicPlaylistItem, startMs: number, reason: TransitionCancelReason): Promise<void> {
    const pending = this.pendingNext;

    this.cancel(reason);
    await pending;
    await this.crossfadeAs(item, Math.round(startMs));
  }

  private cancel(reason: TransitionCancelReason): void {
    const position = this.phase === 'file'
      ? Math.round(this.fileElapsedMs())
      : 0;

    this.abort();

    this.emit('canceled', {
      reason,
      position,
    });
  }

  private abort(): void {
    this.reset();
    this.player.cancelCrossfade();
  }

  private reset(): void {
    this.generation += 1;
    this.phase = 'idle';
  }

  private async crossfadeAs(item: MusicPlaylistItem, startAt: number, at?: number): Promise<void> {
    this.allowedCrossfadeId = item.id;

    try {
      await this.player.crossfadeTo(item, at === undefined
        ? {
            duration: this.fadeMs() / 1000,
            startAt,
          }
        : {
            duration: this.fadeMs() / 1000,
            startAt,
            at,
          });
    } finally {
      this.allowedCrossfadeId = undefined;
    }
  }

  private nextStillFollows(next: MusicPlaylistItem, outgoing: MusicPlaylistItem): boolean {
    return next.id === outgoing.id || this.player.peekNext()?.id === next.id;
  }

  private fileElapsedMs(): number {
    const elapsed = (this.player.audioClock() - this.fileStartClock) * 1000;

    return Math.min(Math.max(0, elapsed), this.request?.durationMs ?? 0);
  }

  private fadeMs(): number {
    return this.opts?.fadeMs ?? 30;
  }
}

/** Plugin alias for {@link TransitionPlugin}. Pass to `addPlugin(transitionPlugin)`. */
export const transitionPlugin = TransitionPlugin;
