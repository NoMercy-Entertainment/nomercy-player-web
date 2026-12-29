// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { ILifecycleRegistry } from '../../adapters/lifecycle-registry/ILifecycleRegistry';
import type { RetryConfig } from '../../errors';
import type { AuthConfig, BasePlayerConfig, IPlayer } from '../../types';
import type { AuthFetchOptions } from '../auth-fetch';
import { authFetch } from '../auth-fetch';
import { transportOptions } from '../auth-fetch/transport';

/**
 * Options accepted by `Plugin.fetch<T>(url, options)`.
 * The discriminated `responseType` controls how the response body is decoded.
 * `pluginId` is injected internally — plugin authors never set it. `scope` is
 * author-settable and defaults to `'plugin'`; pass `'player'` for the global
 * `fetch:*` telemetry names or `'silent'` to emit nothing.
 */
interface FetchHttp {
  signal?: AbortSignal;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD';
  body?: BodyInit;
  headers?: Record<string, string>;
  timeoutMs?: number;
  retry?: RetryConfig;
  scope?: 'plugin' | 'player' | 'silent';
  /** `false` skips the player's auth (bearer, headers, transformUrl, signRequest, 401 refresh). */
  auth?: false;
}

export type FetchOptions<T> =
	| (FetchHttp & { responseType?: 'text'; parser?: (raw: string) => T }) |
	(FetchHttp & { responseType: 'json' }) |
	(FetchHttp & { responseType: 'arrayBuffer' });

type InternalFetchOptions<T> = AuthFetchOptions<T> & {
  pluginId: string;
  scope: 'plugin' | 'player' | 'silent';
};

/** Structural view of the player state `pluginFetch` reads. */
type PluginFetchPlayer = IPlayer & {
  options?: BasePlayerConfig;
  _baseUrl?: string | undefined;
  _rawAuth?: () => AuthConfig | undefined;
  emit: (event: string, data?: unknown) => void;
};

/** State `pluginFetch` needs from the calling plugin. */
interface PluginFetchHost {
  id: string;
  lifecycle: ILifecycleRegistry;
  player: PluginFetchPlayer;
}

/**
 * Auth-aware fetch shared by every plugin. Gathers the live/config auth, scopes
 * telemetry events, and binds the request to the plugin's lifecycle so it aborts
 * on `dispose()`. Backs `Plugin.fetch()`.
 */
export function pluginFetch<T = string>(host: PluginFetchHost, url: string, options?: FetchOptions<T>): Promise<T> {
  const ctrl = host.lifecycle.abortable();
  const config = host.player.options ?? {};
  const { auth: authOption, ...restOptions } = options ?? {};
  const authless = authOption === false;
  const liveAuth = authless
    ? undefined
    : host.player._rawAuth?.();
  const auth = authless
    ? undefined
    : (liveAuth ?? config.auth);
  const scope = options?.scope ?? 'plugin';
  const fetchOpts: InternalFetchOptions<T> = {
    ...restOptions,
    url,
    ...(auth !== undefined
      ? { auth }
      : {}),
    ...transportOptions(config, host.player._baseUrl),
    ...(authless
      ? {}
      : { liveAuth: () => host.player._rawAuth?.() ?? config.auth }),
    signal: ctrl.signal,
    pluginId: host.id,
    scope,
    emit: (event: string, data: unknown) => host.player.emit(event, data),
  };

  const signal = options?.signal;
  const abort = () => ctrl.abort();

  if (signal?.aborted) {
    abort();
  } else {
    signal?.addEventListener('abort', abort, { once: true });
  }

  return authFetch<T>(fetchOpts).finally(() => signal?.removeEventListener('abort', abort));
}
