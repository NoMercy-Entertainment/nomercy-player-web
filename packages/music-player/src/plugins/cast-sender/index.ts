// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { CastRemoteSession, ChromeCastMediaCtors, Translations } from '@nomercy-entertainment/nomercy-player-core';
import type { MediaSessionMetadata } from '@nomercy-entertainment/nomercy-player-core/plugins/media-session';
import type { IAudioBackend } from '../../adapters/audio-backend/IAudioBackend';
import type { NMMusicPlayer } from '../../index';
import type { MusicPlaylistItem } from '../../types';
import { CastSenderPlugin as BaseCastSenderPlugin, translationsFromGlob } from '@nomercy-entertainment/nomercy-player-core';
import { CastBackend } from './castBackend';

export type { CastSenderEvents, CastSenderOptions } from '@nomercy-entertainment/nomercy-player-core';

interface BackendWrapping {
  _wrapBackend: (wrap: (inner: IAudioBackend) => IAudioBackend) => () => void;
}

/**
 * Music Cast sender — thin override of the kit's shared `CastSenderPlugin`.
 * Specializes only the bits that differ between music and video:
 *   - `'audio/mpeg'` default content type
 *   - `MusicTrackMediaMetadata` builder reading `name` / `artist` /
 *     `album` / `image` (falls back to the deprecated `cover`) from the
 *     music item shape.
 *
 * Translations are auto-discovered from the `./i18n/*.ts` folder. Each file
 * default-exports its language bundle. Each plugin in the chain (kit base,
 * this subclass) ships ONLY its own keys — the kit's plugin registration
 * walks the prototype chain so both bundles end up in the table.
 *
 * Everything else — SDK probe, session lifecycle, RemotePlayer event
 * mirroring, forward* helpers, resume-on-disconnect — lives in the kit.
 */
export class CastSenderPlugin<T extends MusicPlaylistItem = MusicPlaylistItem> extends BaseCastSenderPlugin<NMMusicPlayer<T>, T> {
  static override readonly id: string = 'cast-sender';
  static override readonly description: string = 'Chromecast sender — full media bridge for music';
  static override readonly translations: Translations = translationsFromGlob('./i18n/*.ts');

  private castBackend: CastBackend | null = null;
  private unwrapBackend: (() => void) | null = null;
  private receiverItem: string | undefined;

  override use(): void {
    super.use();
    this.on(CastSenderPlugin, 'cast:media-changed', this.followTrack);
  }

  private readonly followTrack = ({ contentId }: { contentId: string }): void => {
    this.receiverItem = contentId;

    void this.matchTrack(contentId).catch((error) => {
      this.logger.warn('Failed to match receiver track', error);
    });
  };

  private async matchTrack(contentId: string): Promise<void> {
    const queue = this.player.queue();
    const direct = queue.find((item) => item.url === contentId);

    if (direct) {
      this.player._adoptPlayingItem(direct);

      return;
    }

    for (const item of queue) {
      if (!item.url) continue;

      const url = await this.receiverUrl(item.url);

      if (this.receiverItem !== contentId) return;

      if (url === contentId) {
        this.player._adoptPlayingItem(item);

        return;
      }
    }
  }

  /** Music routes playback through a cast backend, so the receiver is the only output. */
  protected override routesPlayback(): boolean {
    return true;
  }

  protected override async attachRemote(remote: CastRemoteSession): Promise<void> {
    const player = this.player as unknown as BackendWrapping; // `_wrapBackend` is @internal on NMMusicPlayer.

    const castBackend = (inner: IAudioBackend): CastBackend => {
      this.castBackend = new CastBackend(inner);

      return this.castBackend;
    };

    this.unwrapBackend = player._wrapBackend(castBackend);
    await this.castBackend?.attach(remote);
  }

  protected override detachRemote(opts: { resume: boolean }): void {
    this.receiverItem = undefined;
    this.castBackend?.detach(opts);
    this.unwrapBackend?.();
    this.castBackend = null;
    this.unwrapBackend = null;
  }

  /** Returns `'audio/mpeg'` as the default content type for music items. */
  protected override defaultContentType(): string {
    return 'audio/mpeg';
  }

  /** Maps now-playing metadata to `MusicTrackMediaMetadata` (or `GenericMediaMetadata` fallback). */
  protected override nowPlayingMetadata(
    meta: MediaSessionMetadata,
    ctors: ChromeCastMediaCtors & { MusicTrackMediaMetadata?: new () => Record<string, unknown> },
  ): unknown {
    const Music = ctors.MusicTrackMediaMetadata ?? ctors.GenericMediaMetadata;
    const out = new Music();

    out['title'] = meta.title ?? '';

    if (meta.artist) {
      out['artist'] = meta.artist;
    }

    if (meta.album) {
      out['albumName'] = meta.album;
    }

    if (meta.artwork?.length) {
      out['images'] = meta.artwork.map((art) => ({ url: art.src }));
    }

    return out;
  }

  /** Builds a `MusicTrackMediaMetadata` (or `GenericMediaMetadata` fallback) from the music item. */
  protected override async buildMetadata(
    item: T,
    ctors: ChromeCastMediaCtors & { MusicTrackMediaMetadata?: new () => Record<string, unknown> },
  ): Promise<unknown> {
    const Music = ctors.MusicTrackMediaMetadata ?? ctors.GenericMediaMetadata;
    const meta = new Music();

    meta['title'] = item.name ?? '';

    if (item.artist) {
      meta['artist'] = item.artist;
    }

    if (item.album) {
      meta['albumName'] = item.album;
    }

    const cover = item.image ?? item.cover;

    if (cover) {
      const coverUrl = (await this.resolveUrl(cover, 'poster')).href;

      meta['images'] = [{ url: coverUrl }];
    }

    return meta;
  }
}

/** Plugin alias for the music {@link CastSenderPlugin}. Pass to `addPlugin(castSenderPlugin)`. */
export const castSenderPlugin = CastSenderPlugin;
