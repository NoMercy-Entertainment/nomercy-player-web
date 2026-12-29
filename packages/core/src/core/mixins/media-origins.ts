// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { AuthConfig } from '../../types';

function originOf(url: string): string | undefined {
  try {
    const base = typeof location === 'undefined'
      ? undefined
      : location.href;

    const { origin } = new URL(url, base);

    // `data:`, `blob:` and `file:` addresses have no origin and must not match each other.
    return origin === 'null'
      ? undefined
      : origin;
  } catch {
    return undefined;
  }
}

function listedOrigins(cfg: AuthConfig): string[] {
  const raw = typeof cfg.mediaOrigins === 'function'
    ? cfg.mediaOrigins()
    : cfg.mediaOrigins;
  const entries = typeof raw === 'string'
    ? [raw]
    : [...(raw ?? [])];

  return entries.flatMap((entry) => {
    const origin = originOf(entry);

    return origin
      ? [origin]
      : [];
  });
}

// Origins are compared after parsing: a host that merely ends in a listed one
// does not match, and an unparseable url is a stranger.
function isListedOrigin(cfg: AuthConfig, url: string, baseUrl?: string): boolean {
  const target = originOf(url);

  if (!target)
    return false;

  return listedOrigins(cfg).includes(target) || (baseUrl !== undefined && originOf(baseUrl) === target);
}

/** Whether a fetch of the player may carry the token. Without `mediaOrigins` every address may. */
export function mayCarryToken(cfg: AuthConfig | undefined, url: string, baseUrl?: string): boolean {
  return cfg?.mediaOrigins === undefined || isListedOrigin(cfg, url, baseUrl);
}

// An async token yields nothing because media headers are resolved synchronously.
export function authorizeMediaOrigin(cfg: AuthConfig | undefined, url: string, baseUrl?: string): string | undefined {
  if (!cfg || cfg.mediaOrigins === undefined || cfg.bearerToken === undefined)
    return undefined;

  const token = typeof cfg.bearerToken === 'function'
    ? cfg.bearerToken()
    : cfg.bearerToken;

  if (typeof token !== 'string' || token === '')
    return undefined;

  if (!isListedOrigin(cfg, url, baseUrl))
    return undefined;

  return `Bearer ${token}`;
}
