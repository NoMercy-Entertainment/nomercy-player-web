// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { BackendHost } from './backend-host';
import type { BackendEventPayload } from './IVideoBackend';
import { hlsFatalError } from './stream-failure';

/** Resolves when the element knows its source, and rejects when that source fails first. */
export function waitForLoadedMetadata({ backend, element }: BackendHost): Promise<void> {
  if (element().readyState >= 1 /* HAVE_METADATA */)
    return Promise.resolve();

  return new Promise<void>((resolve, reject) => {
    let onLoad: () => void;
    let onElementError: () => void;
    let onStreamError: (data?: BackendEventPayload['stream:error']) => void;

    const cleanup = (): void => {
      element().removeEventListener('loadedmetadata', onLoad);
      element().removeEventListener('error', onElementError);
      backend.off('stream:error', onStreamError);
    };

    onLoad = (): void => { cleanup(); resolve(); };

    onElementError = (): void => {
      cleanup();
      reject(element().error ?? new Error('media element error'));
    };

    // HLS.js fatal errors (e.g. MANIFEST_INCOMPATIBLE_CODECS, network
    // exhaustion) are emitted on the backend's EventEmitter — they never
    // reach the DOM element's `error` event because they originate in the
    // HLS.js pipeline before any media element interaction. Without this
    // listener the waitForLoadedMetadata promise would hang indefinitely,
    // leaving load() suspended and the error invisible to the consumer.
    onStreamError = (data?: BackendEventPayload['stream:error']): void => {
      if (data?.fatal) {
        cleanup();

        reject(hlsFatalError(data));
      }
    };

    element().addEventListener('loadedmetadata', onLoad, { once: true });
    element().addEventListener('error', onElementError, { once: true });
    backend.on('stream:error', onStreamError);
  });
}
