// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.

import type {
  ActionOptions,
  BasePlaylistItem,
  LoadOptions,
  RepeatState,
  ShuffleState,
} from '../index';
import type { playerCoreMethods } from './index';

/** The queue, the current item, repeat, shuffle and the played items. */
export interface QueueMethods<T extends BasePlaylistItem = BasePlaylistItem> {
  /** Go to the next item. */
  next: (opts?: LoadOptions) => Promise<void>;
  /** Go to the item before this one. */
  previous: (opts?: LoadOptions) => Promise<void>;
  /** What repeats; with a value, set it. */
  repeatState: {
    (): RepeatState;
    (state: RepeatState): Promise<void>;
  };
  /** Whether the order is shuffled; with a value, set it. */
  shuffleState: {
    (): ShuffleState;
    (state: ShuffleState | boolean): Promise<void>;
  };
  /** Add at the end of the queue. */
  queueAppend: (item: T | T[], opts?: ActionOptions) => void;
  /** Add at the start of the queue. */
  queuePrepend: (item: T | T[], opts?: ActionOptions) => void;
  /** Add at a place in the queue. */
  queueInsert: (item: T | T[], index: number, opts?: ActionOptions) => void;
  /** The items in play order; with a list, replace them. */
  queue: {
    (): ReadonlyArray<T>;
    (items: T[], opts?: ActionOptions): void;
  };
  /** Remove the item with this id. */
  queueRemove: (id: string | number, opts?: ActionOptions) => void;
  /** Remove the item at a place. */
  queueRemoveAt: (index: number, opts?: ActionOptions) => void;
  /** Move an item to another place. */
  queueMove: (from: number, to: number, opts?: ActionOptions) => void;
  /** Empty the queue. */
  queueClear: (opts?: ActionOptions) => void;
  /** Put the queue in a random order. */
  queueShuffle: (opts?: ActionOptions) => void;
  /** Order the queue with a comparison. */
  queueSort: (compare: (itemA: T, itemB: T) => number, opts?: ActionOptions) => void;
  /** The current item; with a target, go to it. */
  item: {
    (): T | undefined;
    (target: T | string | number, opts?: LoadOptions): void;
  };
  /** The zero-based place of the current item, -1 without one. */
  index: () => number;
  /** Go to an item by its one-based position. */
  seekToIndex: (position: number, opts?: ActionOptions) => void;
  /** The item that comes next, without going to it. */
  peekNext: () => T | undefined;
  /** The item before, without going to it. */
  peekPrevious: () => T | undefined;
  /** How many items the queue has. */
  queueLength: () => number;
  /** The zero-based place of the item with this id, -1 when absent. */
  queueIndexOf: (id: string | number) => number;
  /** Play an item of the queue. */
  playItem: (
    target: BasePlaylistItem | string | number | ((item: BasePlaylistItem) => boolean),
    opts?: LoadOptions,
  ) => void;
  /** Replace the queue and play from it. */
  playNow: (
    items: BasePlaylistItem[],
    start?: BasePlaylistItem | string | number | ((item: BasePlaylistItem) => boolean),
    opts?: LoadOptions,
  ) => void;
  /** The items already played; with a list, replace them. */
  backlog: {
    (): ReadonlyArray<T>;
    (items: T[]): void;
  };
  /** Add to the played items. */
  backlogAppend: (item: T | T[]) => void;
  /** Remove a played item by id. */
  backlogRemove: (id: string | number) => void;
  /** Empty the played items. */
  backlogClear: () => void;
}

type Given<Module> = Module extends unknown ? keyof Module : never;
type NoneMissing<Missing extends never> = Missing;

/** A method that no composed module gives is named in a compile error here. */
export type QueueMethodsProof = NoneMissing<Exclude<keyof QueueMethods, Given<(typeof playerCoreMethods)[number]>>>;
