// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SidecarTracksInput, VideoPlaylistItem } from '../types';
import { normalizeVideoPlaylistItem } from './normalize-item';

/** The same item with only the sidecar tracks of `input`: nothing of the old file stays. */
export function withSidecarTracks(
  item: VideoPlaylistItem & SidecarTracksInput,
  input: SidecarTracksInput,
): VideoPlaylistItem {
  const {
    subtitles: oldSubtitles,
    chapters: oldChapters,
    chapterFile: oldChapterFile,
    fontManifestUrl: oldManifest,
    fontUrls: oldFontUrls,
    previewSpriteUrl: oldPreviews,
    fonts: oldFonts,
    tracks: oldTracks,
    ...film
  } = item;

  return normalizeVideoPlaylistItem({
    ...film,
    ...input,
  });
}
