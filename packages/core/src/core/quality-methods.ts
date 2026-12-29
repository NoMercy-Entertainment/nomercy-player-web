// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.

import type {
  CanPlayResult,
  CurrentQualitySelection,
  DecodeProfile,
  PlaybackCapabilities,
  QualityLevel,
  QualityState,
  RequestableSource,
  SourceVersion,
  Verdicts,
} from '../index';
import type { playerCoreMethods } from './index';

/** Quality levels, the speed of the connection and what the device plays. */
export interface QualityMethods {
  /** The quality levels this device can play; on request also the ones it cannot. */
  qualityLevels: {
    (): QualityLevel[];
    (opts: { includeUnsupported: true }): QualityLevel[];
  };
  /** The selected quality level; with a choice, pin it or go back to automatic. */
  quality: {
    (): CurrentQualitySelection | 'auto';
    (idx: number | 'auto'): void;
  };
  /** Who chooses the quality level; with an index, pin that level. */
  qualityMode: {
    (): QualityState;
    (target: number | 'auto'): void;
  };
  /** The measured speed of the connection in bits per second. */
  bandwidth: () => number;
  /** The function that supplies the speed; with a function, replace it. */
  bandwidthEstimator: {
    (): (() => number) | undefined;
    (fn: () => number): void;
  };
  /** Whether the device decodes this kind of video or audio. */
  canPlay: (profile: DecodeProfile) => Promise<CanPlayResult>;
  /** What this device plays, with a reason per part. */
  capabilities: () => Promise<PlaybackCapabilities>;
  /** One verdict per part of a source, against the connection now. */
  judge: (source: SourceVersion | RequestableSource) => Promise<Verdicts>;
}

type Given<Module> = Module extends unknown ? keyof Module : never;
type NoneMissing<Missing extends never> = Missing;

/** A method that no composed module gives is named in a compile error here. */
export type QualityMethodsProof = NoneMissing<Exclude<keyof QualityMethods, Given<(typeof playerCoreMethods)[number]>>>;
