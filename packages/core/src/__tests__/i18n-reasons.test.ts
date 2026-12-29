// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { describe, expect, it } from 'vitest';
import { enTranslations } from '../i18n/en';

const bundles = import.meta.glob<Record<string, string>>('../i18n/*.ts', {
  eager: true,
  import: 'default',
});

const languages = Object.entries(bundles)
  .map(([path, bundle]) => ({
    language: path.replace(/^.*\/|\.ts$/g, ''),
    bundle,
  }))
  .filter(({ language }) => language !== 'en');

/** Every reason key of a bundle with the placeholders its text takes. */
function reasonPlaceholders(bundle: Record<string, string>): Record<string, string[]> {
  return Object.fromEntries(Object.entries(bundle)
    .filter(([key]) => key.startsWith('core.reason.'))
    .map(([key, text]) => [key, (text.match(/\{\w+\}/g) ?? []).sort()]));
}

describe('reason texts', () => {
  it('are there in every language of the player', () => {
    expect(languages.length).toBeGreaterThan(70);
  });

  it.each(languages)('has every reason key in $language, with the placeholders of the English text', ({ bundle }) => {
    expect(reasonPlaceholders(bundle)).toEqual(reasonPlaceholders(enTranslations));
  });
});
