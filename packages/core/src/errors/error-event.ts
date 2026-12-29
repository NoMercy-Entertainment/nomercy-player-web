// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.

import type { ErrorScope } from './code';
import type { PlayerError } from './player';
import type { Severity } from './severity';

/** What the four severity tiers and every *Error event give a listener. */
export interface PlayerErrorEvent {
  error: PlayerError;
  severity: Severity;
  scope: ErrorScope;
  timestamp: number;
  /** The typed place it came from. */
  where?: ErrorScope;
  /** How many times the same one came since the last report. */
  count?: number;
  /** The id of the server answer, when there was one. */
  traceId?: string;

  markHandled(): void;
  isHandled(): boolean;
  stopImmediatePropagation(): void;
  isPropagationStopped(): boolean;
  preventDefault(): void;
  isDefaultPrevented(): boolean;
}
