// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.

import type {
  IPlatform,
  NetworkState,
  VisibilityState,
} from '../index';
import type { playerCoreMethods } from './index';

/** The surroundings of the player and the input of the viewer. */
export interface ViewMethods {
  /** Whether the device is online. */
  networkState: () => NetworkState;
  /** What the engine that plays the stream is doing. */
  streamState: () => string;
  /** Whether the viewer can see the player. */
  visibilityState: () => VisibilityState;
  /** The platform the player runs on. */
  platform: () => IPlatform;
  /** Count this moment as input from the viewer. */
  bumpActivity: () => void;
  /** Whether the player raises the activity event itself; with a value, change that. */
  activityTracking: {
    (): boolean;
    (enabled: boolean): void;
  };
}

type Given<Module> = Module extends unknown ? keyof Module : never;
type NoneMissing<Missing extends never> = Missing;

/** A method that no composed module gives is named in a compile error here. */
export type ViewMethodsProof = NoneMissing<Exclude<keyof ViewMethods, Given<(typeof playerCoreMethods)[number]>>>;
