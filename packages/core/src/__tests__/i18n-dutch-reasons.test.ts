// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { describe, expect, it } from 'vitest';
import { enTranslations } from '../i18n/en';
import { nlTranslations } from '../i18n/nl';

/** Every reason key of a bundle with the placeholders its text takes. */
function reasonPlaceholders(bundle: Record<string, string>): Record<string, string[]> {
  return Object.fromEntries(Object.entries(bundle)
    .filter(([key]) => key.startsWith('core.reason.'))
    .map(([key, text]) => [key, (text.match(/\{\w+\}/g) ?? []).sort()]));
}

describe('Dutch reason texts', () => {
  it('has every reason key of the English bundle, with the same placeholders', () => {
    expect(reasonPlaceholders(nlTranslations)).toEqual(reasonPlaceholders(enTranslations));
  });
});
