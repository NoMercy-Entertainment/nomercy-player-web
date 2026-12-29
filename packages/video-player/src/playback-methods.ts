// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.

import type {
  NMVideoPlayer,
} from './index';
import type {
  SegmentOptions,
} from './types';

/** What only the video player does with the playhead. The player class writes these itself. */
export interface VideoSeekMethods {
  /** Whether a live stream plays. */
  live: () => boolean;
  /** Fetch what a seek to this time reads, before the seek. */
  prefetchAt: (seconds: number, opts?: { seconds?: number }) => Promise<void>;
  /** Prepare a seek to this time so it shows its first frame at once. */
  prerollAt: (seconds: number) => Promise<void>;
  /** Whether a seek to this time shows its first frame at once. */
  isPrerolled: (seconds: number) => boolean;
  /** Play a named part of the item and act when the playhead leaves it. */
  playSegment: (opts: SegmentOptions) => void;
  /** Stop watching for the end of the part that plays. */
  clearSegment: () => void;
}

type VideoSeekMethodsFits<Player extends VideoSeekMethods> = Player;

/** A method the player class stops having, or has in another shape, is named in a compile error here. */
export type VideoSeekMethodsProof = VideoSeekMethodsFits<NMVideoPlayer>;
