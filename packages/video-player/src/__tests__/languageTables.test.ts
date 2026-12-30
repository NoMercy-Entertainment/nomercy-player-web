// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { expect, it } from 'vitest';
import englishLabels from '../../public/locales/en.json';
import { titleTokenTranslations } from '../plugins/desktop-ui/i18n/token-bundle';

it('every player language table contains clean viewer text', () => {
  const bundles = import.meta.glob<Record<string, string>>([
    '../../../*/src/**/i18n/*.ts',
    '!**/token-bundle.ts',
    '../../../*/public/locales/*.json',
  ], { eager: true, import: 'default' });
  const problems: string[] = [];
  // Public locale JSON uses English labels as keys, including "Audio" and "S".
  const labels = new Set(Object.entries(englishLabels).filter(([key, value]) => key === value).map(([key]) => key));

  function check(file: string, table: Record<string, string>): void {
    for (const [key, text] of Object.entries(table)) {
      const label = file.endsWith('.json') && labels.has(key);
      const rawKey = text.trim() === key && !label;

      if (!text.trim() || rawKey || /\\|&(?:#\d+|#x[\da-f]+|[a-z]+);/i.test(text)) {
        problems.push(`${file} ${key}: ${text}`);
      }
    }
  }

  expect(Object.keys(bundles).length).toBeGreaterThan(0);

  for (const [file, table] of Object.entries(bundles)) {
    check(file, table);
  }

  for (const [language, table] of Object.entries(titleTokenTranslations)) {
    check(`desktop-ui/i18n/token-bundle.ts (${language})`, table);
  }

  const count = Object.keys(bundles).length + Object.keys(titleTokenTranslations).length;

  expect(problems, `${problems.length} broken texts in ${count} tables\n${problems.join('\n')}`).toEqual([]);
});
