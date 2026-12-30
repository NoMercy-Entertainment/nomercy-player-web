// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  AuthHeaderProvider,
  DomBridgeHandler,
  MediaElementBackend,
  PlainFileHost,
  QualityLevel,
} from '@nomercy-entertainment/nomercy-player-core';
import type { HlsInstance } from './hls-instance';
import type { BackendEventPayload } from './IVideoBackend';

/** Public calls of the backend. The parts go through them, so a class that overrides one is asked too. */
export interface BackendCalls extends Pick<
  MediaElementBackend<HTMLVideoElement, BackendEventPayload>,
  'emit' | 'on' | 'off' | 'play' | 'currentTime' | 'playbackRate'
> {
  readonly kind: string;
  unload(): void;
  isLive(): boolean;
  currentLevel(): number;
  playingVersion(): string | undefined;
  qualityLevels(): QualityLevel[];
  setAudioTrack(idx: number): void;
  setSubtitleTrack(idx: number | null): void;
}

/** What the backend holds itself and its parts read at the moment of use. */
export interface BackendHost {
  backend: BackendCalls;
  element: () => HTMLVideoElement;
  hls: () => HlsInstance | undefined;
  /** The element's own HLS, unless hls.js is preferred and MediaSource lets it run. */
  useNativeHls: () => boolean;
  authHeader: () => AuthHeaderProvider | undefined;
  /** The header value for one request; `authHeader` hands over the provider itself. */
  authHeaderFor: AuthHeaderProvider;
  probeCodecCapabilities: () => Promise<void>;
  setHls: (hls: HlsInstance | undefined) => void;
  setElement: (element: HTMLVideoElement) => void;
  ownsElement: () => boolean;
  /** The listeners on the element, so the backend can take them off again. */
  domHandlers: () => DomBridgeHandler[];
  detachDomBridges: (element: HTMLVideoElement) => void;
  routeSecondary: (element: HTMLVideoElement) => Promise<void>;
  /** Goes into the config of the playing hls.js instance as it is. */
  hlsSettings: Readonly<Record<string, boolean>>;
  loadSignal: () => AbortSignal;
  fetch: PlainFileHost['fetch'];
}
