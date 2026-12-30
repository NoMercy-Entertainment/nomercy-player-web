// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.

import type {
  ActionOptions,
  AudioTrack,
  AudioTrackState,
  Chapter,
  CurrentAudioTrackSelection,
} from '../index';
import type { playerCoreMethods } from './index';

/** Previous chapter goes to the chapter before up to this many seconds into one, and restarts it later. */
export const CHAPTER_RESTART_SECONDS = 3;

/** Audio tracks and chapters. */
export interface TrackMethods {
  /** The audio tracks of the item. */
  audioTracks: () => AudioTrack[];
  /** The selected audio track; with a track, select it. */
  audioTrack: {
    (): CurrentAudioTrackSelection | null;
    (idx: number, origin?: 'manual' | 'automatic'): Promise<void>;
  };
  /** Who chose the audio track; with an index, select that track. */
  audioTrackMode: {
    (): AudioTrackState;
    (idx: number): void;
  };
  /** The chapters of the item. */
  chapters: () => Chapter[];
  /** The chapter at the position; with an index, seek to it. */
  chapter: {
    (): Chapter | null;
    (idx: number): void;
  };
  /** Seek to the chapter at an index, from 0. */
  seekToChapter: (idx: number, opts?: ActionOptions) => void;
  /** Seek to the next chapter. */
  nextChapter: (opts?: ActionOptions) => void;
  /** Seek to the chapter before. */
  previousChapter: (opts?: ActionOptions) => void;
}

type Given<Module> = Module extends unknown ? keyof Module : never;
type NoneMissing<Missing extends never> = Missing;

/** A method that no composed module gives is named in a compile error here. */
export type TrackMethodsProof = NoneMissing<Exclude<keyof TrackMethods, Given<(typeof playerCoreMethods)[number]>>>;
