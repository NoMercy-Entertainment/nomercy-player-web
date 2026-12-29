// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.

import type {
  BaseEventMap,
  PlayerError,
} from '../index';
import type { playerCoreMethods } from './index';

/** What the player says to a viewer when something fails. */
export interface ErrorMethods {
  /** The sentence a viewer reads for an error, a failed item or a warning. */
  errorText: (failure: PlayerError | BaseEventMap['error' | 'itemFailed' | 'warning']) => string;
}

type Given<Module> = Module extends unknown ? keyof Module : never;
type NoneMissing<Missing extends never> = Missing;

/** A method that no composed module gives is named in a compile error here. */
export type ErrorMethodsProof = NoneMissing<Exclude<keyof ErrorMethods, Given<(typeof playerCoreMethods)[number]>>>;
