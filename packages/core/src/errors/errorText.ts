// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { ReasonCode } from '../adapters/quality/verdicts';
import type { ITranslator } from '../adapters/translator/ITranslator';
import type { BaseEventMap } from '../types/event-map';
import type { PlayerError } from './player';
import { REASON_CODES, reasonTextKey } from '../adapters/quality/verdicts';
import {
  errorKeys,
  partKeys,
  playerProblemKey,
  viewerCodeOverrides,
} from './errorKeys';

type Failure = PlayerError | BaseEventMap['error' | 'itemFailed' | 'warning'];
type Context = NonNullable<PlayerError['context']>;
type Translator = Pick<ITranslator, 't'>;

const reasons = Object.values(REASON_CODES).flat();

function isRecord(value: unknown): value is Context {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function obstacle(error: PlayerError): ReasonCode | undefined {
  if (error.reason !== 'nothing_left')
    return error.reason;

  const because = error.context?.['because'];

  return reasons.find((reason) => reason !== 'nothing_left' && reason === because);
}

function comparison(context: Context, reason: ReasonCode): Context {
  const verdicts = context['verdicts'];

  if (!isRecord(verdicts))
    return context;

  for (const parts of Object.values(verdicts).filter(isRecord)) {
    const verdict = Object.values(parts).filter(isRecord)
      .find((part) => part['reason'] === reason);

    if (verdict)
      return verdict;
  }

  return context;
}

function variables(context: Context, reason: ReasonCode): Record<string, string> {
  const verdict = comparison(context, reason);
  const values: Context = isRecord(verdict['values'])
    ? verdict['values']
    : {};
  const result: Record<string, string> = {};

  for (const name of ['codec', 'source', 'device', 'property']) {
    const value = context[name] ?? verdict[name] ?? values[name];

    if (typeof value === 'string' && value.trim()) {
      result[name] = value.trim();
    }

    if (typeof value === 'number' && Number.isFinite(value)) {
      result[name] = String(value);
    }
  }

  return result;
}

function keyOf(code: string): string {
  if (hasKey(errorKeys, code))
    return errorKeys[code];

  // The subtitle engine brings its own codes; whichever it is, the viewer misses the subtitles.
  if (code.startsWith('libass:'))
    return errorKeys['libass:engine/crashed'];

  return playerProblemKey;
}

function hasKey<Keys extends object>(keys: Keys, name: string): name is keyof Keys & string {
  return Object.hasOwn(keys, name);
}

function fallback(reason: ReasonCode): string {
  const [part] = reason.split('_');

  if (part && hasKey(partKeys, part))
    return partKeys[part];

  return 'core.media.allDecodeFailed';
}

function sentence(player: Translator, key: string, values?: Record<string, string>): string {
  const text = player.t(key, values);

  if (text === key || /\{\w+\}/.test(text))
    return '';

  return text.trim();
}

export function errorText(this: Translator, failure: Failure): string {
  const error = 'error' in failure
    ? failure.error
    : failure;
  const reason = viewerCodeOverrides.includes(error.code)
    ? undefined
    : obstacle(error);

  if (reason) {
    const text = sentence(this, reasonTextKey(reason), variables(error.context ?? {}, reason));

    if (text)
      return text;

    return sentence(this, fallback(reason)) || sentence(this, playerProblemKey);
  }

  return sentence(this, keyOf(error.code)) || sentence(this, playerProblemKey);
}
