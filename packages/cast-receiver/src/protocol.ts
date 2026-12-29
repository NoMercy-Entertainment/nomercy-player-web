/** The custom message namespace the receiver listens on. The core cast-sender plugin sends to the same string. */
export const SCREEN_NAMESPACE = 'urn:x-cast:entertainment.nomercy.player';

/** `{ type: 'screen', on: true }` switches the now-playing view on, `on: false` returns to dark. */
export interface ScreenMessage {
  type: 'screen';
  on: boolean;
}

/** Receiver to sender, on the same namespace: a load or play failure. `code` is the CAF detailed error code when there is one. */
export interface ErrorMessage {
  type: 'error';
  reason: string;
  code?: number;
}

/** The sign-in data a sender carries for the app. The receiver hands it on and never logs or stores it. */
export interface CastCredentials {
  credentials: string;
  credentialsType?: string;
}

/** The sign-in data in a load or a `credentials` message, or `null` when it carries none. */
export function parseCredentials(data: unknown): CastCredentials | null {
  if (typeof data !== 'object' || data === null)
    return null;

  const { credentials, credentialsType } = data as { credentials?: unknown; credentialsType?: unknown };

  if (typeof credentials !== 'string')
    return null;

  return typeof credentialsType === 'string'
    ? {
        credentials,
        credentialsType,
      }
    : { credentials };
}

/** Returns the requested screen state, or `null` when the data is not a screen message. */
export function parseScreenMessage(data: unknown): boolean | null {
  if (typeof data !== 'object' || data === null)
    return null;

  const { type, on } = data as { type?: unknown; on?: unknown };

  return type === 'screen' && typeof on === 'boolean'
    ? on
    : null;
}
