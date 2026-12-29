// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('the receiver page another app casts to', () => {
  it('cast-behavior 55: the page title names no app', () => {
    const page = readFileSync('index.html', 'utf8');

    expect(/<title>(.*)<\/title>/u.exec(page)?.[1]).toBe('Cast Receiver');
  });
});

describe('the receiver in a Cast device browser', () => {
  it('cast-behavior 43: the page is built for Chrome 80, so no newer syntax than ES2019', () => {
    const config = readFileSync('vite.config.ts', 'utf8');

    expect(/target: '(.*)'/u.exec(config)?.[1]).toBe('es2019');
  });
});
