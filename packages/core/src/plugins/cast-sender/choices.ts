// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * The subtitle, audio track and speed of a cast: what the player picks goes to
 * the television, and what the television picks shows at the player.
 */

import type { CurrentAudioTrackSelection, CurrentSubtitleSelection } from '../../types';
import { AudioTrackState } from '../../types';
import { CastErrorCodes, castStatus } from './errors';
import { subtitleFormat } from './sidecar';

/** The Cast media channel; the browser SDK has no call of its own for the speed. */
export const CAST_MEDIA_NAMESPACE = 'urn:x-cast:com.google.cast.media';

/** How long the television may take to report a speed it was asked for. */
const RATE_ANSWER_MS = 5000;

interface TvTrack {
  trackId: number;
  type: string;
  trackContentId?: string;
  trackContentType?: string;
  language?: null | string;
  name?: null | string;
}

/** The slice of `chrome.cast.media.Media` the choices read and write. */
export interface CastChoiceMedia {
  mediaSessionId?: number;
  media?: { tracks?: null | TvTrack[] };
  activeTrackIds?: null | number[];
  playbackRate?: number;
  editTracksInfo?: (request: unknown, done: () => void, failed: (error: unknown) => void) => void;
  addUpdateListener?: (listener: (alive: boolean) => void) => void;
  removeUpdateListener?: (listener: (alive: boolean) => void) => void;
}

interface ReceiverTrack {
  id: number;
  type: string;
  language?: string;
  name?: string;
  url?: string;
  contentType?: string;
}

export interface CastReceiverSettings {
  /** Receiver volume from zero to one. */
  volume: number;
  muted: boolean;
  playbackRate?: number;
  tracks?: ReceiverTrack[];
  activeTrackIds: number[];
}

function uniqueTracks(tracks: TvTrack[]): TvTrack[] {
  const seen = new Set<number>();

  return tracks.filter((track) => {
    if (seen.has(track.trackId))
      return false;

    seen.add(track.trackId);

    return true;
  });
}

function receiverTrack(track: TvTrack): ReceiverTrack {
  const result: ReceiverTrack = {
    id: track.trackId,
    type: track.type,
  };

  if (track.name != null) {
    result.name = track.name;
  }

  if (track.language != null) {
    result.language = track.language;
  }

  if (track.trackContentId !== undefined) {
    result.url = track.trackContentId;
  }

  if (track.trackContentType !== undefined) {
    result.contentType = track.trackContentType;
  }

  return result;
}

interface LocalTrack {
  language?: string;
  label: string;
  url?: string;
}

interface ChoicePlayer {
  subtitle: {
    (): CurrentSubtitleSelection | null;
    (index: number | null): Promise<void>;
  };
  subtitles: () => ReadonlyArray<LocalTrack>;
  audioTrack: {
    (): CurrentAudioTrackSelection | null;
    (index: number): Promise<void>;
  };
  audioTrackMode: () => AudioTrackState;
  audioTracks: () => ReadonlyArray<LocalTrack>;
  playbackRate: {
    (): number;
    (rate: number): Promise<void>;
  };
}

export interface CastChoicesHost {
  player: () => ChoicePlayer;
  settingsChanged?: () => void;
  media: () => CastChoiceMedia | null;
  editRequest: (trackIds: number[]) => unknown;
  send: (namespace: string, message: unknown) => Promise<unknown> | void;
  refused: (reason: string, code?: string) => void;
  wait: (done: () => void, ms: number) => void;
}

export type CastChoice = 'subtitle' | 'audio' | 'rate';

interface Picked {
  subtitle?: number | null;
  audio?: number | null;
  rate?: number | null;
}

const TRACK_TYPES = {
  subtitle: 'TEXT',
  audio: 'AUDIO',
} as const;

function language(track: { language?: null | string } | undefined): string {
  return (track?.language ?? '').toLowerCase().split('-')[0] ?? '';
}

/** The position in `to` of the track `from[index]`: by language, then by name, then by order. */
function matching(from: ReadonlyArray<LocalTrack>, to: ReadonlyArray<LocalTrack>, index: number): number {
  const wanted = from[index];

  if (!wanted)
    return -1;

  const sameLanguage = to.map((track, at) => ({
    track,
    at,
  })).filter((entry) => language(entry.track) === language(wanted));
  const named = sameLanguage.find((entry) => entry.track.label === wanted.label);
  const nth = from.slice(0, index).filter((track) => language(track) === language(wanted)).length;

  return (named ?? sameLanguage[nth])?.at ?? -1;
}

export class CastChoices {
  private watched: CastChoiceMedia | null = null;
  /** What the television last said, in the player's own positions. */
  private reported: Picked = {};
  /** What it was last asked or said, so nothing is sent back to where it came from. */
  private wanted: Picked = {};
  private requestId = 0;
  /** A resumed session is followed: its choices are taken, the player's are not sent. */
  private adopt = false;

  constructor(private readonly host: CastChoicesHost) {}

  /** A new session or load: the next report is the first. */
  reset(adopt: boolean = false): void {
    const unanswered = this.wanted.rate !== this.reported.rate;

    this.watched?.removeUpdateListener?.(this.read);
    this.watched = null;
    this.reported = {};
    this.wanted = {};
    this.adopt = adopt;

    if (unanswered) {
      this.host.refused('cast-rate-failed-no-answer');
    }
  }

  watch(): void {
    const media = this.host.media();

    if (!media || media === this.watched) return;

    this.watched?.removeUpdateListener?.(this.read);
    this.watched = media;
    this.reported = {};
    this.wanted = {};
    media.addUpdateListener?.(this.read);
    this.read();
  }

  /** The player picked a subtitle, an audio track or a speed. */
  chose(choice: CastChoice): void {
    const value = this.local(choice);

    // Before the television's first report there is nothing to compare with; that report sends it.
    if (this.reported[choice] === undefined || value === undefined || value === this.wanted[choice]) return;

    this.ask(choice, value);
  }

  private local(choice: CastChoice): number | null | undefined {
    const player = this.host.player();

    if (choice === 'rate')
      return player.playbackRate();

    if (choice === 'subtitle')
      return player.subtitle()?.index ?? null;

    return player.audioTrackMode() === AudioTrackState.MANUAL
      ? player.audioTrack()?.index
      : undefined;
  }

  private tvTracks(choice: 'subtitle' | 'audio'): Array<LocalTrack & { id: number }> {
    return uniqueTracks(this.watched?.media?.tracks ?? [])
      .filter((track) => track.type === TRACK_TYPES[choice])
      .map((track) => ({
        id: track.trackId,
        language: track.language ?? '',
        label: track.name ?? '',
      }));
  }

  private localTracks(choice: 'subtitle' | 'audio'): ReadonlyArray<LocalTrack> {
    return choice === 'subtitle'
      ? this.host.player().subtitles()
      : this.host.player().audioTracks();
  }

  private tvChoice(choice: 'subtitle' | 'audio'): number | null | undefined {
    // Not said yet; a media with no list at all has no track of this kind.
    if (!this.watched?.media)
      return undefined;

    const tracks = this.tvTracks(choice);
    const active = tracks.findIndex((track) => this.watched?.activeTrackIds?.includes(track.id));

    if (active < 0) {
      return choice === 'subtitle'
        ? null
        : undefined;
    }

    const found = matching(tracks, this.localTracks(choice), active);

    return found < 0
      ? undefined
      : found;
  }

  settings(volume: number, muted: boolean): CastReceiverSettings {
    const media = this.watched;
    const tracks = media?.media?.tracks;
    const settings: CastReceiverSettings = {
      volume,
      muted,
      activeTrackIds: media?.activeTrackIds?.slice() ?? [],
    };

    if (tracks) {
      settings.tracks = uniqueTracks(tracks).map(receiverTrack);
    }

    if (media?.playbackRate !== undefined) {
      settings.playbackRate = media.playbackRate;
    }

    return settings;
  }

  private readonly read = (): void => {
    this.host.settingsChanged?.();
    this.take('subtitle', this.tvChoice('subtitle'));
    this.take('audio', this.tvChoice('audio'));
    // A paused television may report 0, which is no speed anyone picked.
    this.take('rate', this.watched?.playbackRate || undefined);
  };

  private take(choice: CastChoice, value: number | null | undefined): void {
    const before = this.reported[choice];

    if (value === undefined || value === before) return;

    this.reported[choice] = value;

    if (before === undefined && !this.adopt) {
      const mine = this.local(choice);

      this.wanted[choice] = value;

      // A single audio track is nothing anyone picked.
      const picked: boolean = choice !== 'audio' || this.host.player().audioTracks().length > 1;

      if (mine !== undefined && mine !== value && picked) {
        this.ask(choice, mine);
      }

      return;
    }

    this.wanted[choice] = value;
    this.apply(choice, value);
  }

  private apply(choice: CastChoice, value: number | null): void {
    const player = this.host.player();

    if (value === this.local(choice)) return;

    if (choice === 'subtitle') {
      void player.subtitle(value);
    } else if (value !== null) {
      void (choice === 'audio'
        ? player.audioTrack(value)
        : player.playbackRate(value));
    }
  }

  /** The television keeps what it had, and the player goes back to it. */
  private keep(choice: CastChoice, reason: string, code?: string): void {
    const value = this.reported[choice];

    this.host.refused(reason, code);

    if (value === undefined) return;

    this.wanted[choice] = value;
    this.apply(choice, value);
  }

  private ask(choice: CastChoice, value: number | null): void {
    this.wanted[choice] = value;

    if (choice === 'rate') {
      this.askRate(value ?? 1);
    } else {
      this.askTracks(choice);
    }
  }

  private askTracks(changed: 'subtitle' | 'audio'): void {
    const ids: number[] = [];

    for (const choice of ['subtitle', 'audio'] as const) {
      const value = this.wanted[choice];

      if (value === null) continue;

      const tracks = this.tvTracks(choice);
      const found = value === undefined
        ? undefined
        : tracks[matching(this.localTracks(choice), tracks, value)];

      if (found) {
        ids.push(found.id);

        continue;
      }

      if (choice === changed) {
        this.noTrack(changed, value);

        return;
      }

      // Nothing picked here: the television keeps the track it has.
      ids.push(...tracks.filter((track) => this.watched?.activeTrackIds?.includes(track.id)).map((track) => track.id));
    }

    const refuse = (error: unknown): void => {
      this.keep(changed, `cast-tracks-failed-${castStatus(error)}`);
    };

    if (!this.watched?.editTracksInfo) {
      refuse(null);

      return;
    }

    this.watched.editTracksInfo(this.host.editRequest(ids), () => {}, refuse);
  }

  /** A subtitle file the receiver cannot draw is another answer than a missing track. */
  private noTrack(choice: 'subtitle' | 'audio', value: number | undefined): void {
    const url = value === undefined
      ? undefined
      : this.localTracks(choice)[value]?.url;

    if (choice === 'subtitle' && url && subtitleFormat(url) !== 'vtt') {
      this.keep(choice, 'cast-tracks-failed-unsupported-kind', CastErrorCodes.UNSUPPORTED);

      return;
    }

    this.keep(choice, 'cast-tracks-failed-no-track');
  }

  private askRate(rate: number): void {
    const media = this.watched;
    const requestId = ++this.requestId;
    const pending = (): boolean =>
      requestId === this.requestId && media === this.watched &&
      this.wanted.rate === rate && this.reported.rate !== rate;

    const fail = (error: unknown): void => {
      if (!pending()) return;

      this.keep('rate', `cast-rate-failed-${castStatus(error)}`);
    };

    void Promise.resolve(this.host.send(CAST_MEDIA_NAMESPACE, {
      type: 'SET_PLAYBACK_RATE',
      playbackRate: rate,
      mediaSessionId: media?.mediaSessionId,
      requestId,
    })).catch(fail);

    // The channel gives no answer of its own: the status is the answer.
    this.host.wait(() => {
      if (pending()) {
        this.keep('rate', 'cast-rate-failed-no-answer');
      }
    }, RATE_ANSWER_MS);
  }
}
