// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.

import type {
  CastState,
  CastTarget,
} from '../index';
import type { playerCoreMethods } from './index';

/** Playing on another screen and where the sound goes. */
export interface CastMethods {
  /** Where playback is between this device and another screen. */
  castState: () => CastState;
  /** Hand playback to another screen or take it back. A browser picks the device itself; a native app names it. */
  transferTo: (target: CastTarget) => Promise<void>;
  /** The places the sound can go. */
  audioOutputs: () => Promise<MediaDeviceInfo[]>;
  /** Where the sound goes now; with an id, send it there. */
  audioOutput: {
    (): Promise<string | null>;
    (deviceId: string): Promise<void>;
  };
  /** Let the viewer pick the sound output in a system picker. */
  selectAudioOutput: () => Promise<MediaDeviceInfo | null>;
}

type Given<Module> = Module extends unknown ? keyof Module : never;
type NoneMissing<Missing extends never> = Missing;

/** A method that no composed module gives is named in a compile error here. */
export type CastMethodsProof = NoneMissing<Exclude<keyof CastMethods, Given<(typeof playerCoreMethods)[number]>>>;
