// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  IStreamFactory,
  IStreamSource,
  StreamFactoryOptions,
  StreamInterceptor,
} from './IStreamSource';

/**
 * Per-player catalogue of stream factories and content interceptors.
 */
export interface IStreamRegistry {
  register(factory: IStreamFactory, prepend?: boolean): void;
  unregister(id: string): void;
  resolve(opts: StreamFactoryOptions): IStreamSource;
  has(id: string): boolean;
  findById(id: string): IStreamFactory | undefined;
  list(): string[];
  intercept(fn: StreamInterceptor): () => void;
  runInterceptors(url: string, response: Response): Promise<Response>;
  dispose(): void;
}

/** What the player calls on its stream registry; the `streamRegistry` option takes one. */
export interface IPlayerStreamRegistry extends IStreamRegistry {
  /** A source from a factory the developer registered, never from `native` or `hls`. */
  resolveCustom(opts: StreamFactoryOptions): IStreamSource | undefined;
}
