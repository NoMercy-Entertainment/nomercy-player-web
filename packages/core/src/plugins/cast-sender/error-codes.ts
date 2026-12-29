// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.

/**
 * The codes a cast failure carries. A refused sign-in function uses `core:auth/refresh-failed` and
 * a receiver that cannot play uses `core:media/load-failed`.
 */
export const CastErrorCodes = {
  /** Google Cast cannot start on this device. */
  DISCOVERY_FAILED: 'cast:discovery/failed',
  /** The app gave the player no cast session. */
  UNSUPPORTED: 'cast:receiver/unsupported',
  /** The receiver app did not start. */
  LAUNCH_FAILED: 'cast:receiver/launch-failed',
  /** The receiver app did not start in time. */
  LAUNCH_TIMEOUT: 'cast:receiver/launch-timeout',
  /** The receiver did not answer a load. */
  NO_ANSWER: 'cast:receiver/no-ack',
  /** The receiver refused a load, a command or a message. */
  REFUSED: 'cast:command/refused',
  /** A session ended with an error, or a saved one could not come back. */
  SESSION_LOST: 'cast:session/lost',
} as const;
