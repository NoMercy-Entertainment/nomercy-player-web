// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { AnyPlugin } from '../core/plugin';
import type { V1TranslationShimTarget } from '../core/v1-compat';
import type {
  ActionOptions,
  BaseEventMap,
  BasePlaylistItem,
  IPlayer,
  LoadOptions,
  PluginCtorWithId,
} from '../types';
import { Plugin } from '../core/plugin';
import { installV1TranslationShims, v1DeprecationMessage } from '../core/v1-compat';
import { PlayState, VolumeState } from '../types';

export interface V1CompatMethods<Item extends BasePlaylistItem> {
  /** Deprecated. Use `playState()`. */
  readonly isPlaying: boolean;
  /** Deprecated. Use `time(seconds)`. */
  seek(seconds: number, opts?: ActionOptions): number;
  /** Deprecated. Use `playbackRate()`. */
  speed(): number;
  /** Deprecated. Use `playbackRate(rate)`. */
  speed(rate: number): void;
  /** Deprecated. Use `playbackRates()`. */
  speeds(): number[];
  /** Deprecated. Derive from `playbackRates().length > 1`. */
  hasSpeeds(): boolean;
  /** Deprecated. Use `volumeState() === VolumeState.MUTED`. */
  muted(): boolean;
  /** Deprecated. Use `mute()` / `unmute()`. */
  muted(state: boolean): void;
  /** Deprecated. Reads the backend's applied element volume. */
  gain(): number;
  /** Deprecated. Use `playState()`. */
  state(): string;
  /** Deprecated. Use `time()`. */
  currentTime(): number;
  /** Deprecated. Use `time(seconds)`. */
  currentTime(seconds: number, opts?: ActionOptions): void;
  /** Deprecated. Use `queue()`. */
  playlist(): ReadonlyArray<Item>;
  /** Deprecated. Use `queue(items, opts)`. */
  playlist(items: Item[], opts?: ActionOptions): void;
  /** Deprecated. Use `item()`. */
  playlistItem(): Item | Record<string, never>;
  /** Deprecated. Use `index()`. */
  playlistIndex(): number;
  /** Deprecated. Use `queue(items, opts)`. */
  setPlaylist(items: Item[], opts?: ActionOptions): void;
  /** Deprecated. Derive from `index() === 0`. */
  isFirstPlaylistItem(): boolean;
  /** Deprecated. Derive from `index() === queueLength() - 1`. */
  isLastPlaylistItem(): boolean;
  /** Deprecated. Derive from `queueLength() > 1`. */
  hasPlaylists(): boolean;
  /** Deprecated. Use `t(key, vars)`. */
  localize(key: string, vars?: Record<string, string>): string;
  /** Deprecated. Use `translation(language(), key, value)`. */
  addTranslation(key: string, value: string): void;
  /** Deprecated. Writes `document.title` directly. */
  setTitle(title: string): void;
  /** Deprecated. Use `addPlugin(PluginClass, opts)`. */
  registerPlugin<Extension extends AnyPlugin>(PluginClass: PluginCtorWithId & (new () => Extension), opts?: Extension['opts']): this;
  /** Deprecated. Use `addPlugin(PluginClass, opts)`. */
  usePlugin<Extension extends AnyPlugin>(PluginClass: PluginCtorWithId & (new () => Extension), opts?: Extension['opts']): this;
  /** Deprecated. Use `getPluginById(id)`. */
  plugin<Extension extends object = object>(id: string): Extension | undefined;
}

type CompatTarget = IPlayer & V1TranslationShimTarget & V1CompatMethods<BasePlaylistItem> & {
  item(): BasePlaylistItem | undefined;
};

export abstract class V1CompatPlugin<Player extends CompatTarget> extends Plugin<Player> {
  protected _warn(method: string): void {
    this.logger.warn(v1DeprecationMessage(method));
  }

  protected abstract seekWithoutDuration(seconds: number, options?: ActionOptions): number;
  protected abstract appliedGain(): number;

  protected installTransport(): void {
    this.player.seek = (seconds, options) => {
      this._warn('seek');
      const duration = this.player.duration();

      if (!Number.isFinite(duration) || duration <= 0)
        return this.seekWithoutDuration(seconds, options);

      const clamped = Math.max(0, Math.min(duration, seconds));

      void this.player.time(clamped, options);

      return clamped;
    };

    this.player.gain = () => {
      this._warn('gain');

      return this.appliedGain();
    };

    this.installRate();
    this.installMute();
    this.installTime();
  }

  private installRate(): void {
    const player = this.player;
    const warn = this._warn.bind(this);

    function speed(): number;

    function speed(rate: number): void;

    function speed(rate?: number): number | void {
      warn('speed');

      if (rate === undefined)
        return player.playbackRate();

      void player.playbackRate(rate);
    }

    player.speed = speed;

    player.speeds = (): number[] => {
      warn('speeds');

      return player.playbackRates();
    };

    player.hasSpeeds = (): boolean => {
      warn('hasSpeeds');

      return player.playbackRates().length > 1;
    };
  }

  private installMute(): void {
    const player = this.player;
    const warn = this._warn.bind(this);

    function muted(): boolean;

    function muted(state: boolean): void;

    function muted(state?: boolean): boolean | void {
      warn('muted');

      if (state === undefined)
        return player.volumeState() === VolumeState.MUTED;

      if (state) {
        void player.mute();
      } else {
        void player.unmute();
      }
    }

    player.muted = muted;
  }

  private installTime(): void {
    const player = this.player;
    const warn = this._warn.bind(this);

    function currentTime(): number;

    function currentTime(seconds: number, opts?: ActionOptions): void;

    function currentTime(seconds?: number, opts?: ActionOptions): number | void {
      warn('currentTime');

      if (seconds === undefined)
        return player.time();

      void player.time(seconds, opts);
    }

    player.currentTime = currentTime;

    player.state = (): string => {
      warn('state');

      return player.playState();
    };

    Object.defineProperty(player, 'isPlaying', {
      configurable: true,
      enumerable: true,
      get: (): boolean => player.playState() === PlayState.PLAYING,
    });
  }

  protected installPlaylist(): void {
    const player = this.player;
    const warn = this._warn.bind(this);

    function playlist(): ReadonlyArray<BasePlaylistItem>;

    function playlist(items: BasePlaylistItem[], opts?: ActionOptions): void;

    function playlist(items?: BasePlaylistItem[], opts?: ActionOptions): ReadonlyArray<BasePlaylistItem> | void {
      warn('playlist');

      if (items === undefined)
        return player.queue();

      player.queue(items, opts);
    }

    player.playlist = playlist;

    player.playlistItem = (): BasePlaylistItem | Record<string, never> => {
      warn('playlistItem');

      return player.item() ?? {};
    };

    player.playlistIndex = (): number => {
      warn('playlistIndex');

      return player.index();
    };

    this.installLoad();
    this.installPosition();
  }

  private installLoad(): void {
    const player = this.player;
    const warn = this._warn.bind(this);
    const originalLoad = player.load.bind(player);

    function load(items: BasePlaylistItem[]): void;

    function load(item: BasePlaylistItem, opts?: LoadOptions): Promise<void>;

    function load(itemsOrItem: BasePlaylistItem[] | BasePlaylistItem, opts?: LoadOptions): void | Promise<void> {
      warn('load');

      if (Array.isArray(itemsOrItem)) {
        player.queue(itemsOrItem);

        return;
      }

      return originalLoad(itemsOrItem, opts);
    }

    player.load = load;
  }

  private installPosition(): void {
    const player = this.player;
    const warn = this._warn.bind(this);

    player.setPlaylist = (items: BasePlaylistItem[], opts?: ActionOptions): void => {
      warn('setPlaylist');
      player.queue(items, opts);
    };

    player.isFirstPlaylistItem = (): boolean => {
      warn('isFirstPlaylistItem');

      return player.index() === 0;
    };

    player.isLastPlaylistItem = (): boolean => {
      warn('isLastPlaylistItem');

      return player.index() === player.queueLength() - 1;
    };

    player.hasPlaylists = (): boolean => {
      warn('hasPlaylists');

      return player.queueLength() > 1;
    };
  }

  protected installLifecycle(): void {
    const player = this.player;
    const warn = this._warn.bind(this);

    installV1TranslationShims(player, warn);

    const register = (method: string) =>
      <Extension extends AnyPlugin>(
        PluginClass: PluginCtorWithId & (new () => Extension),
        options?: Extension['opts'],
      ): Player => {
        warn(method);

        return player.addPlugin(PluginClass, options);
      };

    Object.assign(player, {
      registerPlugin: register('registerPlugin'),
      usePlugin: register('usePlugin'),
    });

    player.plugin = <Extension extends object = object>(id: string): Extension | undefined => {
      warn('plugin');

      return player.getPluginById<Extension>(id);
    };

    const onSpeed = (data: BaseEventMap['playbackRate']) => player.emit('speed', data);
    const onPlaylist = (items: BaseEventMap['queue']) => player.emit('playlist', items);

    this.on('playbackRate', onSpeed);
    this.on('queue', onPlaylist);
  }
}
