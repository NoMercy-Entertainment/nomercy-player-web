// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { AudioTrack, IStorage, SubtitleTrack } from '@nomercy-entertainment/nomercy-player-core';
import { normalizeLanguage } from '@nomercy-entertainment/nomercy-player-core';

const AUDIO_KEY = 'nmplayer-language-audio';
const SUBTITLE_KEY = 'nmplayer-language-subtitle';

interface SoundTrack extends AudioTrack {
  codec?: string;
  characteristics?: string;
  maxChannels?: number;
  playable?: boolean;
  decodesNatively?: boolean;
}

const COMMENTARY = /commentary|descriptive|audio[\s-]*description/i;
const DESCRIPTION_ROLE = 'public.accessibility.describes-video';
const UNKNOWN_CHANNELS = 0;

/** Everything after the language: `zh-Hant-TW` answers `Hant-TW`, not `Hant`. */
function regionOf(tag: string | undefined): string | undefined {
  const [, ...subtags] = tag?.split('-') ?? [];

  return subtags.length
    ? subtags.join('-').toLowerCase()
    : undefined;
}

function audioCandidate(track: SoundTrack, index: number, video: HTMLVideoElement | undefined) {
  const codec = track.codec === 'aac'
    ? 'mp4a.40.2'
    : track.codec;
  const mime = `audio/mp4; codecs="${codec}"`;
  const native = track.decodesNatively ?? Boolean(codec && (
    (typeof MediaSource !== 'undefined' && MediaSource.isTypeSupported?.(mime)) ||
    video?.canPlayType(mime)
  ));
  const commentary = COMMENTARY.test(track.label) || /\bAD\b/.test(track.label) ||
    track.characteristics?.includes(DESCRIPTION_ROLE);
  const channels = track.channels ?? UNKNOWN_CHANNELS;
  const audible = Math.min(channels, track.maxChannels ?? channels);

  return {
    index,
    language: normalizeLanguage(track.language),
    region: regionOf(track.language),
    playable: track.playable ?? (!codec || native),
    commentary: Number(Boolean(commentary)),
    preferred: Number(track.default === true),
    channels: audible,
    excess: channels - audible,
    native: Number(native),
  };
}

type SoundCandidate = ReturnType<typeof audioCandidate>;

/**
 * Only tracks whose region answers the wanted tag stay candidates: `en-GB`
 * wants `gb`, a plain `en` wants a track that names no region. When none
 * does, every track in the language stays a candidate.
 */
function sameRegion(matches: SoundCandidate[], region: string | undefined): SoundCandidate[] {
  const narrowed = matches.filter((track) => track.region === region);

  return narrowed.length
    ? narrowed
    : matches;
}

/** Keep a pick on this item. Equal main tracks stay in manifest order. */
export function matchAudioTrack(
  tracks: readonly SoundTrack[],
  wanted: string | undefined,
  selected: number | null,
  video: HTMLVideoElement | undefined,
): number | undefined {
  const language = normalizeLanguage(wanted);
  const playable = tracks.map((track, index) => audioCandidate(track, index, video))
    .filter((track) => track.playable);
  const matches = playable.filter((track) => language && track.language === language);

  if (selected !== null && matches.some((track) => track.index === selected))
    return selected;

  const candidates = sameRegion(matches, regionOf(wanted));

  if (!candidates.length) {
    return selected === null
      ? undefined
      : playable.find((track) => track.preferred)?.index;
  }

  return candidates.sort((first, second) =>
    first.commentary - second.commentary ||
    second.preferred - first.preferred ||
    second.channels - first.channels ||
    first.excess - second.excess ||
    second.native - first.native)[0]?.index;
}

/** Recorded when the viewer turns subtitles off, so a later item stays off. */
export const SUBTITLES_OFF = 'off';

/**
 * The viewer's last chosen audio and subtitle language, carried from one item
 * to the next.
 *
 * A choice is a language, never a track index: an index means a different
 * language on every file, and the master playlist's own DEFAULT flag follows
 * the source's stream order, so neither survives an episode change. Remembering
 * the language is what makes the next episode open in the language the viewer
 * picked, whatever the encode declared.
 *
 * A caption choice is more than a language. A viewer who picked English SDH and
 * got plain English back was handed a different track under the same name, and
 * two renditions of the same language and variant can differ only by container
 * — an `.ass` carries the show's own styling where a `.vtt` does not. So the
 * variant and the format travel with the language.
 */
export class TrackLanguageMemory {
  private audio: string | null = null;
  private subtitle: SubtitleChoice | null = null;

  constructor(private readonly storage?: IStorage) {
    this.audio = this.read(AUDIO_KEY);
    this.subtitle = parseSubtitleChoice(this.read(SUBTITLE_KEY));
  }

  audioLanguage(): string | null {
    return this.audio;
  }

  /** The caption choice, or `null` when the viewer has never made one. */
  subtitleChoice(): SubtitleChoice | null {
    return this.subtitle;
  }

  rememberAudio(language: string | null | undefined): void {
    if (!language) return;

    this.audio = language;
    this.write(AUDIO_KEY, language);
  }

  /** Pass `SUBTITLES_OFF` for a deliberate off; `undefined` is not a choice. */
  rememberSubtitle(choice: SubtitleTrack | typeof SUBTITLES_OFF | null | undefined): void {
    if (!choice) return;

    const next: SubtitleChoice | null = choice === SUBTITLES_OFF
      ? SUBTITLES_OFF
      : descriptorOf(choice);

    if (!next) return;

    this.subtitle = next;

    this.write(SUBTITLE_KEY, typeof next === 'string'
      ? next
      : JSON.stringify(next));
  }

  private read(key: string): string | null {
    try {
      const raw = this.storage?.get?.(key);

      return typeof raw === 'string' && raw.length > 0
        ? raw
        : null;
    } catch {
      return null;
    }
  }

  private write(key: string, value: string): void {
    try {
      void this.storage?.set?.(key, value);
    } catch {
      // A viewer with site data blocked still gets the in-memory carry-over.
    }
  }
}

/** A caption choice: a deliberate off, or the language / variant / format picked. */
export type SubtitleChoice = typeof SUBTITLES_OFF | SubtitleDescriptor;

export interface SubtitleDescriptor {
  language: string;
  type?: string;
  format?: string;
  /**
   * Set when the viewer made the pick. A sign or forced variant saved without
   * it comes from a build that stored the player's own default, so it is not
   * a preference.
   */
  explicit?: boolean;
}

function descriptorOf(track: SubtitleTrack): SubtitleDescriptor | null {
  const format = formatOf(track);

  return track.language
    ? {
        language: track.language,
        ...(track.type !== undefined
          ? { type: track.type }
          : {}),
        ...(format !== undefined
          ? { format }
          : {}),
        explicit: true,
      }
    : null;
}

/** The file's format, taken from its URL — the manifest does not carry one. */
export function formatOf(track: Pick<SubtitleTrack, 'url'>): string | undefined {
  const path = track.url?.split(/[?#]/)[0] ?? '';
  const dot = path.lastIndexOf('.');
  const slash = path.lastIndexOf('/');

  return dot > slash && dot >= 0
    ? path.slice(dot + 1).toLowerCase()
    : undefined;
}

// A viewer upgrading from a build that stored a bare language keeps their
// choice: the plain tag is read as a descriptor with nothing narrowing it.
function parseSubtitleChoice(raw: string | null): SubtitleChoice | null {
  if (!raw)
    return null;

  if (raw === SUBTITLES_OFF)
    return SUBTITLES_OFF;

  if (!raw.startsWith('{'))
    return { language: raw };

  try {
    const parsed = JSON.parse(raw) as SubtitleDescriptor;

    if (typeof parsed?.language !== 'string')
      return null;

    // A sign or forced variant nobody marked as a viewer pick was the
    // player's own default: keep the language, drop the variant.
    if (!parsed.explicit && (parsed.type === 'sign' || parsed.type === 'forced'))
      return { language: parsed.language };

    return parsed;
  } catch {
    return null;
  }
}

/**
 * The track that answers a caption choice, narrowest match first.
 *
 * A list filtered by device capability can drop the exact variant, and a viewer
 * is better served by the same language in a different flavour than by no
 * captions at all. Position is never consulted: it means a different track on
 * every file. The language step is passed in because the player owns the
 * prefix rules (`en` answering `en-US`).
 */
export function matchSubtitleTrack(
  tracks: ReadonlyArray<SubtitleTrack>,
  wanted: SubtitleDescriptor,
  matchLanguage: (languages: Array<string | undefined>, wantedLanguage: string) => number,
): number {
  const exact = tracks.findIndex((track) => track.language === wanted.language &&
    track.type === wanted.type &&
    formatOf(track) === wanted.format);

  if (exact >= 0)
    return exact;

  const sameVariant = tracks.findIndex((track) => track.language === wanted.language && track.type === wanted.type);

  if (sameVariant >= 0)
    return sameVariant;

  const byLanguage = matchLanguage(tracks.map((track) => track.language), wanted.language);

  return byLanguage < 0
    ? byLanguage
    : preferFullVariant(tracks, byLanguage);
}

/** The track of another file that answers `chosen`; without a language only its label tells. */
export function sameSubtitleTrack(
  tracks: ReadonlyArray<SubtitleTrack>,
  chosen: SubtitleTrack,
  matchLanguage: (languages: Array<string | undefined>, wantedLanguage: string) => number,
): number {
  const wanted = descriptorOf(chosen);

  return wanted
    ? matchSubtitleTrack(tracks, wanted, matchLanguage)
    : tracks.findIndex(({ language, label }) => !language && label === chosen.label);
}

// Server order puts a sign or forced track ahead of the full one often enough
// that "first track in the language" shows only the signs.
function preferFullVariant(tracks: ReadonlyArray<SubtitleTrack>, matched: number): number {
  const language = tracks[matched]?.language;
  const full = tracks.findIndex((track) => track.language === language && track.type === 'full');

  if (full >= 0)
    return full;

  const plain = tracks.findIndex((track) => track.language === language && track.type !== 'sign' && track.type !== 'forced');

  return plain >= 0
    ? plain
    : matched;
}
