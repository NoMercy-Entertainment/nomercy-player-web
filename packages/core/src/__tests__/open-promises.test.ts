// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** A stream attach() and a prime wait end with their source. */

import { describe, expect, it, vi } from 'vitest';

import { primeSecondaryElement } from '../adapters/media-element/helpers';
import { nativeFactory } from '../adapters/stream/native';

/** `'open'` when the promise has not settled after a short wait. */
function outcome(work: Promise<unknown>): Promise<'resolved' | 'rejected' | 'open'> {
  return Promise.race([
    work.then(() => 'resolved' as const, () =>
      'rejected' as const),
    new Promise<'open'>((resolve) => setTimeout(resolve, 100, 'open')),
  ]);
}

describe('open waits', () => {
  it('native attach() settles on detach()', async () => {
    const element = document.createElement('audio');

    vi.spyOn(element, 'load').mockImplementation(() => {});

    const source = nativeFactory.create({ url: 'https://example.test/a.mp3' });
    const attaching = source.attach(element);

    source.detach();

    expect(await outcome(attaching)).toBe('resolved');
    expect(source.state()).toBe('idle');
  });

  it('primeSecondaryElement() fails with the element', async () => {
    const element = document.createElement('audio');
    const priming = primeSecondaryElement(element);

    element.dispatchEvent(new Event('error'));

    expect(await outcome(priming)).toBe('rejected');
  });
});
