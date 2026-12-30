// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.

import type {
  ActionOptions,
  CurrentSubtitleSelection,
  playerCoreMethods,
  SidecarSubtitleInput,
  SubtitleStyle,
  SubtitleTrack,
} from '@nomercy-entertainment/nomercy-player-core';
import type {
  NMVideoPlayer,
} from './index';
import type {
  SidecarTracksInput,
  SubtitleState,
} from './types';

/** Subtitle and description tracks of the video player. */
export interface VideoTrackMethods {
  /** The subtitle tracks of the item. */
  subtitles: () => SubtitleTrack[];
  /** The selected subtitle track; with a choice, select it or turn subtitles off. */
  subtitle: {
    (): CurrentSubtitleSelection | null;
    (idx: number | null, origin?: 'manual' | 'automatic'): Promise<void>;
  };
  /** How subtitles look; with a value, change it. */
  subtitleStyle: {
    (): SubtitleStyle;
    (patch: Partial<SubtitleStyle>): void;
  };
  /** Add a subtitle file to the playing item. */
  addSubtitleTrack: (track: SidecarSubtitleInput, opts?: ActionOptions) => SubtitleTrack;
  /** Remove an added subtitle file. */
  removeSubtitleTrack: (id: string, opts?: ActionOptions) => void;
  /** Select the next audio track, around to the first. */
  cycleAudioTracks: () => void;
  /** The description tracks of the item. */
  descriptionTracks: () => SubtitleTrack[];
  /** The selected description track. */
  descriptionTrack: () => SubtitleTrack | null;
  /** Select a description track, or none. */
  setDescriptionTrack: (id: string | null) => Promise<void>;
}

type Given<Module> = Module extends unknown ? keyof Module : never;
type NoneMissing<Missing extends never> = Missing;

/** A method that no composed module gives is named in a compile error here. */
export type VideoTrackMethodsProof = NoneMissing<Exclude<keyof VideoTrackMethods, Given<(typeof playerCoreMethods)[number]>>>;

/** Subtitle and description tracks of the video player. The player class writes these itself. */
export interface VideoTrackCommands {
  /** Select the next subtitle track, through off. */
  cycleSubtitles: () => void;
  /** Web says whether a subtitle shows; native says who chose the track. */
  subtitleState: () => SubtitleState;
  /** Put the files of another version of the film in place of the old ones. */
  replaceSidecarTracks: (input: SidecarTracksInput) => Promise<void>;
}

type VideoTrackCommandsFits<Player extends VideoTrackCommands> = Player;

/** A method the player class stops having, or has in another shape, is named in a compile error here. */
export type VideoTrackCommandsProof = VideoTrackCommandsFits<NMVideoPlayer>;
