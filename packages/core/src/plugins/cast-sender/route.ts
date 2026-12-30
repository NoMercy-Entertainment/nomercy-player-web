import type { AudioTrack } from '../../types';
import type { CastFeedEntry, CastRemoteSession } from './index';

export interface CastLaunch {
  media: {
    contentId: string;
    contentType: string;
    metadata: { title?: string; deviceName: string };
  };
  currentTime: number;
  autoplay: boolean;
  customData?: {
    server_id?: string;
    audio?: AudioTrack;
    resume?: boolean;
  };
  queueData?: {
    items: Array<{ media: CastLaunch['media']; itemId: number }>;
    startIndex: number;
  };
}

export interface CastConnection extends Omit<CastRemoteSession, 'loadCurrentItem'> {
  deviceName: string;
  loadMedia: (request: CastLaunch) => Promise<void>;
  stop: () => void;
  getVolume?: () => number | undefined;
  setVolume?: (level: number) => Promise<void>;
  onExit?: (exit: () => void) => () => void;
  feed?: (entries: readonly CastFeedEntry[]) => void;
  pushLive?: (entry: CastFeedEntry) => void;
}

export interface CastRoute {
  wake?: (signal: AbortSignal) => Promise<boolean>;
  open: (signal: AbortSignal) => Promise<CastConnection>;
}

export interface CastSenderIdentity {
  userId: string;
  senderId: string;
}

const owners = new Map<string, () => void>();

export function claim(identity: CastSenderIdentity | undefined, stop: () => void): () => void {
  if (!identity)
    return () => {};

  const key = JSON.stringify([identity.userId, identity.senderId]);

  owners.get(key)?.();
  owners.set(key, stop);

  return () => {
    if (owners.get(key) === stop) {
      owners.delete(key);
    }
  };
}

const ATTEMPTS = 3;
const ATTEMPT_MS = 1500;

async function attempt(route: CastRoute, signal: AbortSignal): Promise<boolean> {
  if (!route.wake)
    return true;

  const controller = new AbortController();
  const cancel = (): void => controller.abort();
  const expired = new Promise<boolean>((resolve) => {
    controller.signal.onabort = () => resolve(false);
  });
  const timer = setTimeout(cancel, ATTEMPT_MS);

  signal.onabort = cancel;

  try {
    return await Promise.race([route.wake(controller.signal), expired]);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
    signal.onabort = null;
  }
}

export async function wakeRoute(route: CastRoute, signal: AbortSignal): Promise<boolean> {
  for (let i = 0; i < ATTEMPTS && !signal.aborted; i++) {
    if (await attempt(route, signal))
      return true;
  }

  return false;
}
