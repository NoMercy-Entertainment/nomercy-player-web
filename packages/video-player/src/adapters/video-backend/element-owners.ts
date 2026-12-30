// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { BackendCalls } from './backend-host';

/** The backend whose source is on each element. */
export const elementOwners = new WeakMap<HTMLVideoElement, BackendCalls>();

/** Elements a player made for itself. They leave with that player, so the next one never takes them over. */
export const createdElements = new WeakSet<HTMLVideoElement>();

/** The page's own video element in `container`, or a new one, as its first child. */
export function elementIn(container: HTMLElement): { element: HTMLVideoElement; ownsElement: boolean } {
  const existing = [...container.querySelectorAll('video')]
    .find((video) => !createdElements.has(video));

  let element: HTMLVideoElement;
  let ownsElement: boolean;

  if (existing) {
    element = existing;
    ownsElement = false;
  } else {
    element = container.ownerDocument.createElement('video');
    element.playsInline = true;
    ownsElement = true;
    createdElements.add(element);
  }

  if (element !== container.firstChild) {
    container.prepend(element);
  }

  return {
    element,
    ownsElement,
  };
}
