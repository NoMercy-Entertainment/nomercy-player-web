// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { BasePlaylistItem, SpriteCue } from '@nomercy-entertainment/nomercy-player-core';

import type { SpriteFetchers, SpriteSet } from '../../plugins/desktop-ui/helpers/sprite';
import type { IThumbnailSource, ThumbnailFrame } from './IThumbnailSource';

import { loadSpriteSet, lookupCue } from '../../plugins/desktop-ui/helpers/sprite';

export function cueFromFrame(frame: ThumbnailFrame | null): SpriteCue | null {
  if (!frame)
    return null;

  const {
    spriteUrl: url,
    x,
    y,
    w: width,
    h: height,
    start,
    end,
  } = frame;

  return {
    url,
    start,
    end,
    x,
    y,
    w: width,
    h: height,
    width,
    height,
  };
}

function releaseSheet(set: SpriteSet | null): void {
  if (set?.spriteUrl.startsWith('blob:') && set.spriteUrl !== set.cues[0]?.url) {
    URL.revokeObjectURL(set.spriteUrl);
  }
}

/**
 * Default thumbnail source. Fetches a WebVTT sprite manifest from
 * `item.previewSpriteUrl`, parses the cue list, preloads the sprite image,
 * and exposes synchronous `lookup(time)` for progress-bar hover rendering.
 *
 * The VTT cue body format expected is:
 *   `sprite.webp#xywh=x,y,w,h`
 *
 * This is the format produced by NoMercy's media-server sprite generator
 * and is compatible with industry-standard tooling (ffmpeg tileify filters,
 * JW Player sprite format).
 */
export class VttSpriteThumbnailSource implements IThumbnailSource {
  private _cache: SpriteSet | null = null;
  private generation = 0;
  private _fetchers: SpriteFetchers | undefined;

  /** Call with `fetchers` when the sprite server needs auth; without them the VTT is fetched with no token. */
  useFetchers(fetchers: SpriteFetchers): void {
    this._fetchers = fetchers;
  }

  async load(item: BasePlaylistItem): Promise<boolean> {
    this.unload();
    const generation = this.generation;
    const spriteUrl = this._resolveSpriteUrl(item);

    if (!spriteUrl)
      return false;

    const spriteSet = await loadSpriteSet(spriteUrl, this._fetchers);

    if (!spriteSet)
      return false;

    if (generation !== this.generation) {
      releaseSheet(spriteSet);

      return false;
    }

    this._cache = spriteSet;

    return true;
  }

  lookup(timeSeconds: number): ThumbnailFrame | null {
    if (!this._cache)
      return null;

    const cue = lookupCue(this._cache, timeSeconds);

    if (!cue)
      return null;

    return {
      spriteUrl: cue.url === this._cache.cues[0]?.url
        ? this._cache.spriteUrl
        : cue.url,
      x: cue.x,
      y: cue.y,
      w: cue.w,
      h: cue.h,
      start: cue.start,
      end: cue.end,
    };
  }

  unload(): void {
    this.generation++;
    releaseSheet(this._cache);
    this._cache = null;
  }

  private _resolveSpriteUrl(item: BasePlaylistItem): string | undefined {
    const typed = item as BasePlaylistItem & { previewSpriteUrl?: string };

    return typeof typed.previewSpriteUrl === 'string' && typed.previewSpriteUrl
      ? typed.previewSpriteUrl
      : undefined;
  }
}
