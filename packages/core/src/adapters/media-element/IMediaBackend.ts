// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlayerError } from '../../errors';
import type { FaultRecoveryOptions } from '../recovery/recovery-limits';
import type { BackendLoaderState, BackendState } from './backend-state';
import type { AuthHeaderProvider, MinimalBackendEventPayload } from './MediaElementBackend';

export interface MediaBackendEvents
  extends Record<Exclude<keyof MinimalBackendEventPayload, 'loadedmetadata'>, Event> {
  durationchange: Event;
  warning: { error: PlayerError };
}

export interface IMediaBackend<Payload> {
  currentTime(): number;
  currentTime(seconds: number): void;
  duration(): number;
  state(): BackendState;
  play(): Promise<void>;
  pause(): void;
  stop(): void;
  on<Key extends keyof Payload>(event: Key, handler: (data?: Payload[Key]) => void): void;
  off<Key extends keyof Payload>(event: Key, handler: (data?: Payload[Key]) => void): void;
  unload(): void;
  dispose(): void;
  setAuthHeaderProvider?(provider: AuthHeaderProvider): void;
  setFaultRecovery?(options: FaultRecoveryOptions): void;
  stopSource?(cause: PlayerError): void;
  /** Buffer end in timeline seconds, or zero when no data is buffered. */
  buffered(): number;
  bufferedRanges(): TimeRanges;
  seekable(): TimeRanges;
  playbackRate(): number;
  playbackRate(rate: number): void;
  volume(): number;
  volume(level: number): void;
  mute(): void;
  unmute(): void;
  captureStream(): MediaStream;
  setSinkId(deviceId: string): Promise<void>;
  getSinkId(): string;
  mediaKeys(): MediaKeys | undefined;
  setMediaKeys(keys: MediaKeys): Promise<void>;
  outputProtectionState(): 'unrestricted' | 'restricted' | 'unsupported';
  pauseLoader(): void;
  resumeLoader(): void;
  loaderState(): BackendLoaderState;
}
