// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.

import type {
  ActionOptions,
  PlayerPhase,
  PlayState,
  TimeState,
  VolumeState,
} from '../index';
import type { playerCoreMethods } from './index';

/** The initial relative seek distance in seconds when setup omits a valid step. */
export const SKIP_SECONDS = 10;
/** Volume up and down move this many points without a step. */
export const VOLUME_STEP = 5;
/** A crossfade a person starts without a length takes this many seconds. */
export const CROSSFADE_SECONDS = 3;

export interface PlaybackSettings {
  /** Positive finite seconds for rewind and forward. Otherwise use SKIP_SECONDS at setup. */
  seekStep?: number;
}

/** Play, pause, stop, seek, position, duration, rate, volume, mute and state. */
export interface PlaybackMethods {
  /** Start or resume playback. */
  play: (opts?: ActionOptions) => Promise<void>;
  /** Pause playback. */
  pause: (opts?: ActionOptions) => Promise<void>;
  /** Stop playback and release the source. */
  stop: (opts?: ActionOptions) => Promise<void>;
  /** Pause when playing, play when not. */
  togglePlayback: (opts?: ActionOptions) => Promise<void>;
  /** Go to the start and play. */
  restart: (opts?: ActionOptions) => Promise<void>;
  /** Read the step in seconds or set it. Only positive finite numbers are accepted. */
  seekStep: {
    (): number;
    (seconds: number): void;
  };
  /** Seek back by the given seconds or seekStep(). */
  rewind: (seconds?: number, opts?: ActionOptions) => Promise<void>;
  /** Seek ahead by the given seconds or seekStep(). */
  forward: (seconds?: number, opts?: ActionOptions) => Promise<void>;
  /** The position in seconds; with a value, seek to it. */
  time: {
    (): number;
    (seconds: number, opts?: ActionOptions): Promise<void>;
  };
  /** The length of the item in seconds, 0 while unknown. */
  duration: () => number;
  /** Position, duration, buffered, remaining and percentage in one reading. */
  timeData: () => TimeState;
  /** The position in seconds that the buffered data reaches. */
  buffered: () => number;
  /** Every stretch of the item that is buffered. */
  bufferedRanges: () => TimeRanges;
  /** Every stretch of the item that a seek can go to. */
  seekable: () => TimeRanges;
  /** Seek to a share of the duration, 0 to 100. */
  seekByPercentage: (pct: number, opts?: ActionOptions) => void;
  /** The playback speed; with a value, set it. */
  playbackRate: {
    (): number;
    (rate: number): Promise<void>;
  };
  /** The speeds that a speed menu offers. */
  playbackRates: () => number[];
  /** The level from 0 to 100, 0 while muted; with a value, set it. */
  volume: {
    (): number;
    (level: number): Promise<void>;
  };
  /** Silence the output and keep the level. */
  mute: () => Promise<void>;
  /** Give the output its level back. */
  unmute: () => Promise<void>;
  /** Mute when audible, unmute when muted. */
  toggleMute: () => void;
  /** Raise the level by a step. */
  volumeUp: (step?: number) => void;
  /** Lower the level by a step. */
  volumeDown: (step?: number) => void;
  /** Where the player is in its life. */
  phase: () => PlayerPhase;
  /** Whether it plays, pauses, stands still or waits. */
  playState: () => PlayState;
  /** Whether the output is muted. */
  volumeState: () => VolumeState;
}

type Given<Module> = Module extends unknown ? keyof Module : never;
type NoneMissing<Missing extends never> = Missing;

/** A method that no composed module gives is named in a compile error here. */
export type PlaybackMethodsProof = NoneMissing<Exclude<keyof PlaybackMethods, Given<(typeof playerCoreMethods)[number]>>>;
