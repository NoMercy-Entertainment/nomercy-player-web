// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  ActionOptions,
  LoadOptions,
  V1CompatMethods,
} from '@nomercy-entertainment/nomercy-player-core';
import type { NMMusicPlayer } from '../index';
import type { MusicPlaylistItem } from '../types';
import { V1CompatPlugin } from '@nomercy-entertainment/nomercy-player-core';

declare module '@nomercy-entertainment/nomercy-music-player' {
  interface NMMusicPlayer<T extends MusicPlaylistItem = MusicPlaylistItem> extends V1CompatMethods<T> {
    /** @deprecated v1 shim — use `item()`. */
    currentTrack(): T | Record<string, never>;
    /** @deprecated v1 shim — use `queue()`. */
    trackList(): ReadonlyArray<T>;
    /** @deprecated v1 shim — use `next()`. */
    nextTrack(opts?: LoadOptions): Promise<void>;
    /** @deprecated v1 shim — use `previous()`. */
    previousTrack(opts?: LoadOptions): Promise<void>;
    /** @deprecated v1 shim — use `item(target, { autoplay: true })`. */
    playTrack(target: T | string | number, opts?: LoadOptions): void;
  }
}

export class V1MusicCompatPlugin extends V1CompatPlugin<NMMusicPlayer> {
  static override readonly id: string = 'v1-music-compat';
  static override readonly version: string = '1.0.0';
  static override readonly description: string = 'Attaches the legacy v1 method surface onto the v2 music player. Every shim delegates to the current API and logs a deprecation warning.';

  override use(): void {
    this.installTransport();
    this._installTrackShims();
    this.installPlaylist();
    this.installLifecycle();
  }

  protected seekWithoutDuration(seconds: number, options?: ActionOptions): number {
    void this.player.time(seconds, options);

    return seconds;
  }

  protected appliedGain(): number {
    return this.player.backend().mediaElement().volume;
  }

  private _installTrackShims(): void {
    const player = this.player;
    const warn = this._warn.bind(this);

    player.currentTrack = (): MusicPlaylistItem | Record<string, never> => {
      warn('currentTrack');

      return player.item() ?? {};
    };

    player.trackList = (): ReadonlyArray<MusicPlaylistItem> => {
      warn('trackList');

      return player.queue();
    };

    player.nextTrack = (opts?: LoadOptions): Promise<void> => {
      warn('nextTrack');

      return player.next(opts);
    };

    player.previousTrack = (opts?: LoadOptions): Promise<void> => {
      warn('previousTrack');

      return player.previous(opts);
    };

    player.playTrack = (target: MusicPlaylistItem | string | number, opts?: LoadOptions): void => {
      warn('playTrack');

      player.item(target, {
        ...opts,
        autoplay: true,
      });
    };
  }
}
