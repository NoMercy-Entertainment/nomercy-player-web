// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.

/** How long the player waits, and how much it gets over, before it ends with a reason. */
export interface RecoveryLimits {
  /** A request that is open and sends nothing for this long ends the source. */
  silentPieceSeconds: number;
  /** A picture that stands this long with nothing coming in ends the source. */
  noLineSeconds: number;
  /** How long a sign-in that ran out halfway may take to renew. */
  signInSeconds: number;
  /** This many missing pieces in a row end the source; fewer are skipped. */
  missingPiecesInARow: number;
  /** Waiting this long while bytes still come in says `line_too_slow`. */
  slowLineSeconds: number;
  /** How far a plain file jumps past a damaged place, times the jump count. */
  damagedSkipSeconds: number;
  /** This many jumps in a row end a damaged plain file. */
  damagedSkipsInARow: number;
}

export const DEFAULT_RECOVERY_LIMITS: Readonly<RecoveryLimits> = {
  silentPieceSeconds: 45,
  noLineSeconds: 140,
  signInSeconds: 40,
  missingPiecesInARow: 3,
  slowLineSeconds: 5,
  damagedSkipSeconds: 1,
  damagedSkipsInARow: 5,
};
