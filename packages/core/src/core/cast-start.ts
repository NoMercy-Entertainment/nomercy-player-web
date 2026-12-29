// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** What a cast start needs, shared by `transferTo('cast')` and the cast sender plugin. */

import type { CastConfig, CastCredentials } from '../types';

/** The library's own receiver (packages/cast-receiver); `'CC1AD845'` selects Google's Default Media Receiver. */
export const DEFAULT_CAST_RECEIVER_APP_ID = '67363BCF';

/** The receiver app id for a cast config: the consumer's own, or the library default. */
export function castReceiverAppId(cfg: Pick<CastConfig, 'receiverApplicationId'> | undefined): string {
  return cfg?.receiverApplicationId ?? DEFAULT_CAST_RECEIVER_APP_ID;
}

/** A longer wait for the app's sign-in function would use up the tap the device picker needs. */
const CREDENTIALS_ANSWER_MS = 4000;

interface StartContext {
  setOptions?: (options: Record<string, unknown>) => void;
  setLaunchCredentialsData?: (data: unknown) => void;
}

interface SdkGlobal {
  cast?: { framework?: { CastContext?: { getInstance: () => StartContext } } };
  chrome?: {
    cast?: {
      AutoJoinPolicy?: Record<string, string>;
      CredentialsData?: new (credentials: string, credentialsType?: string) => unknown;
    };
  };
}

// The Cast SDK puts `cast` and `chrome` on globalThis; neither is in the lib types.
const sdk = (): SdkGlobal => globalThis as SdkGlobal;

const POLICY_KEYS: Record<NonNullable<CastConfig['autoJoinPolicy']>, string> = {
  'origin-scoped': 'ORIGIN_SCOPED',
  'tab-and-origin-scoped': 'TAB_AND_ORIGIN_SCOPED',
  'page-scoped': 'PAGE_SCOPED',
};

/** The receiver id each context was last given, so a later start keeps it. */
const appIds = new WeakMap<object, string>();

/** Give the SDK the config's options. This also clears launch credentials set earlier. */
export function configureCastContext(cfg: CastConfig | undefined, receiverApplicationId?: string): void {
  const context = sdk().cast?.framework?.CastContext?.getInstance();

  if (!context?.setOptions) return;

  const id = receiverApplicationId ?? appIds.get(context) ?? castReceiverAppId(cfg);

  appIds.set(context, id);

  context.setOptions({
    receiverApplicationId: id,
    autoJoinPolicy: sdk().chrome?.cast?.AutoJoinPolicy?.[POLICY_KEYS[cfg?.autoJoinPolicy ?? 'origin-scoped']],
    resumeSavedSession: cfg?.resumeSavedSession ?? true,
    androidReceiverCompatible: cfg?.androidReceiverCompatible ?? false,
  });
}

export interface CastSignIn {
  signIn?: CastCredentials | undefined;
  /** The app's function threw or did not answer. Its error is dropped: it may hold the token. */
  failed: boolean;
}

/** Ask the app for its sign-in data. Never rejects. */
export async function askCastCredentials(cfg: CastConfig | undefined): Promise<CastSignIn> {
  const ask = cfg?.credentials;

  if (!ask)
    return { failed: false };

  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error('cast credentials late')), CREDENTIALS_ANSWER_MS);
  });

  try {
    const signIn = await Promise.race([Promise.resolve().then(ask), late]);

    return {
      signIn,
      failed: false,
    };
  } catch {
    return { failed: true };
  } finally {
    clearTimeout(timer);
  }
}

/** Options first, then the sign-in data: both must be set before the device picker opens. */
export async function prepareCastStart(cfg: CastConfig | undefined, receiverApplicationId?: string): Promise<CastSignIn> {
  configureCastContext(cfg, receiverApplicationId);

  const answer = await askCastCredentials(cfg);
  const CredentialsData = sdk().chrome?.cast?.CredentialsData;

  if (answer.signIn && CredentialsData) {
    sdk().cast?.framework?.CastContext?.getInstance().setLaunchCredentialsData?.(
      new CredentialsData(answer.signIn.credentials, answer.signIn.credentialsType),
    );
  }

  return answer;
}
