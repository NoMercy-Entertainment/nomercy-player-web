import type { Credits, EndingLabels } from '@video/endingActions';
import type { BurnInOptions } from './burnIn';
import type { FeedEntry } from './feed';
import type { CastMedia, NowPlaying } from './media';
import type { CastCredentials } from './protocol';
import { mountEndingActions } from '@video/endingActions';
import { BurnInGuard } from './burnIn';
import { dominantColor } from './color';
import { activeEntry, parseFeedMessage } from './feed';
import { applyEntry, mediaKind, nowPlaying } from './media';
import { NowPlayingView } from './nowPlayingView';
import { parseCredentials, parseScreenMessage, SCREEN_NAMESPACE } from './protocol';

/** How long the app's sign-in may take before the load is refused. */
const SIGN_IN_MS = 30_000;

type Handler = (event: any) => any;

/** The slice of `cast` (the CAF receiver SDK global) the receiver uses. */
export interface CastLike {
  framework: {
    CastReceiverContext: {
      getInstance: () => {
        getPlayerManager: () => {
          setMessageInterceptor: (type: string, handler: Handler) => void;
          addEventListener: (type: string, handler: Handler) => void;
          getDurationSec: () => number;
          addSupportedMediaCommands?: (commands: number, broadcastStatus: boolean) => void;
        };
        addCustomMessageListener: (namespace: string, handler: Handler) => void;
        sendCustomMessage: (namespace: string, senderId: string | undefined, message: unknown) => void;
        getDeviceCapabilities: () => Record<string, boolean> | null;
        start: (options: unknown) => void;
      };
    };
    CastReceiverOptions: new () => { customNamespaces?: Record<string, string> };
    messages: {
      MessageType: { LOAD: string; QUEUE_UPDATE: string };
      Command?: { EDIT_TRACKS: number; PLAYBACK_RATE: number };
    };
    events: { EventType: { TIME_UPDATE: string; ERROR: string } };
    system: {
      MessageType: { JSON: string };
      DeviceCapabilities: { DISPLAY_SUPPORTED: string };
    };
  };
}

export interface ReceiverOptions {
  /** The sender or host supplies the interval and available actions for this item. */
  credits?: (media: CastMedia) => Credits | undefined;
  endingLabels?: EndingLabels;
  /** Start with the now-playing view on. Default `true` on a device with a display (a TV runs the receiver in front anyway); `false` starts dark. */
  screen?: boolean;
  /** Burn-in guard while the view is lit; `false` turns it off. */
  burnIn?: BurnInOptions | false;
  /** Picks an accent from a cover URL (`null` when it cannot). Default: a small canvas sample. */
  pickColor?: (url: string) => Promise<string | null>;
  /** Signs the app in; `load` is absent for a renewal. `false`, a throw or 30 s of silence refuses the load. */
  signIn?: (credentials: CastCredentials, load?: unknown) => boolean | Promise<boolean>;
}

export interface Receiver {
  /** Asks the senders for new sign-in data, for when the app's server refuses the one it has. */
  requestCredentials: () => void;
  /** Tells every sender that loading or playing failed. */
  reportError: (reason: string, code?: number) => void;
}

interface QueueItem {
  itemId?: number;
  media?: CastMedia;
  activeTrackIds?: number[];
}

/** Google's `queueData`, as far as the receiver reads it. */
interface QueueList {
  items: QueueItem[];
  startIndex?: number;
}

const FILE_ENDING = /\.(?:m3u8|mpd|mp4|mkv|webm|m4v|ts|mov|mp3|flac|m4a|aac|ogg|opus|wav)$/i;

/** One file under a new address: a renewed token changes only the query. */
function samePlace(held: string | undefined, sent: string | undefined): boolean {
  if (held === undefined || sent === undefined)
    return false;

  if (held === sent)
    return true;

  const path = sent.split('?')[0] ?? '';

  return FILE_ENDING.test(path) && held.split('?')[0] === path;
}

/** A load of an item of `held` gets the list put back on it, so the next item still follows. */
function queueOf(request: any, held: QueueList | null): QueueList | null {
  const sent = request.queueData as QueueList | undefined;

  if (sent?.items?.length)
    return sent;

  const media = request.media as CastMedia | undefined;
  const at = held?.items.findIndex((item) => samePlace(item.media?.contentId, media?.contentId)) ?? -1;

  if (held === null || media === undefined || at < 0)
    return null;

  const items = held.items.map((item, index) =>
    index === at
      ? {
          ...item,
          media,
          activeTrackIds: request.activeTrackIds,
        }
      : item);

  request.queueData = {
    ...held,
    items,
    startIndex: at,
  };

  return request.queueData as QueueList;
}

/** `false` when the app refuses, throws or does not answer in time. */
async function signedIn(
  signIn: NonNullable<ReceiverOptions['signIn']>,
  credentials: CastCredentials,
  load?: unknown,
): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<boolean>((done) => {
    timer = setTimeout(done, SIGN_IN_MS, false);
  });

  try {
    return await Promise.race([Promise.resolve(signIn(credentials, load)), late]);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** Wires the receiver to CAF and starts the context. `root` holds the `<cast-media-player>` element. */
export function startReceiver(cast: CastLike, root: HTMLElement, options: ReceiverOptions = {}): Receiver {
  const { framework } = cast;
  const context = framework.CastReceiverContext.getInstance();
  const playerManager = context.getPlayerManager();
  const capabilities = context.getDeviceCapabilities();
  const hasDisplay = capabilities?.[framework.system.DeviceCapabilities.DISPLAY_SUPPORTED] !== false;
  const player = root.querySelector<HTMLElement>('cast-media-player');
  const updateEnding = hasDisplay && options.credits
    ? mountEndingActions(root, true, options.endingLabels)
    : undefined;
  const view = new NowPlayingView(root);
  const guard = options.burnIn === false
    ? null
    : new BurnInGuard(root, options.burnIn);
  const pickColor = options.pickColor ?? ((url: string) => dominantColor.fromUrl(url));
  const picked = new Map<string, string | null>();
  let current: CastMedia | null = null;
  let queued: QueueList | null = null;
  let duration = 0;
  let screen = hasDisplay && options.screen !== false;
  let feed: FeedEntry[] = [];
  let live: FeedEntry | null = null;
  let applied = -1;
  let clock = 0;
  let range: NowPlaying['range'] = null;
  let shownCover = '';

  const render = (): void => {
    const kind = current === null
      ? 'idle'
      : mediaKind(current);

    root.dataset['kind'] = kind;

    root.dataset['screen'] = screen
      ? 'on'
      : 'off';

    if (player) {
      player.hidden = kind !== 'video';
    }

    view.element.hidden = !hasDisplay || kind !== 'audio';

    if (screen && kind === 'audio') {
      guard?.start();
    } else {
      guard?.stop();
    }
  };

  const accentFromCover = (info: NowPlaying): void => {
    shownCover = info.cover;

    if (info.themeColor || info.brand?.accent || info.cover === '') return;

    const url = info.cover;

    const apply = (color: string | null): void => {
      if (color !== null && shownCover === url) {
        view.accent(color);
      }
    };

    if (picked.has(url)) {
      apply(picked.get(url) ?? null);

      return;
    }

    void pickColor(url).then((color) => {
      picked.set(url, color);
      apply(color);
    });
  };

  const show = (): void => {
    if (!hasDisplay || current === null) return;

    const base = nowPlaying(current);
    const entry = live ?? feed[applied];
    const info = entry
      ? applyEntry(base, entry)
      : base;

    range = info.range;
    view.reset();
    view.show(info);
    accentFromCover(info);
    guard?.poke();
  };

  const reportError = (reason: string, code?: number): void => {
    try {
      context.sendCustomMessage(SCREEN_NAMESPACE, undefined, code === undefined
        ? {
            type: 'error',
            reason,
          }
        : {
            type: 'error',
            reason,
            code,
          });
    } catch { /* no sender connected: drop. */ }
  };

  const load = (request: any): any => {
    try {
      const previous = current;

      updateEnding?.(0);

      queued = queueOf(request, queued);
      current = request.media ?? queued?.items[queued.startIndex ?? 0]?.media ?? null;
      duration = current?.duration ?? 0;

      // A feed sent before the first load (a sender feeds on connect) belongs to that load.
      if (previous !== null && current?.contentId !== previous.contentId) {
        feed = [];
        live = null;
        applied = -1;
      }

      show();
      render();
    } catch (error) {
      reportError(error instanceof Error
        ? error.message
        : 'load-failed');
    }

    return request;
  };

  // The SDK changes tracks and speed itself; senders only offer it when the receiver says it takes it.
  const commands = framework.messages.Command;

  if (commands) {
    playerManager.addSupportedMediaCommands?.(commands.EDIT_TRACKS | commands.PLAYBACK_RATE, false);
  }

  playerManager.setMessageInterceptor(framework.messages.MessageType.LOAD, (request) => {
    const credentials = parseCredentials(request);

    if (credentials === null || !options.signIn)
      return load(request);

    return signedIn(options.signIn, credentials, request).then((ok) => {
      if (ok)
        return load(request);

      reportError('sign-in-failed');

      return null;
    });
  });

  playerManager.setMessageInterceptor(framework.messages.MessageType.QUEUE_UPDATE, (request) => {
    const items: QueueItem[] = request.items ?? [];
    const update = items.find((item) => item.media?.contentId !== undefined && item.media.contentId === current?.contentId);

    if (update?.media && current) {
      current = {
        ...current,
        ...update.media,
        metadata: {
          ...current.metadata,
          ...update.media.metadata,
        },
        customData: {
          ...current.customData,
          ...update.media.customData,
        },
      };

      show();
    }

    return request;
  });

  playerManager.addEventListener(framework.events.EventType.TIME_UPDATE, (event) => {
    if (!hasDisplay || current === null) return;

    clock = event.currentMediaTime ?? 0;

    if (mediaKind(current) === 'video') {
      updateEnding?.(clock, options.credits?.(current));
    }

    const index = activeEntry(feed, clock);

    if (live === null && index !== applied) {
      applied = index;
      show();
    }

    view.progress(clock, duration || playerManager.getDurationSec(), range);
  });

  playerManager.addEventListener(framework.events.EventType.ERROR, (event) => {
    const code = typeof event?.detailedErrorCode === 'number'
      ? event.detailedErrorCode
      : undefined;

    reportError(String(event?.reason ?? (code === undefined
      ? 'unknown'
      : `error-${code}`)), code);
  });

  context.addCustomMessageListener(SCREEN_NAMESPACE, (event) => {
    // Sign-in comes first: a receiver without a display needs it too.
    const credentials = event.data?.type === 'credentials'
      ? parseCredentials(event.data)
      : null;

    if (credentials !== null) {
      if (options.signIn) {
        void signedIn(options.signIn, credentials);
      }

      return;
    }

    if (!hasDisplay) return;

    const on = parseScreenMessage(event.data);

    if (on !== null) {
      screen = on;
      render();
      guard?.poke();

      return;
    }

    const message = parseFeedMessage(event.data);

    if (message?.type === 'feed') {
      feed = message.entries;
      live = null;
      applied = activeEntry(feed, clock);
      show();
    } else if (message?.type === 'live') {
      live = message.entry;
      show();
    }
  });

  const startOptions = new framework.CastReceiverOptions();

  startOptions.customNamespaces = { [SCREEN_NAMESPACE]: framework.system.MessageType.JSON };
  render();
  context.start(startOptions);

  return {
    requestCredentials: () => {
      try {
        context.sendCustomMessage(SCREEN_NAMESPACE, undefined, { type: 'credentials' });
      } catch { /* no sender connected: drop. */ }
    },
    reportError,
  };
}
