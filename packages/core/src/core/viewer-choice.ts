// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { AudioTrack, CurrentAudioTrackSelection, SubtitleTrack } from '../types';
import type { Internals } from './state';
import { AudioTrackState, PlayState } from '../types';
import { normalizeLanguage } from './mixins/sidecar-util';

type NamedTrack = Pick<AudioTrack, 'language' | 'label'>;

/** Another file has its own list, so a track is found by its language, best with its label too. */
function indexOfTrack(tracks: ReadonlyArray<NamedTrack>, wanted: NamedTrack): number {
  const language = normalizeLanguage(wanted.language);
  const isSameLanguage = (track: NamedTrack): boolean =>
    normalizeLanguage(track.language) === language;
  const exact = tracks.findIndex((track) =>
    isSameLanguage(track) && track.label === wanted.label);

  return exact === -1 && language
    ? tracks.findIndex(isSameLanguage)
    : exact;
}

/** The sound the viewer picked; `audioTrack()` also names a default that nobody chose. */
export function pickedAudioTrack(player: Internals): CurrentAudioTrackSelection | null {
  return player._currentAudioTrackIdx === null
    ? null
    : player.audioTrack();
}

/** The new file plays its own default sound, so an index of the old file means nothing. */
export function forgetAudioPick(player: Internals): void {
  player._pendingAudioApply?.settle(false);

  if (player._currentAudioTrackIdx === null) return;

  player._currentAudioTrackIdx = null;
  player._audioTrackState = AudioTrackState.DEFAULT;
  player.emit('audioTrackState', { state: player._audioTrackState });
}

/** What the viewer has and picks while another source opens; that source starts with it. */
export class ViewerChoice {
  isPlaying: boolean;

  private _oldSound: ReadonlyArray<AudioTrack> = [];
  private _oldSubtitles: ReadonlyArray<SubtitleTrack> = [];
  private _sound: NamedTrack | undefined;
  private _subtitle: SubtitleTrack | null | undefined;

  constructor(private readonly _player: Internals) {
    this.isPlaying = _player._playState === PlayState.PLAYING;
  }

  /** Keeps the tracks of the source that plays; a new item starts without them. */
  keepTracks(): this {
    const player = this._player;

    this._oldSound = player.audioTracks();
    this._oldSubtitles = player.subtitles();
    this._sound = player.audioTrack()?.track ?? this._oldSound.find((track) => track.default);
    this._subtitle = player.subtitle()?.track;

    return this;
  }

  get soundLanguage(): string | undefined {
    return this._sound?.language;
  }

  /** The index is of the new list, or of the old one while the new one is not there yet. */
  pickSound(index: number): void {
    this._sound = this._player.audioTracks()[index] ?? this._oldSound[index];
  }

  pickSubtitle(index: number | null): void {
    this._subtitle = index === null || index < 0
      ? null
      : this._player.subtitles()[index] ?? this._oldSubtitles[index];
  }

  /** Gives it all to the source that is open now. */
  putBack(): void {
    this._putBackSound();
    this._putBackSubtitle();
    this._player._resolveBackend()?.playbackRate?.(this._player._playbackRate);

    if (this.isPlaying) {
      void this._play();
    }
  }

  private _putBackSound(): void {
    const tracks = this._player.audioTracks();
    const index = this._sound
      ? indexOfTrack(tracks, this._sound)
      : -1;

    if (index >= 0 && !tracks[index]?.default) {
      void this._player.audioTrack(index);
    }
  }

  private _putBackSubtitle(): void {
    if (this._subtitle === undefined) return;

    if (this._subtitle) {
      this._player._restoreSubtitle?.(this._subtitle);
    } else {
      void this._player.subtitle(null);
    }
  }

  private async _play(): Promise<void> {
    const player = this._player;
    const epoch = player._loadEpoch;

    player._playState = PlayState.PLAYING;

    try {
      await player._resolveBackend()?.play?.();
    } catch (cause) {
      if (player._loadEpoch === epoch) {
        player._playState = PlayState.PAUSED;
      }

      player.emit('playPrevented', {
        reason: 'backend-refused',
        cause,
      });
    }
  }
}
