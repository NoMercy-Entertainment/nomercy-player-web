// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { QualityLevel } from '@nomercy-entertainment/nomercy-player-core';
import type { NMVideoPlayer } from '../../index';
import { Plugin } from '@nomercy-entertainment/nomercy-player-core';

export interface VideoPreferencesOptions {
  restoreAudio?: boolean;
  restoreSubtitle?: boolean;
  restoreQuality?: boolean;
  restoreVolume?: boolean;
  restoreSubtitleStyle?: boolean;
}

/** Preserve a choice by height. A level index only belongs to one manifest. */
export class VideoPreferencesPlugin extends Plugin<NMVideoPlayer, VideoPreferencesOptions> {
  static override readonly id = 'video-preferences';
  private disposed = false;
  private savedHeight: number | 'auto' | undefined;

  override async use(): Promise<void> {
    this.disposed = false;
    const [volume, muted, quality] = await Promise.all([
      this.storage.getJSON<unknown>('volume'),
      this.storage.getJSON<unknown>('muted'),
      this.storage.getJSON<unknown>('quality'),
    ]);

    if (this.disposed) return;

    if (this.opts?.restoreVolume !== false) {
      if (typeof volume === 'number' && Number.isFinite(volume)) {
        await this.player.volume(volume);
      }

      if (muted === true && !this.disposed) {
        await this.player.mute();
      }
    }

    if (this.disposed) return;

    if (this.opts?.restoreQuality !== false) {
      this.savedHeight = savedQuality(quality);
    }

    this.on('volume', this.rememberVolume);
    this.on('mute', this.rememberMute);
    this.on('levels', this.restoreQuality);
    this.on('quality:requested', this.rememberQuality);
  }

  override dispose(): void {
    this.disposed = true;
    this.savedHeight = undefined;
  }

  private readonly restoreQuality = ({ levels }: { levels: QualityLevel[] }): void => {
    if (this.savedHeight === undefined || this.opts?.restoreQuality === false) return;

    const level = this.savedHeight === 'auto'
      ? 'auto'
      : levels.find((entry) => entry.height === this.savedHeight)?.index;

    if (level === undefined) return;

    this.savedHeight = undefined;
    this.player.quality(level);
  };

  private readonly rememberQuality = ({ level }: { level: number | 'auto' }): void => {
    this.savedHeight = undefined;

    if (level === 'auto') {
      void this.save('quality', { auto: true });

      return;
    }

    const height = this.player.qualityLevels().find((entry) => entry.index === level)?.height;

    if (height !== undefined) {
      void this.save('quality', { height });
    }
  };

  private readonly rememberVolume = ({ level }: { level: number }): void => {
    void this.save('volume', level);
  };

  private readonly rememberMute = ({ muted }: { muted: boolean }): void => {
    void this.save('muted', muted);
  };

  private async save(key: string, value: unknown): Promise<void> {
    try {
      await this.storage.setJSON(key, value);
    } catch (error) {
      this.logger.warn('Saving playback preference failed', error);
    }
  }
}

function savedQuality(value: unknown): number | 'auto' | undefined {
  if (!value || typeof value !== 'object')
    return undefined;

  if ('auto' in value && value.auto === true)
    return 'auto';

  if ('height' in value && typeof value.height === 'number')
    return value.height;

  return undefined;
}
