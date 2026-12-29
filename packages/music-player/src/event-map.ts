// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.
import type { BaseEventMap, BeforeEvent, PreventedReason } from '@nomercy-entertainment/nomercy-player-core';

import type { AudioBackendKind } from './adapters/audio-backend/IAudioBackend';
import type { MusicPlaylistItem } from './types';

export interface MusicEventMap<T extends MusicPlaylistItem = MusicPlaylistItem> extends BaseEventMap<T> {
  /** The player uses another engine now. */
  'backend:changed': { kind: AudioBackendKind };
  /** The player waits for data. */
  waiting: void;
  /** The player stopped getting data. */
  stalled: void;
  /**
   * Fires before `crossfadeTo(item, opts)` starts the dual-buffer fade.
   * `data` mirrors `crossfadeStart`'s payload (`from` is the outgoing item,
   * `duration` is already resolved from `opts.duration` /
   * `options.crossfadeDefaults.duration` / `CROSSFADE_SECONDS`, 3 s). The unit of
   * `duration` differs per platform (web: milliseconds, native: seconds); read
   * `durationSeconds`, which is seconds on both. A listener may
   * `preventDefault()` to cancel — no buffers are touched, `from` keeps
   * playing, and `crossfadePrevented` fires instead of `crossfadeStart`.
   */
  beforeCrossfade: BeforeEvent<{
    from: T | null;
    to: T;
    duration: number;
    readonly durationSeconds: number;
  }>;
  /** A listener refused the crossfade. */
  crossfadePrevented: { reason: PreventedReason; cause?: unknown };
  /**
   * A crossfade to the next item started. The unit of `duration` differs per platform (web:
   * milliseconds, native: seconds); `durationSeconds` is seconds on both.
   */
  crossfadeStart: {
    from: T | null;
    to: T;
    duration: number;
    readonly durationSeconds: number;
  };
  /** The crossfade is done. */
  crossfadeComplete: { item: T };
}
