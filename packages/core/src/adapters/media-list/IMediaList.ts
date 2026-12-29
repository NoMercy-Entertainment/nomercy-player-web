// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { BasePlaylistItem } from '../../types';
import type { IShuffleStrategy } from '../shuffle-strategy/IShuffleStrategy';

export const MEDIA_LIST_EVENT = {
  CHANGE: 'change',
  APPEND: 'append',
  PREPEND: 'prepend',
  INSERT: 'insert',
  REMOVE: 'remove',
  MOVE: 'move',
  CLEAR: 'clear',
  SHUFFLE: 'shuffle',
  SORT: 'sort',
  ITEM: 'item',
} as const;

export type MediaListEvent = typeof MEDIA_LIST_EVENT[keyof typeof MEDIA_LIST_EVENT];

/** What each media list event carries. */
export interface MediaListEventMap<T> {
  change: { items: ReadonlyArray<T> };
  append: { items: T[]; from: number };
  prepend: { items: T[] };
  insert: { items: T[]; index: number };
  remove: {
    id: string | number;
    index: number;
    item: T;
  };
  move: { from: number; to: number };
  clear: { previousLength: number };
  shuffle: void;
  sort: void;
  item: { item: T | undefined; index: number };
}

/**
 * Cursor-aware ordered list contract shared by both player libraries.
 *
 * Both `NMMusicPlayer` and `NMVideoPlayer` delegate their queue methods to a
 * single `MediaList<T>` instance rather than maintaining parallel list state.
 * Consumers subscribe to typed events rather than polling.
 */
export interface IMediaList<T extends BasePlaylistItem> {
  get(): ReadonlyArray<T>;
  set(items: T[]): void;
  length(): number;
  current(): T | undefined;
  currentIndex(): number;
  replaceItem(item: T): void;
  setCurrent(target: T | string | number | ((item: T) => boolean)): void;
  peekNext(): T | undefined;
  peekPrevious(): T | undefined;
  append(item: T | T[]): void;
  prepend(item: T | T[]): void;
  insert(item: T | T[], index: number): void;
  remove(id: string | number): void;
  removeAt(index: number): void;
  move(from: number, to: number): void;
  clear(): void;
  shuffle(): void;
  sort(compare: (itemA: T, itemB: T) => number): void;
  dispose(): void;
}

/** What the player calls on its queue and backlog; the `mediaList` option makes them. */
export interface IPlayerMediaList<T extends BasePlaylistItem> extends IMediaList<T> {
  on<K extends keyof MediaListEventMap<T>>(event: K, fn: (data: MediaListEventMap<T>[K]) => void): void;
  setShuffleStrategy(strategy: IShuffleStrategy): void;
}
