import { browserPolicyError, BrowserPolicyError } from './policy';

export function isOutputError(cause: unknown): cause is Error {
  return cause instanceof Error || cause instanceof DOMException;
}

export function unsupportedOutput(): BrowserPolicyError {
  return browserPolicyError(
    'core:policy/setSinkIdUnsupported',
    'The sound output cannot be changed on this device.',
  );
}

export function outputFailure(cause: Error): BrowserPolicyError {
  if (cause instanceof BrowserPolicyError)
    return cause;

  const reason = cause.name;

  switch (reason) {
    case 'InvalidStateError':
    case 'SecurityError':
      return browserPolicyError(
        'core:policy/audioOutputBlocked',
        'The browser blocked the sound output change.',
      );
    case 'NotAllowedError':
      return browserPolicyError(
        'core:policy/audioOutputPermissionDenied',
        'Permission to use this sound output was denied.',
      );
    case 'NotFoundError':
      return browserPolicyError(
        'core:policy/audioOutputGone',
        'This sound output is no longer available.',
      );
    case 'NotSupportedError':
      return unsupportedOutput();
    default:
      return browserPolicyError(
        'core:policy/audioOutputFailed',
        'The sound output could not be changed.',
        { context: { reason } },
      );
  }
}
