// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Built-in playlist-item normalizer — accepts the v1 / NoMercy server wire
 * format and reshapes it to the v2 canonical `VideoPlaylistItem`, per field
 * and idempotently: canonical input passes through untouched. Wired into the
 * kit's queue ingest pipeline via `normalizePlaylistItem`, so consumers hand
 * `setup({ playlist })` the raw server payload — exactly like v1 / JW /
 * video.js — and never reshape items themselves. App-specific concerns go in
 * the `transformPlaylistItem` config callback instead.
 */

import type { BasePlaylistItem } from '@nomercy-entertainment/nomercy-player-core';
import type {
  ChapterRef,
  FontTrackRef,
  SidecarTracksInput,
  VideoPlaylistItem,
  WatchProgress,
} from '../types';
import { chapterTimes, parseDurationSeconds } from '@nomercy-entertainment/nomercy-player-core';
import { withSidecarTracks } from './sidecar-tracks';

export interface LegacyTrackEntry {
  id?: string | number;
  kind?: string;
  file?: string;
  label?: string;
  language?: string;
  lang?: string;
  type?: string;
  /** Where the server gives a subtitle in time windows. */
  windows?: string;
}

interface LegacyChapterEntry {
  imageUrl?: string;
  id?: number;
  startTime?: number;
  start_time?: number;
  end_time?: number;
  title?: string;
}

interface LegacyProgressEntry {
  time?: number;
  date?: string;
  timestampMs?: number;
  timestamp?: number;
  percentage?: number;
}

interface LegacyFontEntry {
  file?: string;
  file_name?: string;
  file_hash?: string;
  file_size?: number;
}

/** The loose wire shape: canonical v2 fields plus every v1 spelling. */
type LooseVideoItem = Omit<VideoPlaylistItem, 'duration' | 'chapters' | 'progress' | 'fonts'> & {
  file?: string;
  duration?: number | string;
  tracks?: LegacyTrackEntry[];
  chapters?: ChapterRef[] | LegacyChapterEntry[];
  progress?: WatchProgress | LegacyProgressEntry | null;
  fonts?: Array<FontTrackRef | LegacyFontEntry>;
};

function normalizeDuration(value: number | string | undefined): number | undefined {
  if (typeof value === 'number')
    return value;

  if (typeof value === 'string')
    return parseDurationSeconds(value);

  return undefined;
}

function chapterStart(entry: ChapterRef | LegacyChapterEntry): number {
  if ('start' in entry)
    return entry.start;

  if (entry.start_time !== undefined)
    return entry.start_time / 1000;

  const beginning = 0;

  return entry.startTime ?? beginning;
}

function normalizeChapters(chapters: LooseVideoItem['chapters'], duration?: number): ChapterRef[] | undefined {
  if (!chapters)
    return undefined;

  const normalized = chapters.map((entry, index) => {
    if ('start' in entry)
      return entry;

    const start = chapterStart(entry);
    const following = chapters[index + 1];
    const boundary = following
      ? chapterStart(following)
      : duration;
    const end = entry.end_time !== undefined
      ? entry.end_time / 1000
      : boundary ?? start;
    const untitled = '';

    return {
      index,
      start,
      end,
      title: entry.title ?? untitled,
      ...(entry.imageUrl !== undefined
        ? { imageUrl: entry.imageUrl }
        : {}),
    };
  });

  return chapterTimes(normalized);
}

function watchDate(timestamp: number, date?: string): string | undefined {
  if (date && Date.parse(date) === timestamp)
    return date;

  const instant = new Date(timestamp);

  return Number.isFinite(instant.getTime())
    ? instant.toISOString()
    : undefined;
}

function normalizeProgress(
  progress: LooseVideoItem['progress'],
  durationSeconds: number | undefined,
): WatchProgress | undefined {
  if (!progress)
    return undefined;

  const timestamp = progress.timestamp ?? progress.timestampMs ?? (progress.date && Date.parse(progress.date));

  if (typeof timestamp !== 'number')
    return undefined;

  const time = progress.time ?? 0;
  const percentage = durationSeconds
    ? Math.min(100, (time / durationSeconds) * 100)
    : 0;

  const result = {
    ...progress,
    timestamp,
    percentage: progress.percentage ?? percentage,
    ...(progress.time === undefined && progress.timestamp === undefined
      ? { time }
      : {}),
  };

  return Object.defineProperties(result, {
    timestampMs: { get: () => result.timestamp },
    date: {
      enumerable: false,
      get: () => watchDate(result.timestamp, progress.date),
    },
  });
}

function normalizeTracks(tracks: LegacyTrackEntry[] | undefined): LegacyTrackEntry[] | undefined {
  if (!tracks)
    return undefined;

  return tracks.map((track): LegacyTrackEntry =>
    track.kind === 'subtitles'
      ? {
          ...track,
          ...(track.language === undefined && track.lang !== undefined
            ? { language: track.lang }
            : {}),
          ...(track.type === undefined && track.label !== undefined
            ? { type: track.label }
            : {}),
        }
      : track);
}

/**
 * Normalize the typed `fonts` field. The wire sends file descriptors
 * (`{ file_name, file_hash, file_size }`); the canonical `FontTrackRef`
 * carries the path in `file`. Canonical entries pass through.
 */
function normalizeFonts(fonts: LooseVideoItem['fonts']): FontTrackRef[] | undefined {
  if (!Array.isArray(fonts) || fonts.length === 0)
    return undefined;

  const mapped = fonts
    .map((entry) => (entry as FontTrackRef).file ?? (entry as LegacyFontEntry).file_name)
    .filter((file): file is string => typeof file === 'string' && file.length > 0)
    .map((file) => ({ file }));

  return mapped.length > 0
    ? mapped
    : undefined;
}

function fontsFromTracks(tracks: LegacyTrackEntry[] | undefined): Array<{ file: string }> | undefined {
  const files = [...new Set(
    tracks
      ?.filter((track) => track.kind === 'fonts' && !!track.file)
      .map((track) => track.file!) ?? [],
  )];

  return files.length > 0
    ? files.map((file) => ({ file }))
    : undefined;
}

/**
 * Normalize one playlist item from the loose v1 / server wire format to the
 * v2 canonical shape. Idempotent — already-canonical fields pass through.
 */
function sidecarFiles(item: LooseVideoItem): LegacyTrackEntry[] | undefined {
  const tracks = normalizeTracks(item.tracks);

  if (!item.chapterFile || tracks?.some((track) => track.kind === 'chapters'))
    return tracks;

  return [...(tracks ?? []), {
    kind: 'chapters',
    file: item.chapterFile,
  }];
}

function fontFiles(item: LooseVideoItem, tracks?: LegacyTrackEntry[]): FontTrackRef[] | undefined {
  const existing = normalizeFonts(item.fonts) ?? fontsFromTracks(tracks);

  if (existing)
    return existing;

  const files = item.fontManifestUrl
    ? [item.fontManifestUrl]
    : [];

  files.push(...(item.fontUrls ?? []));

  return files.length
    ? files.map((file) => ({ file }))
    : undefined;
}

function typeAlias(item: VideoPlaylistItem, key: 'playlist_type' | 'video_type'): PropertyDescriptor {
  return {
    configurable: true,
    enumerable: item[key] !== undefined,
    get: () => item[key],
    set(value: string | undefined) {
      if (value === undefined) {
        delete item[key];
      } else {
        item[key] = value;
      }
    },
  };
}

function itemNames(item: VideoPlaylistItem, tracks?: LegacyTrackEntry[]): VideoPlaylistItem {
  const playlistType = item.playlist_type ?? item.playlistType;
  const videoType = item.video_type ?? item.videoType;
  const files = item.fonts?.map(({ file }) => file);
  const manifest = files?.find((file) => /\.json(?:[?#]|$)/iu.test(file));

  if (playlistType !== undefined) {
    item.playlist_type = playlistType;
  }

  if (videoType !== undefined) {
    item.video_type = videoType;
  }

  return Object.defineProperties(item, {
    playlistType: typeAlias(item, 'playlist_type'),
    videoType: typeAlias(item, 'video_type'),
    withSidecarTracks: { value: (input: SidecarTracksInput) => withSidecarTracks(item, input) },
    durationSeconds: { get: () => item.duration },
    chapterFile: { value: tracks?.find((track) => track.kind === 'chapters')?.file },
    fontManifestUrl: { value: item.fontManifestUrl ?? manifest },
    fontUrls: { value: item.fontUrls ?? files?.filter((file) => file !== manifest) },
  });
}

export function normalizeVideoPlaylistItem(item: BasePlaylistItem): VideoPlaylistItem {
  const loose = item as LooseVideoItem;
  const durationSeconds = normalizeDuration(loose.duration ?? loose.durationSeconds);
  const tracks = sidecarFiles(loose);
  const chapters = normalizeChapters(loose.chapters, durationSeconds);
  const previewSpriteUrl = loose.previewSpriteUrl ??
    tracks?.find((track) => track.kind === 'thumbnails')?.file;
  const fonts = fontFiles(loose, tracks);
  const progress = normalizeProgress(loose.progress, durationSeconds);

  // Normalized fields replace the loose ones even when empty, so drop them from the spread source.
  const url = loose.url ?? loose.file;
  const {
    url: looseUrl,
    duration: looseDuration,
    tracks: looseTracks,
    chapters: looseChapters,
    previewSpriteUrl: loosePreview,
    fonts: looseFonts,
    progress: looseProgress,
    ...rest
  } = loose;

  const normalized: VideoPlaylistItem & { tracks?: LegacyTrackEntry[] } = {
    ...rest,
    ...(url !== undefined
      ? { url }
      : {}),
    ...(durationSeconds !== undefined
      ? { duration: durationSeconds }
      : {}),
    ...(tracks !== undefined
      ? { tracks }
      : {}),
    ...(chapters !== undefined
      ? { chapters }
      : {}),
    ...(previewSpriteUrl !== undefined
      ? { previewSpriteUrl }
      : {}),
    ...(fonts !== undefined
      ? { fonts }
      : {}),
    ...(progress !== undefined
      ? { progress }
      : {}),
  };

  return itemNames(normalized, tracks);
}
