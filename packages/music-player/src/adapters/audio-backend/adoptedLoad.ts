// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { EventEmitter } from '@nomercy-entertainment/nomercy-player-core';
import type { BackendEventPayload, IAudioBackend } from './IAudioBackend';

type AdoptingBackend = EventEmitter<BackendEventPayload> & Pick<IAudioBackend, 'duration' | 'kind'>;

/** The slot loaded before its element was bridged, so listeners get the events of that load now. */
export function announceAdoptedLoad(backend: AdoptingBackend, url: string): void {
  backend.emit('backend:loading', {
    url,
    kind: backend.kind,
  });

  backend.emit('loadstart', undefined);
  backend.emit('loadedmetadata', undefined);
  backend.emit('canplay', undefined);

  backend.emit('backend:loaded', {
    url,
    kind: backend.kind,
    duration: backend.duration(),
  });
}
