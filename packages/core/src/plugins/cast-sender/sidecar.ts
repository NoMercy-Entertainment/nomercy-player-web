// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * The item's subtitle files in a Cast load. A Cast receiver draws VTT as a
 * text track; other kinds go in `customData` for a receiver that draws them.
 */

import type { SubtitleTrack } from '../../types';

export interface CastSubtitleTracks {
  tracks: Array<Record<string, unknown>>;
  others: Array<{
    id: number;
    language?: string;
    name: string;
    type?: string;
    url: string;
    format: string;
    /** Where the server gives the file in time windows. */
    windows?: string;
  }>;
  /** The load's `activeTrackIds`: the chosen subtitle, when it is a text track. */
  active?: number;
  /** `customData.activeSubtitle`: the chosen subtitle, when it is another kind. */
  activeOther?: number;
}

/** The format a subtitle address names; an address that names none is VTT. */
export function subtitleFormat(url: string): string {
  const path = url.split(/[?#]/u)[0]!.toLowerCase();

  return /\.(ass|ssa|srt|sup|sub)$/u.exec(path)?.[1] ?? 'vtt';
}

/** Write the files into a load: the media's tracks and `customData`, the request's active track. */
export function addSubtitles(
  media: Record<string, unknown>,
  request: Record<string, unknown>,
  customData: object | undefined,
  subtitles: CastSubtitleTracks,
): void {
  if (subtitles.tracks.length > 0) {
    media['tracks'] = subtitles.tracks;
  }

  if (subtitles.active !== undefined) {
    request['activeTrackIds'] = [subtitles.active];
  }

  if (subtitles.others.length === 0) {
    if (customData) {
      media['customData'] = customData;
    }

    return;
  }

  media['customData'] = {
    ...customData,
    subtitles: subtitles.others,
    ...(subtitles.activeOther === undefined
      ? {}
      : { activeSubtitle: subtitles.activeOther }),
  };
}

/** An update of the playing item keeps the files its load carried. */
export function keepSubtitles(
  media: Record<string, unknown>,
  playing: { tracks?: unknown; customData?: unknown },
  customData: object | undefined,
): void {
  if (playing.tracks) {
    media['tracks'] = playing.tracks;
  }

  const before = (playing.customData ?? {}) as Record<string, unknown>;
  const kept = Object.fromEntries(Object.entries(before)
    .filter(([key]) => key === 'subtitles' || key === 'activeSubtitle'));
  const next = {
    ...kept,
    ...customData,
  };

  if (Object.keys(next).length > 0) {
    media['customData'] = next;
  }
}

export async function castSubtitleTracks(
  sidecars: ReadonlyArray<SubtitleTrack>,
  chosenUrl: string | undefined,
  address: (url: string) => Promise<string>,
): Promise<CastSubtitleTracks> {
  const out: CastSubtitleTracks = {
    tracks: [],
    others: [],
  };

  for (const [index, sidecar] of sidecars.entries()) {
    const id = index + 1;
    const format = subtitleFormat(sidecar.url);
    const url = await address(sidecar.url);
    const shared = {
      ...(sidecar.language === undefined
        ? {}
        : { language: sidecar.language }),
      name: sidecar.label,
    };
    const chosen = sidecar.url === chosenUrl;

    if (format === 'vtt') {
      out.tracks.push({
        trackId: id,
        type: 'TEXT',
        subtype: 'SUBTITLES',
        trackContentId: url,
        trackContentType: 'text/vtt',
        ...shared,
      });

      if (chosen) {
        out.active = id;
      }

      continue;
    }

    out.others.push({
      id,
      url,
      format,
      ...shared,
      ...(sidecar.type === undefined
        ? {}
        : { type: sidecar.type }),
      ...(sidecar.windows
        ? { windows: await address(sidecar.windows) }
        : {}),
    });

    if (chosen) {
      out.activeOther = id;
    }
  }

  return out;
}
