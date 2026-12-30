// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { VTTSubtitlePayload } from '../../adapters/cue-parser/vtt';
import type {
  ActionOptions,
  AudioTrack,
  BasePlaylistItem,
  Chapter,
  CurrentAudioTrackSelection,
  CurrentQualitySelection,
  CurrentSubtitleSelection,
  IPlayer,
  QualityLevel,
  SidecarSubtitleInput,
  SubtitleCue as SubtitleCuePayload,
  SubtitleStyle,
  SubtitleTrack,
} from '../../types';
import type { Cue } from '../cues/cue';
import type { Internals } from '../state';
import type {
  ItemWithDefinedTracks,
  ItemWithSidecarSubtitles,
  ItemWithTracks,
  SidecarTrack,
} from './sidecar-util';
import { isWebVtt, parseVtt, parseVttSubtitles } from '../../adapters/cue-parser/vtt';
import { elementsFor } from '../../adapters/element-factory/dom';
import { defaultIdGenerator } from '../../adapters/id-generator/default';
import { makePlayerErrorEvent, PlayerError, stateError } from '../../errors';
import { failureType } from '../../errors/failure-type';
import { AudioTrackState, QualityState } from '../../types';

import { appendAuthTokenParam } from '../append-auth-token-param';
import { authFetch } from '../auth-fetch';
import { transportOptions } from '../auth-fetch/transport';
import { fillChapterGaps } from '../chapters/fill-gaps';

import { CueTracker } from '../cues/tracker';
import { buildResolvedUrl, joinPrefix } from '../resolved-url';
import { CHAPTER_RESTART_SECONDS } from '../track-methods';

import { hasSubtitlesField, hasTracksField, normalizeLanguage } from './sidecar-util';
import { isSeekValue } from './time';

/**
 * Runtime state for one active sidecar VTT subtitle track.
 *
 * Lives on `PlayerCoreState._sidecarSubtitle`. The `mediaTracksMethods` mixin
 * is the sole writer; the subtitle renderer reads `active` on each cue event.
 * Torn down and replaced whenever the track selection changes or the queue
 * moves to a new item.
 */
export interface SidecarSubtitleContext {
  tracker: CueTracker<VTTSubtitlePayload>;
  active: Set<Cue<VTTSubtitlePayload>>;
  language?: string;
}

/**
 * The media-tracks mixin's slice of player state — composed into
 * `PlayerCoreState`. Declared here, beside the methods that write these track
 * selections, the sidecar subtitle context, and the subtitle style cache.
 */
export interface MediaTracksState {
  /** Currently-selected subtitle index, or null when off. Written by `subtitle(idx)`. */
  _currentSubtitleIdx: number | null;

  /** Currently-selected audio track index, or null when no explicit selection. Written by `audioTrack(idx)`. */
  _currentAudioTrackIdx: number | null;

  /** The audio pick a `reportsAudioTrackApplied` backend has not yet reported as applied. */
  _pendingAudioApply?: {
    index: number;
    /** Kept, because the index names another track once the list changes. */
    language: string | undefined;
    settle: (applied: boolean) => void;
  };

  /** Currently-selected quality index or 'auto'. Written by `quality(idx)`. */
  _currentQualityIdx: number | 'auto';

  /** Monotonic counter bumped on each `_resolveAndEmitChapters` call. Stale chapter fetches bail when epoch differs. */
  _chapterEpoch?: number;

  /** Monotonic counter of `_swapSidecarTracks` calls, so the newest file swap wins. */
  _swapEpoch?: number;

  /** Set from `chapterSource`; replaces both inline chapters and the VTT sidecar fetch. */
  _chapterLoader?: (item: BasePlaylistItem) => Promise<Chapter[]>;

  /** Active sidecar VTT subtitle context. One per player. Torn down on track change or item change. */
  _sidecarSubtitle?: SidecarSubtitleContext;

  /** Bumped by every `_disposeSidecarSubtitle`; a sidecar fetch that finds a newer value is superseded. */
  _sidecarEpoch?: number;

  /** Abort handle of the in-flight sidecar fetch, if any. */
  _sidecarAbort?: AbortController;
  _nativeSubtitle?: {
    element: HTMLMediaElement;
    track: HTMLTrackElement;
    objectUrl?: string;
    abort: AbortController;
    onListenersChanged: (data: { name: string; count: number }) => void;
  };

  /** Active description cue stream, independent of the subtitle one. Cleared on item change. */
  _descriptionSidecar?: SidecarSubtitleContext;
  _descriptionEpoch?: number;
  _descriptionAbort?: AbortController;
  _currentDescriptionId?: string;

  /** Subtitle style patch cache. Seeded on first read; mutated by `subtitleStyle(patch)`. */
  _subtitleStyle?: SubtitleStyle;
}

export { hasTracksField, normalizeLanguage } from './sidecar-util';
export type { ItemWithDefinedTracks, ItemWithTracks, SidecarTrack } from './sidecar-util';

/** A failing source means no chapters; it never fails the load. */
async function loadedChapters(loader: (item: BasePlaylistItem) => Promise<Chapter[]>, item: BasePlaylistItem, self: Internals): Promise<Chapter[]> {
  try {
    return await loader(item);
  } catch (error) {
    self._logger?.warn(`chapters could not be loaded: ${failureType(error)}`);

    return [];
  }
}

// Preserve the array shared by the queue, the chapters event and the getter.
export function chapterTimes(chapters: Chapter[]): Chapter[];
export function chapterTimes(chapters: readonly Chapter[]): readonly Chapter[];

export function chapterTimes(chapters: readonly Chapter[]): readonly Chapter[] {
  const missing = (chapter: Chapter): boolean => chapter.startTime !== chapter.start;

  if (chapters.some((chapter) => missing(chapter) && ('startTime' in chapter || !Object.isExtensible(chapter)))) {
    return chapters.map((chapter) => ({
      ...chapter,
      startTime: chapter.start,
    }));
  }

  for (const chapter of chapters) {
    if (!('startTime' in chapter)) {
      Object.defineProperty(chapter, 'startTime', {
        configurable: true,
        get: () => chapter.start,
      });
    }
  }

  return chapters;
}

async function resolveSidecarFiles(self: Internals, tracks: ReadonlyArray<SidecarTrack>): Promise<SidecarTrack[]> {
  const transformer = self._authConfig?.transformUrl;
  const base = self._baseUrl;

  return Promise.all(
    tracks.map(async (sidecarTrack: SidecarTrack): Promise<SidecarTrack> => {
      if (!sidecarTrack.file)
        return sidecarTrack;

      const transformed = transformer
        ? await transformer(sidecarTrack.file)
        : sidecarTrack.file;

      // baseUrl is a path prefix, as in resolveUrl: new URL(path, base) would drop its path segment.
      const isAbsolute = /^[a-z][a-z\d+\-.]*:/iu.test(transformed);
      const file = base && !isAbsolute
        ? buildResolvedUrl(sidecarTrack.file, joinPrefix(base, transformed)).href
        : buildResolvedUrl(sidecarTrack.file, transformed, base).href;

      return {
        ...sidecarTrack,
        file,
      };
    }),
  );
}

/**
 * Fetch a sidecar VTT chapter file and convert its cues into the kit's
 * `Chapter[]` shape. Network or parse failures resolve to an empty list —
 * chapters are an enhancement; a failed fetch should never prevent playback.
 */
const DEFAULT_CHAPTER_FETCH_TIMEOUT_MS = 5000;

async function fetchChaptersVtt(url: string, self: Internals): Promise<Chapter[]> {
  const ctrl = new AbortController();
  // load() awaits this; an unanswered request must not keep the item from mounting.
  const timer = setTimeout(() => ctrl.abort(), self.options?.chapterFetchTimeoutMs ?? DEFAULT_CHAPTER_FETCH_TIMEOUT_MS);

  try {
    const text = await authFetch<string>({
      url,
      ...(self._authConfig !== undefined
        ? { auth: self._authConfig }
        : {}),
      ...transportOptions(self.options, self._baseUrl),
      liveAuth: () => self._authConfig,
      signal: ctrl.signal,
      responseType: 'text',
    });

    return parseVtt(text).cues.map((cue, index) => ({
      index,
      start: cue.start,
      end: cue.end,
      title: cue.payload,
    }));
  } catch (error) {
    self._logger?.warn(`chapters could not be loaded: ${failureType(error)}`);

    return [];
  } finally {
    clearTimeout(timer);
  }
}

// ──────────────────────────────────────────────────────────────────────────
// Narrow backend interfaces — local to this mixin
// ──────────────────────────────────────────────────────────────────────────

interface _BackendWithSubtitleTracks {
  setSubtitleTrack?: (idx: number | null) => void;
  subtitleTracks?: () => SubtitleTrack[];
}
interface _BackendWithAudioTrack {
  setAudioTrack?: (idx: number) => void;
  /** The backend applies a switch late and reports it via `_audioTrackApplied`; `audioTrack` waits for that. */
  reportsAudioTrackApplied?: true;
}

// How long a pick waits for the backend's report before core gives up on it.
// hls.js reports once the new rendition is buffered, well inside this.
const AUDIO_APPLY_TIMEOUT_MS = 10_000;

// Resolves true when the backend reports `index` as applied, false when a
// newer pick replaces this one or the report never comes.
function _awaitAudioApply(self: Internals, index: number): Promise<boolean> {
  self._pendingAudioApply?.settle(false);

  return new Promise<boolean>((resolve) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const entry = {
      index,
      language: mediaTracksMethods.audioTracks.call(self)[index]?.language,
      settle: (applied: boolean): void => {
        clearTimeout(timer);

        if (self._pendingAudioApply === entry) {
          delete self._pendingAudioApply;
        }

        resolve(applied);
      },
    };

    self._pendingAudioApply = entry;

    timer = setTimeout(() => entry.settle(false), AUDIO_APPLY_TIMEOUT_MS);
  });
}

interface _BackendWithQualityLevels { qualityLevels?: (opts?: { includeUnsupported?: true }) => QualityLevel[] }
interface _BackendWithSetQualityLevel { setQuality?: (idx: number | 'auto') => void }
interface _BackendWithAudioTracks { audioTracks?: () => AudioTrack[] }

// ──────────────────────────────────────────────────────────────────────────
// Sidecar VTT helpers
// ──────────────────────────────────────────────────────────────────────────

/**
 * Find the sidecar subtitle track at a given (sidecar-list-relative) index on
 * the active playlist item. Indexes into the same deduped sidecar list that
 * `subtitles()` appends after the backend tracks, so `subtitle(idx)` and the
 * public track list can never disagree about which file an index means.
 * Returns the minimal info `_startSidecarSubtitle` needs to fetch + parse the
 * VTT; `undefined` when no item is active or the index is out of range.
 */
function _resolveSidecarSubtitle(
  self: Internals,
  sidecarIdx: number,
): {
  url?: string;
  language?: string;
  label?: string;
  type?: string;
} | undefined {
  const track = _dedupedSidecarSubtitles(self)[sidecarIdx];

  if (!track)
    return undefined;

  return {
    url: track.url,
    ...(track.language !== undefined
      ? { language: track.language }
      : {}),
    label: track.label,
    ...(track.type !== undefined
      ? { type: track.type }
      : {}),
  };
}

/** The state slots and event of one sidecar cue stream; subtitles and descriptions each own one. */
interface SidecarChannel {
  event: 'subtitleCue' | 'descriptionCue';
  slot: '_sidecarSubtitle' | '_descriptionSidecar';
  epoch: '_sidecarEpoch' | '_descriptionEpoch';
  abort: '_sidecarAbort' | '_descriptionAbort';
  trackerId: string;
}

const SUBTITLE_CHANNEL: SidecarChannel = {
  event: 'subtitleCue',
  slot: '_sidecarSubtitle',
  epoch: '_sidecarEpoch',
  abort: '_sidecarAbort',
  trackerId: 'subtitle-sidecar',
};

const DESCRIPTION_CHANNEL: SidecarChannel = {
  event: 'descriptionCue',
  slot: '_descriptionSidecar',
  epoch: '_descriptionEpoch',
  abort: '_descriptionAbort',
  trackerId: 'description-sidecar',
};

/** A chosen text file that never arrived: the item plays on and the choice stays. */
function _warnSidecarNotLoaded(
  self: Internals,
  file: { url: string; language: string | undefined },
  cause: unknown,
): void {
  const failure = cause instanceof PlayerError
    ? cause
    : undefined;
  const status = failure?.context?.['httpStatus'];
  const error = new PlayerError({
    code: 'subtitle:sidecar-load-failed',
    severity: 'warning',
    scope: {
      kind: 'cue',
      id: 'vtt',
    },
    message: `subtitle file did not load (${failure?.message ?? 'unknown'}): ${file.url}`,
    cause,
    ...(failure?.reason !== undefined
      ? { reason: failure.reason }
      : {}),
    context: {
      url: file.url,
      language: file.language,
      ...(status !== undefined
        ? { httpStatus: status }
        : {}),
    },
  });

  self.emit('warning', makePlayerErrorEvent(error, 'warning', error.scope));
}

/** A chosen text file that arrived and is not WebVTT: no cues, the item plays on. */
function _warnSidecarUnreadable(self: Internals, url: string, language: string | undefined): void {
  const error = new PlayerError({
    code: 'subtitle:sidecar-parse-failed',
    severity: 'warning',
    scope: {
      kind: 'cue',
      id: 'vtt',
    },
    message: `subtitle file could not be read: ${url}`,
    context: {
      url,
      language,
      parser: 'vtt',
    },
  });

  self.emit('warning', makePlayerErrorEvent(error, 'warning', error.scope));
}

/**
 * Fetch + parse a sidecar VTT and start a `CueTracker` whose `enter` /
 * `exit` events feed the player-level `subtitleCue` channel. Active cue
 * set is mirrored locally so each event carries the full simultaneous
 * cue list (matches the backend's `subtitleCue` shape — every renderer
 * sees one stream regardless of source).
 */
async function _startSidecarSubtitle(
  self: Internals,
  track: { url?: string; language?: string },
  channel: SidecarChannel = SUBTITLE_CHANNEL,
): Promise<void> {
  if (!track.url) return;

  const ctrl = new AbortController();
  const epoch = self[channel.epoch] ?? 0;

  self[channel.abort] = ctrl;
  let raw: string;

  try {
    raw = await authFetch<string>({
      url: track.url,
      ...(self._authConfig !== undefined
        ? { auth: self._authConfig }
        : {}),
      ...transportOptions(self.options, self._baseUrl),
      liveAuth: () => self._authConfig,
      signal: ctrl.signal,
      responseType: 'text',
    });
  } catch (cause) {
    ctrl.abort();

    if ((self[channel.epoch] ?? 0) !== epoch) return;

    _warnSidecarNotLoaded(self, {
      url: track.url,
      language: track.language,
    }, cause);

    self.emit(channel.event, {
      cues: [],
      language: track.language,
    });

    return;
  }

  // Every selection change bumps the epoch, so a superseded fetch bails here.
  if ((self[channel.epoch] ?? 0) !== epoch) return;

  delete self[channel.abort];

  if (!isWebVtt(raw)) {
    _warnSidecarUnreadable(self, track.url, track.language);
  }

  const cueList = parseVttSubtitles(raw);
  const tracker = new CueTracker<VTTSubtitlePayload>(cueList, { trackerId: channel.trackerId });
  const ctx: SidecarSubtitleContext = {
    tracker,
    active: new Set<Cue<VTTSubtitlePayload>>(),
    ...(track.language !== undefined
      ? { language: track.language }
      : {}),
  };

  self[channel.slot] = ctx;

  const emitChange = (): void => {
    const cues: SubtitleCuePayload[] = [...ctx.active].map((cue) => _toSubtitleCue(cue.payload));

    self.emit(channel.event, {
      cues,
      language: ctx.language,
    });
  };

  tracker.on('enter', (cue) => {
    ctx.active.add(cue);
    emitChange();
  });

  tracker.on('exit', (cue) => {
    ctx.active.delete(cue);
    emitChange();
  });

  if (self._firstFrameEmitted) {
    tracker.attach(self, self.time?.());

    return;
  }

  tracker.attach(self);

  // No words before the first picture. A film that opens paused sends no time, so they start here.
  self.once('firstFrame', () => {
    if (self[channel.slot] === ctx && ctx.active.size === 0) {
      tracker.attach(self, self.time?.());
    }
  });
}

/** Re-point `_currentSubtitleIdx` at `activeId` after the `subtitles()` list was rebuilt. */
function _remapSubtitleIdx(self: Internals, activeId: string | undefined): void {
  if (activeId === undefined) return;

  const newIdx = mediaTracksMethods.subtitles.call(self).findIndex((track) => track.id === activeId);

  if (newIdx >= 0) {
    self._currentSubtitleIdx = newIdx;
  }
}

/**
 * Translate a parsed sidecar `VTTSubtitlePayload` into the unified
 * `SubtitleCue` event shape — same fields the backend emits for native
 * tracks. Renderers see a single payload type and never branch on origin.
 */
function _toSubtitleCue(payload: VTTSubtitlePayload): SubtitleCuePayload {
  return {
    text: payload.markup ?? payload.text,
    plainText: payload.text,
    ...(payload.linePosition !== undefined
      ? { line: payload.linePosition }
      : {}),
    align: payload.alignment ?? 'center',
    size: typeof payload.size === 'number'
      ? payload.size
      : 100,
  };
}

/** Default subtitle style. Spread into `_subtitleStyle` on first read. */
export const DEFAULT_SUBTITLE_STYLE: SubtitleStyle = Object.freeze({
  fontSize: 100,
  fontFamily: 'ReithSans, sans-serif',
  textColor: 'white',
  textOpacity: 100,
  backgroundColor: 'black',
  backgroundOpacity: 0,
  edgeStyle: 'textShadow',
  areaColor: 'black',
  windowOpacity: 0,
});

/**
 * Return subtitle tracks reported by the active backend, or an empty list
 * when no backend is mounted or the backend does not expose the surface.
 */
function _backendSubtitleTracks(self: Internals): SubtitleTrack[] {
  const backend = self._peekBackendTyped<_BackendWithSubtitleTracks>();

  if (typeof backend?.subtitleTracks === 'function') {
    try {
      return backend.subtitleTracks() ?? [];
    } catch { return []; }
  }

  return [];
}

/**
 * Return sidecar subtitle tracks declared on the active playlist item.
 * Two shapes are read, typed field first: the canonical `subtitles:
 * [{ url, label, language, ... }]` (already in `SubtitleTrack` form), then
 * the v1/server wire format `tracks: [{ kind: 'subtitles', file, ... }]`.
 * Entries without a URL are dropped. Returns an empty list when no item is
 * active or the item declares no subtitle tracks.
 */
function _sidecarSubtitleTracks(self: Internals): SubtitleTrack[] {
  const rawCur = self.item?.();

  const typedField = (rawCur as { subtitles?: unknown } | undefined | null)?.subtitles;
  const fromTypedField: SubtitleTrack[] = (Array.isArray(typedField)
    ? typedField as Array<Partial<SubtitleTrack>>
    : [])
    .filter((track): track is Partial<SubtitleTrack> & { url: string } =>
      typeof track?.url === 'string' && track.url.length > 0 && track.kind !== 'descriptions')
    .map((track, idx): SubtitleTrack => ({
      id: track.id ?? `subtitle-item-${idx}`,
      ...(track.language !== undefined
        ? { language: track.language }
        : {}),
      label: track.label ?? track.language ?? `Subtitle ${idx + 1}`,
      kind: 'subtitles',
      ...(track.type !== undefined
        ? { type: track.type }
        : {}),
      url: track.url,
      ...(track.forced !== undefined
        ? { forced: track.forced }
        : {}),
      ...(track.format
        ? { format: track.format }
        : {}),
      ...(track.windows === undefined
        ? {}
        : { windows: track.windows }),
      default: track.default ?? false,
    }));

  const cur: ItemWithDefinedTracks | undefined = rawCur && hasTracksField(rawCur)
    ? rawCur
    : undefined;
  const tracks = cur?.tracks ?? [];
  const fromWireTracks = tracks
    .filter((sidecarTrack): sidecarTrack is SidecarTrack & { file: string } =>
      sidecarTrack?.kind === 'subtitles' && typeof sidecarTrack.file === 'string' && sidecarTrack.file.length > 0)
    .map((sidecarTrack, idx): SubtitleTrack => ({
      id: sidecarTrack.id ?? `subtitle-sidecar-${idx}`,
      ...(sidecarTrack.language !== undefined
        ? { language: sidecarTrack.language }
        : {}),
      label: sidecarTrack.label ?? sidecarTrack.language ?? `Subtitle ${idx + 1}`,
      kind: 'subtitles',
      ...(sidecarTrack.type !== undefined
        ? { type: sidecarTrack.type }
        : {}),
      url: sidecarTrack.file,
      ...(sidecarTrack.forced !== undefined
        ? { forced: sidecarTrack.forced }
        : {}),
      ...(sidecarTrack.format
        ? { format: sidecarTrack.format }
        : {}),
      ...(sidecarTrack.windows === undefined
        ? {}
        : { windows: sidecarTrack.windows }),
      default: false,
    }));

  return [...fromTypedField, ...fromWireTracks];
}

/** Description tracks of the active item: the typed `subtitles` field and the wire `tracks`, both kind `descriptions`. */
function _sidecarDescriptionTracks(self: Internals): SubtitleTrack[] {
  const rawCur = self.item?.();
  const typedField = (rawCur as { subtitles?: unknown } | undefined | null)?.subtitles;
  const typed = (Array.isArray(typedField)
    ? typedField as Array<Partial<SubtitleTrack>>
    : [])
    .filter((track): track is Partial<SubtitleTrack> & { url: string } =>
      typeof track?.url === 'string' && track.url.length > 0 && track.kind === 'descriptions');
  const wire = (rawCur && hasTracksField(rawCur)
    ? rawCur.tracks
    : [])
    .filter((track): track is SidecarTrack & { file: string } =>
      track?.kind === 'descriptions' && typeof track.file === 'string' && track.file.length > 0);

  return [
    ...typed.map((track, idx): SubtitleTrack => ({
      id: track.id ?? `description-item-${idx}`,
      ...(track.language !== undefined
        ? { language: track.language }
        : {}),
      label: track.label ?? track.language ?? `Descriptions ${idx + 1}`,
      kind: 'descriptions',
      url: track.url,
      default: false,
    })),
    ...wire.map((track, idx): SubtitleTrack => ({
      id: track.id ?? `description-sidecar-${idx}`,
      ...(track.language !== undefined
        ? { language: track.language }
        : {}),
      label: track.label ?? track.language ?? `Descriptions ${idx + 1}`,
      kind: 'descriptions',
      url: track.file,
      default: false,
    })),
  ];
}

/**
 * Key used to compare tracks across sources. Language codes are normalised
 * to ISO 639-1 before building keys so that ISO 639-2/B ("ger"), 639-2/T
 * ("deu"), and 639-1 ("de") all compare equal.
 */
function _subtitleTrackKey(lang: string | undefined, kind: string | undefined): string {
  return `${normalizeLanguage(lang) ?? ''}:${kind ?? 'subtitles'}`;
}

/**
 * The backend-origin subtitle tracks exactly as `subtitles()` presents them:
 * the backend's tracks filtered to drop any displaced by a same-language +
 * kind sidecar. Shared by `subtitles()` and the `subtitle(idx)` setter so
 * their backend/sidecar boundary can NEVER diverge — the setter used to
 * compare `idx` against the backend's RAW `subtitleTracks().length` while the
 * list used this deduped count, desyncing every index whenever a backend
 * track was displaced (a sidecar VTT sharing language + kind with a
 * manifest-embedded track). One computation, two readers.
 */
function _dedupedBackendSubtitles(self: Internals): SubtitleTrack[] {
  const fromBackend = _backendSubtitleTracks(self).filter((track) =>
    track.url || !/^(?:off|disabled)$/iu.test(track.id));
  const dedupedSidecar = _dedupedSidecarSubtitles(self);
  const sidecarLangKeys = new Set<string>(
    dedupedSidecar.map((track) => _subtitleTrackKey(track.language, track.kind)),
  );

  // A stream track with no language can never match a sidecar, so it
  // would show as an unlabeled "Track N" next to the real ones.
  return fromBackend.filter(
    (track) => !sidecarLangKeys.has(_subtitleTrackKey(track.language, track.kind)) &&
      !(dedupedSidecar.length > 0 && (!track.language || track.language === 'und')),
  );
}

/**
 * Resolve a deduped backend-origin track back to its position in the
 * backend's own RAW `subtitleTracks()` array — the index `setSubtitleTrack`
 * actually expects (it maps to the Nth native text track / HLS rendition,
 * not to any position in the deduped, sidecar-merged list `subtitles()`
 * returns). Matched by `id` first — the stable identity a well-behaved
 * backend preserves across separate `subtitleTracks()` calls — falling back
 * to language + label + url for backends that hand back fresh objects each
 * call. Returns `-1` when no raw entry matches.
 */
function _rawBackendSubtitleIndex(rawTracks: ReadonlyArray<SubtitleTrack>, chosen: SubtitleTrack): number {
  if (chosen.id) {
    const byId = rawTracks.findIndex((track) => track.id === chosen.id);

    if (byId >= 0)
      return byId;
  }

  return rawTracks.findIndex((track) =>
    track.language === chosen.language &&
    track.label === chosen.label &&
    track.url === chosen.url);
}

/**
 * The item-declared subtitle list exactly as `subtitles()` appends it after
 * the backend tracks: URL-deduped only. Two sidecars sharing language + kind
 * but pointing at different files are distinct variants (e.g. `type: 'full'`
 * vs `type: 'sign'`) and both survive — collapsing them by language would
 * silently drop every variant after the first. `subtitle(idx)` resolves
 * sidecar-relative indexes through this same list.
 */
function _dedupedSidecarSubtitles(self: Internals): SubtitleTrack[] {
  const seenUrls = new Set<string>();

  return _sidecarSubtitleTracks(self)
    .filter((track) => {
      if (seenUrls.has(track.url))
        return false;

      seenUrls.add(track.url);

      return true;
    })
    .map((track) => {
      const { ext } = buildResolvedUrl(track.url, track.url);

      return ext
        ? {
            ...track,
            ext,
            format: track.format ?? ext,
          }
        : track;
    });
}

/** The subtitle files of the active item, for a plugin that hands them to another device. */
export function itemSubtitleFiles(player: object): SubtitleTrack[] {
  return _dedupedSidecarSubtitles(player as Internals);
}

/**
 * The raw typed `subtitles` field on an item, unreshaped — the append target
 * for `addSubtitleTrack()` and the removal target for `removeSubtitleTrack()`.
 * Returns `[]` when the item carries no such field yet.
 */
function _itemSidecarSubtitles(item: BasePlaylistItem): SubtitleTrack[] {
  return hasSubtitlesField(item)
    ? item.subtitles
    : [];
}

/**
 * Resolve `id` against the current merged `subtitles()` list and select it
 * through the existing `subtitle(idx)` path — reused by `addSubtitleTrack`'s
 * `default: true` branch so runtime-added tracks go through the same
 * cancellable `beforeSubtitle` cycle as any other selection. No-op when `id`
 * no longer resolves to an index (e.g. a concurrent removal).
 */
function _selectSidecarSubtitleById(self: Internals, id: string): void {
  const idx = mediaTracksMethods.subtitles.call(self).findIndex((track) => track.id === id);

  if (idx >= 0) {
    void self.subtitle(idx);
  }
}

function _nativeSubtitleFormat(track: { url?: string; type?: string }): 'vtt' | 'srt' | undefined {
  const format = track.url?.match(/\.(vtt|srt)(?:[?#]|$)/iu)?.[1]?.toLowerCase() ?? track.type?.toLowerCase();

  if (format === 'vtt' || format === 'text/vtt')
    return 'vtt';

  if (format === 'srt' || format === 'text/srt' || format === 'application/x-subrip')
    return 'srt';

  return undefined;
}

function _srtToVtt(source: string): string {
  return `WEBVTT\n\n${source.replace(/^\uFEFF/u, '').replace(/\r\n?/gu, '\n')
    .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/gu, '$1.$2')}`;
}

async function _startNativeSubtitle(self: Internals, track: {
  url?: string;
  language?: string;
  label?: string;
  type?: string;
}): Promise<void> {
  const element = self.videoElement;
  const format = _nativeSubtitleFormat(track);

  if (!element || !track.url || !format) return;

  const native: NonNullable<Internals['_nativeSubtitle']> = {
    element,
    track: elementsFor(self.options).create('track'),
    abort: new AbortController(),
    onListenersChanged: (_data: { name: string; count: number }): void => {},
  };

  const update = async (): Promise<void> => {
    if (self._nativeSubtitle !== native) return;

    if (self.hasListeners('subtitleCue')) {
      native.track.remove();
      const active = self._sidecarSubtitle;

      if (active) {
        self.emit('subtitleCue', {
          cues: [...active.active].map((cue) => _toSubtitleCue(cue.payload)),
          language: active.language,
        });
      }

      return;
    }

    if (native.track.parentNode === element) return;

    if (format === 'vtt') {
      const resolved = await self.resolveUrl(track.url!, 'subtitle');

      if (self._nativeSubtitle !== native || self.hasListeners('subtitleCue')) return;

      native.track.src = appendAuthTokenParam(resolved.href, self._mediaAuthorization(resolved.href));
    } else {
      if (!native.objectUrl) {
        const raw = await authFetch<string>({
          url: track.url!,
          ...(self._authConfig !== undefined
            ? { auth: self._authConfig }
            : {}),
          ...transportOptions(self.options, self._baseUrl),
          liveAuth: () => self._authConfig,
          signal: native.abort.signal,
          responseType: 'text',
        });

        if (self._nativeSubtitle !== native || self.hasListeners('subtitleCue')) return;

        native.objectUrl = URL.createObjectURL(new Blob([_srtToVtt(raw)], { type: 'text/vtt' }));
      }

      native.track.src = native.objectUrl;
    }

    native.track.kind = 'subtitles';
    native.track.label = track.label ?? track.language ?? 'Subtitles';

    if (track.language) {
      native.track.srclang = track.language;
    }

    if (self._nativeSubtitle !== native || self.hasListeners('subtitleCue')) return;

    element.appendChild(native.track);
    native.track.track.mode = 'showing';
  };

  native.onListenersChanged = (data): void => {
    if (data.name === 'subtitleCue') {
      void update().catch(() => {});
    }
  };

  self._nativeSubtitle = native;
  self.on('listeners-changed', native.onListenersChanged);

  try {
    await update();
  } catch { /* A failed native load must not prevent track selection. */ }
}

// ──────────────────────────────────────────────────────────────────────────
// Mixin: media tracks — subtitles / audio tracks / quality levels / chapters.
// Reads delegate to the active backend (when present); no-ops when the
// backend doesn't expose the surface (audio-only / pre-load). Setters emit
// the corresponding `subtitle` / `audioTrack` event so plugins (libass,
// playlist UI, etc.) can react regardless of backend support.
// ──────────────────────────────────────────────────────────────────────────

export const mediaTracksMethods = {
  /**
   * Tear down the active sidecar subtitle tracker (if any) and clear the
   * `_sidecarSubtitle` slot. Called on `subtitle(null)` or when
   * switching tracks so the prior cue stream stops emitting.
   */
  _disposeSidecarSubtitle(this: Internals): void {
    this._sidecarEpoch = (this._sidecarEpoch ?? 0) + 1;
    this._sidecarAbort?.abort();
    delete this._sidecarAbort;
    const native = this._nativeSubtitle;

    if (native) {
      delete this._nativeSubtitle;
      native.abort.abort();
      this.off('listeners-changed', native.onListenersChanged);
      native.track.remove();

      if (native.objectUrl) {
        URL.revokeObjectURL(native.objectUrl);
      }
    }

    const ctx = this._sidecarSubtitle;

    if (!ctx) return;

    try {
      ctx.tracker.dispose();
    } catch { /* defensive */ }

    delete this._sidecarSubtitle;
  },

  /** Stop the description cue stream and forget the selection. Runs on item change. */
  _disposeDescriptionSidecar(this: Internals): void {
    this._descriptionEpoch = (this._descriptionEpoch ?? 0) + 1;
    this._descriptionAbort?.abort();
    delete this._descriptionAbort;
    delete this._currentDescriptionId;

    const ctx = this._descriptionSidecar;

    if (!ctx) return;

    try {
      ctx.tracker.dispose();
    } catch { /* defensive */ }

    delete this._descriptionSidecar;
  },

  /** The `kind: 'descriptions'` tracks of the active item. `subtitles()` never lists them. */
  descriptionTracks(this: Internals): ReadonlyArray<SubtitleTrack> {
    return _sidecarDescriptionTracks(this);
  },

  /** The selected description track, or `null` when none is active. */
  descriptionTrack(this: Internals): SubtitleTrack | null {
    const id = this._currentDescriptionId;

    return id === undefined
      ? null
      : _sidecarDescriptionTracks(this).find((track) => track.id === id) ?? null;
  },

  /** Select a description track by id (`null` = off); cues arrive on `descriptionCue`. Unknown id is a no-op. */
  async setDescriptionTrack(this: Internals, id: string | null): Promise<void> {
    const target = id === null
      ? undefined
      : _sidecarDescriptionTracks(this).find((track) => track.id === id);

    if (id !== null && !target) return;

    this._disposeDescriptionSidecar();

    if (!target) {
      this.emit('descriptionCue', {
        cues: [],
        language: undefined,
      });

      return;
    }

    this._currentDescriptionId = target.id;
    await _startSidecarSubtitle(this, target, DESCRIPTION_CHANNEL);
  },

  /**
   * Resolve every relative sidecar track URL on an item against the
   * configured `baseUrl` and `auth.transformUrl`. Items pass through
   * unchanged when they carry no tracks.
   *
   * Also populates `chapters` from a sidecar `tracks: [{ kind: 'chapters',
   * file }]` VTT when the item didn't ship inline chapters — handy for
   * playlists that store chapter data alongside subtitles instead of
   * inlining the markers.
   */
  async resolveItemTrackUrls<T extends BasePlaylistItem>(this: Internals, item: T): Promise<T> {
    const loader = this._chapterLoader;

    if (!hasTracksField(item)) {
      return loader
        ? {
            ...item,
            chapters: await loadedChapters(loader, item, this),
          }
        : item;
    }

    const resolved = await resolveSidecarFiles(this, item.tracks);
    const withTracks: T & ItemWithTracks = {
      ...item,
      tracks: resolved,
    };

    if (loader) {
      return {
        ...withTracks,
        chapters: await loadedChapters(loader, withTracks, this),
      };
    }

    const existingChapters = withTracks.chapters;

    if (!Array.isArray(existingChapters) || existingChapters.length === 0) {
      const chapterTrack = resolved.find((sidecarTrack: SidecarTrack) => sidecarTrack.kind === 'chapters' && sidecarTrack.file);

      if (chapterTrack?.file) {
        const chapters = await fetchChaptersVtt(chapterTrack.file, this);

        if (chapters.length > 0) {
          return {
            ...withTracks,
            chapters,
          };
        }
      }
    }

    return withTracks;
  },

  /**
   * Resolve chapters for the given item (fetching sidecar VTT when needed),
   * run the result through the malformed-chapter safety net
   * (`_applyChapterGapFill`), write the normalized chapters back onto the
   * queue entry, and emit `chapters`. Guarded by a monotonic `_chapterEpoch`
   * so a slow fetch for the previous cursor change can't overwrite the
   * active item's chapters when it finally lands.
   */
  async _resolveAndEmitChapters(this: Internals, itemId: string | number | undefined): Promise<void> {
    const epoch = (this._chapterEpoch ?? 0) + 1;

    this._chapterEpoch = epoch;
    const isLatest = (): boolean => this._chapterEpoch === epoch;

    if (itemId === undefined) return;

    const foundItem = this._queueList.get().find((queued) => queued.id === itemId);

    if (!foundItem) return;

    const item = foundItem as ItemWithTracks;

    if (!this._chapterLoader && Array.isArray(item.chapters) && item.chapters.length > 0) {
      this._applyChapterGapFill(itemId, item.chapters, { alwaysEmit: true });

      return;
    }

    const resolved = await this.resolveItemTrackUrls(item);

    if (!isLatest()) return;

    const chapters = resolved.chapters ?? [];

    if (!this._chapterLoader && chapters.length === 0) return;

    // Re-read the item fresh rather than writing back the snapshot this
    // function started with — another writer (e.g. `addSubtitleTrack`)
    // may have mutated the queue entry while this fetch was in flight.
    // Writing only `tracks` and `chapters` avoids clobbering that change.
    // `chapters()` reads the queue entry, so the list the event announces is
    // written here even when the gap fill below changes nothing.
    const latestItem = this._queueList.get().find((queued) => queued.id === itemId) as ItemWithTracks | undefined;

    if (!latestItem) return;

    const merged: BasePlaylistItem & ItemWithTracks = {
      ...latestItem,
      ...(resolved.tracks !== undefined
        ? { tracks: resolved.tracks }
        : {}),
      chapters,
    };

    this._queueList.replaceItem(merged);

    this._applyChapterGapFill(itemId, chapters, { alwaysEmit: true });
  },

  /** @internal */
  async _swapSidecarTracks(this: Internals, item: BasePlaylistItem): Promise<boolean> {
    const swap = (this._swapEpoch ?? 0) + 1;

    this._swapEpoch = swap;
    const resolved: ItemWithTracks = await this.resolveItemTrackUrls(item);

    if (this._swapEpoch !== swap || this.item()?.id !== item.id)
      return false;

    // The new files win over a chapter load still running for the old ones.
    this._chapterEpoch = (this._chapterEpoch ?? 0) + 1;

    const subtitle = mediaTracksMethods.subtitle.call(this);
    const chosen = subtitle && 'track' in subtitle
      ? subtitle.track
      : undefined;
    const description = mediaTracksMethods.descriptionTrack.call(this);

    // An index of the old list means nothing in the new one.
    this._disposeSidecarSubtitle();
    this._currentSubtitleIdx = null;
    this._queueList.replaceItem(resolved);
    this.emit('subtitles', { tracks: this.subtitles() });
    this._restoreSubtitle?.(chosen);

    if (description) {
      const language = normalizeLanguage(description.language);
      const same = _sidecarDescriptionTracks(this).find((track) =>
        normalizeLanguage(track.language) === language);

      void mediaTracksMethods.setDescriptionTrack.call(this, same?.id ?? null);
    }

    this._applyChapterGapFill(item.id, resolved.chapters ?? [], { alwaysEmit: true });

    return true;
  },

  /**
   * The single seam every chapter ingest path (inline item chapters,
   * sidecar VTT, a runtime `chapters` write) and every consumer
   * (`chapters()`, `chapter()`, `nextChapter()`, `seekToChapter()`, the
   * `chapters` event, desktop-ui progress markers) funnels through. Runs
   * `fillChapterGaps` against the player's live `duration()`, writes the
   * result back onto the matching queue entry, and emits `chapters`.
   *
   * `opts.alwaysEmit: true` — emit whenever a non-empty list resolves,
   * matching the "chapters just became available" contract used by
   * `_resolveAndEmitChapters` on cursor change and sidecar fetch.
   *
   * `opts.alwaysEmit: false` — only write back + emit when gap-filling
   * actually changed the list. Used by the `duration`-change re-application
   * (`lifecycle.ts`) — chapters may already have been emitted once with the
   * pre-duration raw list, so a duration tick that changes nothing must not
   * spam a duplicate event.
   */
  _applyChapterGapFill(this: Internals, itemId: string | number, chapters: ReadonlyArray<Chapter>, opts: { alwaysEmit: boolean }): void {
    const result = fillChapterGaps(chapters, this.duration(), () =>
      this.t('core.chapters.untitled'));

    if (result.changed) {
      const latestItem = this._queueList.get().find((queued) => queued.id === itemId) as ItemWithTracks | undefined;

      if (latestItem) {
        const merged: BasePlaylistItem & ItemWithTracks = {
          ...latestItem,
          chapters: [...result.chapters],
        };

        this._queueList.replaceItem(merged);
      }
    }

    if (opts.alwaysEmit || result.changed) {
      this.emit('chapters', { chapters: chapterTimes(result.chapters) });
    }
  },

  /**
   * The full subtitle track list — backend-managed tracks first, sidecar
   * VTT tracks appended after. Consumers render one flat list and use the
   * returned index with `subtitle(idx)` regardless of origin.
   *
   * Backend-managed tracks come from HLS-in-manifest text tracks (via the
   * active backend's `subtitleTracks()`). Sidecar tracks come from the
   * active playlist item — the typed `subtitles: [{ url, label, ... }]`
   * field first, then the v1/server wire format
   * `tracks: [{ kind: 'subtitles', file, ... }]`. Sidecar entries with no
   * URL are dropped — they couldn't load anyway.
   *
   * De-duplication: when a backend track and a sidecar track share the same
   * language + kind, the sidecar (consumer-supplied) wins. The backend entry
   * is dropped and the sidecar takes its natural position in the trailing
   * sidecar block. This means a deduped backend track's position in THIS
   * list is not necessarily its position in the backend's own raw
   * `subtitleTracks()` array — `subtitle(idx)` resolves through
   * `_dedupedBackendSubtitles()` (the exact same computation this method
   * uses) and remaps a backend-origin pick back to its raw backend index
   * before calling `setSubtitleTrack`.
   *
   * Returns an empty list before a backend is mounted or when no item is
   * active.
   */
  subtitles(this: Internals): ReadonlyArray<SubtitleTrack> {
    return [..._dedupedBackendSubtitles(this), ..._dedupedSidecarSubtitles(this)];
  },

  /**
   * Read or write the active subtitle track.
   *
   * `subtitle()` — returns `{ index, track }` for the currently-selected
   * subtitle track, or `null` when subtitles are off.
   *
   * `subtitle(idx)` — dispatches `beforeSubtitle` with the requested index.
   * A listener may `preventDefault()` to cancel, in which case
   * `subtitlePrevented` fires and the selection is unchanged. Otherwise
   * selects the subtitle track at `idx` (pass `null`, or a negative number,
   * to disable subtitles) and fires the `subtitle` event with
   * `{ track: idx | null }`. Returns a `Promise<void>` so callers can await
   * the full cancellable cycle.
   */
  subtitle(this: Internals, idx?: number | null, origin: 'manual' | 'automatic' = 'manual'):
    CurrentSubtitleSelection | null | Promise<void> {
    if (idx === undefined) {
      const storedIdx = this._currentSubtitleIdx;

      if (storedIdx === null)
        return null;

      const trackList = mediaTracksMethods.subtitles.call(this);
      const track = trackList[storedIdx];

      if (!track)
        return null;

      return {
        index: storedIdx,
        track,
      };
    }

    return (async () => {
      const result = await this._dispatchBefore<{ track: number | null }>('beforeSubtitle', { track: idx });

      if (result.prevented) {
        this.emit('subtitlePrevented', {
          reason: result.reason ?? 'listener-prevented',
          cause: result.cause,
        });

        return;
      }

      const targetIdx = result.data.track;

      this._offered?.viewer?.pickSubtitle(targetIdx);

      // A file that is in, or on its way, is not fetched again; a failed one is.
      const isStillOn = targetIdx !== null &&
        targetIdx === this._currentSubtitleIdx &&
        (this._sidecarSubtitle !== undefined || this._sidecarAbort?.signal.aborted === false);

      if (isStillOn) {
        this.emit('subtitle', {
          track: targetIdx,
          origin,
        });

        return;
      }

      // Tear down any in-flight sidecar tracker first; switching tracks
      // (or to null) must release the prior cue stream so it doesn't
      // keep emitting active cues from the old track.
      this._disposeSidecarSubtitle();

      const backend = this._peekBackendTyped<_BackendWithSubtitleTracks>();

      // "Off" — clear backend selection AND emit an empty cue list so
      // renderers wipe their overlays.
      if (targetIdx === null || targetIdx < 0) {
        this._currentSubtitleIdx = null;
        backend?.setSubtitleTrack?.(null);

        this.emit('subtitle', {
          track: null,
          origin,
        });

        this.emit('subtitleCue', {
          cues: [],
          language: undefined,
        });

        return;
      }

      // Resolve against the SAME deduped backend block `subtitles()`
      // builds — never the backend's raw track count — so this boundary
      // can never desync from the list the caller picked `targetIdx` from.
      const dedupedBackend = _dedupedBackendSubtitles(this);

      // Backend-managed: index falls within the deduped backend block.
      // The list position is NOT the backend's own index once any track
      // was displaced, so map `chosen` back to its position in the raw
      // `subtitleTracks()` array (by id, falling back to language + label
      // + url) before calling `setSubtitleTrack`. Backend will emit
      // `subtitleCue` itself via its cuechange hook.
      if (targetIdx < dedupedBackend.length) {
        const chosen = dedupedBackend[targetIdx]!;
        const rawIdx = _rawBackendSubtitleIndex(_backendSubtitleTracks(this), chosen);

        this._currentSubtitleIdx = targetIdx;

        backend?.setSubtitleTrack?.(rawIdx >= 0
          ? rawIdx
          : targetIdx);

        this.emit('subtitle', {
          track: targetIdx,
          origin,
        });

        return;
      }

      // Sidecar VTT: index past the deduped backend block points into the
      // item-declared list (`subtitles: [...]` / wire `tracks: [...]`).
      // Disable any backend track first so the two streams don't both
      // fire `subtitleCue`.
      this._currentSubtitleIdx = targetIdx;
      backend?.setSubtitleTrack?.(null);
      const sidecar = _resolveSidecarSubtitle(this, targetIdx - dedupedBackend.length);

      this.emit('subtitle', {
        track: targetIdx,
        origin,
      });

      // ASS and SSA use the renderer's authenticated fetch. Sending them to
      // the plain-text cue tracker as well duplicates downloads on selection.
      const styled = /\.(?:ass|ssa)(?:[?#]|$)/iu.test(sidecar?.url ?? '') ||
        /^(?:(?:text|application)\/(?:x-)?)?(?:ass|ssa)$/iu.test(sidecar?.type ?? '');

      if (!sidecar?.url || styled) {
        this.emit('subtitleCue', {
          cues: [],
          language: undefined,
        });

        return;
      }

      void _startSidecarSubtitle(this, sidecar);
      await _startNativeSubtitle(this, sidecar);
    })();
  },

  /**
   * Read or write the subtitle style. Settings menus and overlay plugins
   * talk through this one surface so they never have to maintain their own
   * ad-hoc cache.
   *
   * Reading: `player.subtitleStyle()` → full current style.
   * Writing: `player.subtitleStyle({ fontSize: 120 })` merges the patch
   * onto the active style and emits `subtitleStyle` with the merged result
   * so subscribers (overlay renderer, settings menu subtext, etc.) react.
   */
  subtitleStyle(this: Internals, patch?: Partial<SubtitleStyle>): SubtitleStyle | void {
    // Lazily seed defaults the first time this is read so menus pre-populate
    // with sensible values without the consumer wiring an init step.
    if (!this._subtitleStyle) {
      this._subtitleStyle = { ...DEFAULT_SUBTITLE_STYLE };
    }

    if (patch === undefined)
      return { ...this._subtitleStyle };

    this._subtitleStyle = {
      ...this._subtitleStyle,
      ...patch,
    };

    this.emit('subtitleStyle', { ...this._subtitleStyle });

    return undefined;
  },

  /**
   * Inject a sidecar subtitle track into the CURRENTLY-PLAYING item at
   * runtime — no reload. The very next `subtitles()` call (and the
   * `'subtitles'` event fired here) include it.
   *
   * Idempotent: a track already present at the same `url` + normalised
   * `language` is returned unchanged instead of duplicated. Pass
   * `default: true` to select it immediately through the same cancellable
   * `beforeSubtitle` path as `subtitle(idx)`.
   *
   * Video-only surface — sidecar subtitles have no meaning on an audio
   * backend, so `NMMusicPlayer` does not declare this method even though
   * the kit composes it onto both prototypes.
   *
   * @throws {StateError} `core:media-tracks/no-active-item` when no item is loaded.
   */
  addSubtitleTrack(this: Internals, input: SidecarSubtitleInput, _opts?: ActionOptions): SubtitleTrack {
    const currentItem = this.item?.();

    if (!currentItem) {
      throw stateError('core:media-tracks/no-active-item', 'addSubtitleTrack() called with no active item.');
    }

    const wantedLanguage = normalizeLanguage(input.language);
    const existing = mediaTracksMethods.subtitles.call(this).find((track) =>
      track.url === input.url && normalizeLanguage(track.language) === wantedLanguage);

    if (existing) {
      if (input.default) {
        _selectSidecarSubtitleById(this, existing.id);
      }

      return existing;
    }

    const track: SubtitleTrack = {
      id: `subtitle-runtime-${(this.options?.idGenerator ?? defaultIdGenerator).next()}`,
      language: input.language,
      label: input.label ?? input.language,
      kind: 'subtitles',
      ...(input.type !== undefined
        ? { type: input.type }
        : {}),
      url: input.url,
      default: input.default ?? false,
    };

    const updatedItem: BasePlaylistItem & ItemWithSidecarSubtitles = {
      ...currentItem,
      subtitles: [..._itemSidecarSubtitles(currentItem), track],
    };
    const activeId = this._currentSubtitleIdx === null
      ? undefined
      : mediaTracksMethods.subtitles.call(this)[this._currentSubtitleIdx]?.id;

    this._queueList.replaceItem(updatedItem);
    _remapSubtitleIdx(this, activeId);

    this.emit('subtitles', { tracks: mediaTracksMethods.subtitles.call(this) });

    if (track.default) {
      _selectSidecarSubtitleById(this, track.id);
    }

    return track;
  },

  /**
   * Remove a sidecar subtitle track previously added via
   * `addSubtitleTrack()` (or declared on the item's typed `subtitles`
   * field) by id. No-op when `id` is not found there — backend-managed
   * (HLS-manifest) tracks are out of scope, they have no sidecar entry to
   * remove. Emits `'subtitles'` with the refreshed list on removal. If the
   * removed track was the active selection, subtitles are turned off via
   * the same `subtitle(null)` path `subtitle()` already exposes.
   */
  removeSubtitleTrack(this: Internals, id: string, _opts?: ActionOptions): void {
    const currentItem = this.item?.();

    if (!currentItem) return;

    const existingField = _itemSidecarSubtitles(currentItem);
    const remaining = existingField.filter((track) => track.id !== id);

    if (remaining.length === existingField.length) return;

    const tracksBefore = mediaTracksMethods.subtitles.call(this);
    const activeIdx = this._currentSubtitleIdx;
    const wasActive = activeIdx !== null && tracksBefore[activeIdx]?.id === id;

    const updatedItem: BasePlaylistItem & ItemWithSidecarSubtitles = {
      ...currentItem,
      subtitles: remaining,
    };

    this._queueList.replaceItem(updatedItem);

    if (!wasActive) {
      _remapSubtitleIdx(this, activeIdx === null
        ? undefined
        : tracksBefore[activeIdx]?.id);
    }

    this.emit('subtitles', { tracks: mediaTracksMethods.subtitles.call(this) });

    if (wasActive) {
      void this.subtitle(null);
    }
  },

  /**
   * The active backend's audio tracks. Returns an empty list when no
   * backend is mounted or the backend doesn't expose multi-track audio
   * (audio-only, single-track sources). Use the returned indexes with
   * `audioTrack(idx)`.
   */
  audioTracks(this: Internals): ReadonlyArray<AudioTrack> {
    const backend = this._peekBackendTyped<_BackendWithAudioTracks>();

    if (typeof backend?.audioTracks === 'function') {
      try {
        return backend.audioTracks() ?? [];
      } catch { return []; }
    }

    return [];
  },

  /**
   * Read or write the active audio track.
   *
   * `audioTrack()` — returns `{ index, track }` for the currently-selected
   * audio track. Reads the file's default until a track is picked, or
   * `null` when no track is available.
   *
   * `audioTrack(idx)` — dispatches `beforeAudioTrack` with the requested
   * index. A listener may `preventDefault()` to cancel, in which case
   * `audioTrackPrevented` fires and the selection is unchanged. Otherwise
   * selects the audio track at `idx` and fires the `audioTrack` event with
   * `{ id: idx }`. Returns a `Promise<void>` so callers can await the full
   * cancellable cycle.
   */
  audioTrack(this: Internals, idx?: number, origin: 'manual' | 'automatic' = 'manual'):
    CurrentAudioTrackSelection | null | Promise<void> {
    if (idx === undefined) {
      // Asking for the list would build the engine, and before that nothing plays.
      if (this._hasBackend?.() === false)
        return null;

      const trackList = mediaTracksMethods.audioTracks.call(this);
      const index = this._currentAudioTrackIdx ?? Math.max(
        0,
        trackList.findIndex((track) => track.default === true),
      );
      const track = trackList[index];

      if (!track)
        return null;

      return {
        index,
        track,
      };
    }

    return (async () => {
      const result = await this._dispatchBefore<{ id: number }>('beforeAudioTrack', { id: idx });

      if (result.prevented) {
        this.emit('audioTrackPrevented', {
          reason: result.reason ?? 'listener-prevented',
          cause: result.cause,
        });

        return;
      }

      const targetIdx = result.data.id;

      this._offered?.viewer?.pickSound(targetIdx);

      this._currentAudioTrackIdx = targetIdx;

      // Keep the audio-track-state token in sync so audioTrackState() always
      // reflects that a manual selection is active.
      this._audioTrackState = AudioTrackState.MANUAL;
      this.emit('audioTrackState', { state: this._audioTrackState });

      const backend = this._peekBackendTyped<_BackendWithAudioTrack>();

      if (typeof backend?.setAudioTrack !== 'function') {
        this.emit('audioTrack', {
          id: targetIdx,
          origin,
        });

        return;
      }

      // Listen before the call: a backend may report the switch from inside it.
      const applied = backend.reportsAudioTrackApplied === true
        ? _awaitAudioApply(this, targetIdx)
        : undefined;

      backend.setAudioTrack(targetIdx);

      // A switch the backend never applied is not announced (as on KMP).
      if (applied && !await applied) return;

      this.emit('audioTrack', {
        id: targetIdx,
        origin,
      });
    })();
  },

  /** The backend bridge reports that audio track `index` is applied; only the pending pick for it is released. */
  _audioTrackApplied(this: Internals, index: number): void {
    const pending = this._pendingAudioApply;

    if (pending?.index === index) {
      pending.settle(true);
    }
  },

  /**
   * Advance to the next audio track, wrapping from the last track back to
   * the first. No-op when the backend exposes fewer than one audio track.
   */
  cycleAudioTracks(this: Internals): void {
    // Routed through the public `IPlayer` surface (not `mediaTracksMethods`
    // directly) so a consumer override of `audioTracks`/`audioTrack` — e.g. a
    // backend-specific subclass or a test double — is honoured, same as any
    // other public API caller would see.
    const self = this as unknown as IPlayer;
    let list: ReadonlyArray<AudioTrack> = [];

    try {
      list = self.audioTracks();
    } catch { /* tracks API not implemented yet — treat as empty */ }

    if (!list || list.length === 0) return;

    let current = -1;

    try {
      const sel = self.audioTrack() as CurrentAudioTrackSelection | null;

      if (sel != null && typeof sel.index === 'number' && sel.index >= 0) {
        current = sel.index;
      }
    } catch { /* state unavailable — start from 0 */ }

    const next = current >= list.length - 1
      ? 0
      : current + 1;

    void self.audioTrack(next);
  },

  /**
   * The active backend's quality levels. Returns an empty list for
   * single-rendition sources (no ABR) or when no backend is mounted.
   *
   * `opts.includeUnsupported: true` returns every level the manifest
   * declares, with each entry's `supported` flag set by the codec capability
   * probe. The default filters to supported levels only so consumers don't
   * have to.
   */
  qualityLevels(this: Internals, opts?: { includeUnsupported?: true }): ReadonlyArray<QualityLevel> {
    const backend = this._peekBackendTyped<_BackendWithQualityLevels>();

    if (typeof backend?.qualityLevels === 'function') {
      try {
        return backend.qualityLevels(opts) ?? [];
      } catch { return []; }
    }

    return [];
  },

  /**
   * Read or write the active quality level.
   *
   * `quality()` — returns `{ index, track }` for the currently-selected
   * quality level, or `'auto'` when adaptive bitrate selection is active.
   *
   * `quality(idx)` — lock to a specific quality level. Pass
   * `'auto'` to restore adaptive selection.
   */
  quality(this: Internals, idx?: number | 'auto'): CurrentQualitySelection | 'auto' | void {
    if (idx === undefined) {
      const storedIdx = this._currentQualityIdx;

      if (storedIdx === 'auto')
        return 'auto';

      const levelList = mediaTracksMethods.qualityLevels.call(this);
      const track = levelList.find((level) => level.index === storedIdx);

      if (!track)
        return 'auto';

      return {
        index: storedIdx,
        track,
      };
    }

    this._currentQualityIdx = idx;

    // Keep the quality-state token in sync so qualityMode() always reflects
    // whether manual or auto selection is active.
    this._qualityState = idx === 'auto'
      ? QualityState.AUTO
      : QualityState.MANUAL;

    this.emit('qualityState', { state: this._qualityState });

    const backend = this._peekBackendTyped<_BackendWithSetQualityLevel>();

    if (typeof backend?.setQuality === 'function') {
      backend.setQuality(idx);
    }
    // No HLS variants on audio backend — no-op.
  },

  /**
   * Chapters for the active playlist item. Items carry inline `chapters` once
   * the kit resolves the sidecar VTT (during `load()` or on cursor change).
   * Returns `[]` until the async fetch settles — subscribe to the `chapters`
   * event for the ready signal.
   */
  chapters(this: Internals): ReadonlyArray<Chapter> {
    const current = this.item?.() as { chapters?: ReadonlyArray<Chapter> } | undefined | null;

    return Array.isArray(current?.chapters)
      ? chapterTimes(current.chapters)
      : [];
  },

  /**
   * Seek to the start of the chapter at `idx`. Out-of-range indexes no-op.
   * Emits `chapter` with the resolved index and title after the seek is
   * dispatched. The underlying `time` call is fire-and-forget — its
   * `seeked` event fires on the correct path regardless of any wired
   * `beforeSeek` handler.
   */
  seekToChapter(this: Internals, idx: number, opts?: ActionOptions): void {
    const list = this.chapters();
    const chapter = list[idx];

    if (!chapter || !isSeekValue(chapter.start)) return;

    const ret = this.time(chapter.start, opts);

    if (ret instanceof Promise) {
      void ret;
    }

    this.emit('chapter', {
      index: idx,
      title: chapter.title,
    });
  },

  /**
   * Seek to the chapter immediately after the current playback time. No-op
   * when the chapter list is empty or playback is already in/after the last
   * chapter.
   */
  nextChapter(this: Internals, opts?: ActionOptions): void {
    const list = this.chapters();

    if (list.length === 0) return;

    const currentTime = this._internalCurrentTime;
    const nextIdx = list.findIndex((chapter) => chapter.start > currentTime);

    if (nextIdx < 0) return;

    this.seekToChapter(nextIdx, opts);
  },

  /**
   * Seek to the previous chapter. UX rule: more than
   * `CHAPTER_RESTART_SECONDS` into the current chapter, jumps to that
   * chapter's start instead of the previous one.
   * No-op when the chapter list is empty or before the first chapter.
   */
  previousChapter(this: Internals, opts?: ActionOptions): void {
    const list = this.chapters();

    if (list.length === 0) return;

    const currentTime = this._internalCurrentTime;
    let currentIdx = -1;

    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i]!.start <= currentTime) {
        currentIdx = i;
        break;
      }
    }

    if (currentIdx < 0) return;

    const intoChapter = currentTime - list[currentIdx]!.start;
    const restart = this.options?.chapterRestartSeconds ?? CHAPTER_RESTART_SECONDS;
    const targetIdx = (intoChapter > restart || currentIdx === 0)
      ? currentIdx
      : currentIdx - 1;

    this.seekToChapter(targetIdx, opts);
  },

  /**
   * Read or seek by chapter.
   *
   * `chapter()` — returns the `Chapter` whose time range contains
   * the current playback time, or `null` when no chapter is active (before
   * the first, between chapters, or the chapter list is empty).
   *
   * `chapter(idx)` — jump to the chapter at `idx` (same as
   * `seekToChapter(idx)`). No-op when `idx` is out of range.
   */
  chapter(this: Internals, idx?: number): Chapter | null | void {
    if (idx === undefined) {
      const list = this.chapters();

      if (list.length === 0)
        return null;

      const currentTime = this._internalCurrentTime;

      for (let i = list.length - 1; i >= 0; i--) {
        const ch = list[i]!;

        if (currentTime >= ch.start && currentTime < ch.end)
          return ch;
      }

      return null;
    }

    this.seekToChapter(idx);
  },
} as const;
