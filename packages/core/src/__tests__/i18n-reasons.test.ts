// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import { describe, expect, it } from 'vitest';
import { REASON_CODES, reasonTextKey } from '../adapters/quality/verdicts';
import { errorKeys, partKeys, playerProblemKey, playerProblems } from '../errors/errorKeys';
import { enTranslations } from '../i18n/en';

const bundles = import.meta.glob<Record<string, string>>('../i18n/*.ts', {
  eager: true,
  import: 'default',
});

const languages = Object.entries(bundles).map(([path, bundle]) => ({
  language: path.replace(/^.*\/|\.ts$/g, ''),
  bundle,
}));

const sources = import.meta.glob<string>([
  '../**/*.ts',
  '../../../video-player/src/**/*.ts',
  '../../../music-player/src/**/*.ts',
  '!**/__tests__/**',
  '!**/*.test.ts',
  '!**/errorKeys.ts',
  '!**/i18n/**',
], {
  eager: true,
  query: '?raw',
  import: 'default',
});

const keys = new Set([
  ...Object.values(REASON_CODES).flat().map(reasonTextKey),
  ...Object.values(errorKeys),
  ...Object.values(partKeys),
  playerProblemKey,
]);

function codesIn(text: string): string[] {
  // A code in a doc comment is an example, not a code a player writes.
  const source: string = text.replaceAll(/^\s*(?:\/\*|\*|\/\/).*$/gm, '');
  const literal = /['"`]([\w-]+:[\w-]+\/[\w-]+|core:not-implemented)['"`]/g;
  const stages = /_runStage\(self, '(\w+)'/g;

  return [
    ...Array.from(source.matchAll(literal), (match) =>
      match[1] ?? ''),
    ...Array.from(source.matchAll(stages), (match) =>
      `core:lifecycle/${match[1]}-failed`),
  ];
}

/** Every reason key of a bundle with the placeholders its text takes. */
function reasonPlaceholders(bundle: Record<string, string>): Record<string, string[]> {
  return Object.fromEntries(Object.entries(bundle)
    .filter(([key]) => key.startsWith('core.reason.'))
    .map(([key, text]) => [key, (text.match(/\{\w+\}/g) ?? []).sort()]));
}

describe('reason texts', () => {
  it('are there in every language of the player', () => {
    expect(languages).toHaveLength(79);
  });

  it('classifies the codes in core and both players', () => {
    const covered = new Set<string>([...Object.keys(errorKeys), ...playerProblems]);
    const codes = new Set(Object.values(sources).flatMap(codesIn));

    expect(covered.size).toBe(Object.keys(errorKeys).length + playerProblems.length);
    expect(codes).toContain('cast:session/lost');
    expect(codes).toContain('core:not-implemented');
    expect(codes).toContain('plugin:twitch/stream-unavailable');
    expect(codes).toContain('plugin:lyrics/fetch-failed');
    expect([...codes].filter((code) => !covered.has(code))).toEqual([]);
  });

  it.each(languages)('translates every viewer key in $language', ({ bundle }) => {
    expect([...keys].filter((key) => !bundle[key]?.trim())).toEqual([]);
  });

  it('uses plain English for viewer messages', () => {
    const forbidden = /\b(?:does not play|browser|codec|decoder|manifest|plugin|license)\b/i;
    const violations = [...keys].filter((key) =>
      forbidden.test(enTranslations[key]?.replace('{codec}', '') ?? ''));

    expect(violations).toEqual([]);
  });

  it.each(languages)('has every reason key in $language, with the placeholders of the English text', ({ bundle }) => {
    expect(reasonPlaceholders(bundle)).toEqual(reasonPlaceholders(enTranslations));
  });
});
