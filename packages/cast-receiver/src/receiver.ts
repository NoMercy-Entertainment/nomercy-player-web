import type { BurnInOptions } from './burnIn';
import type { FeedEntry } from './feed';
import type { CastMedia, NowPlaying } from './media';
import { BurnInGuard } from './burnIn';
import { dominantColor } from './color';
import { activeEntry, parseFeedMessage } from './feed';
import { applyEntry, mediaKind, nowPlaying } from './media';
import { NowPlayingView } from './nowPlayingView';
import { parseScreenMessage, SCREEN_NAMESPACE } from './protocol';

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
        };
        addCustomMessageListener: (namespace: string, handler: Handler) => void;
        sendCustomMessage: (namespace: string, senderId: string | undefined, message: unknown) => void;
        getDeviceCapabilities: () => Record<string, boolean> | null;
        start: (options: unknown) => void;
      };
    };
    CastReceiverOptions: new () => { customNamespaces?: Record<string, string> };
    messages: { MessageType: { LOAD: string; QUEUE_UPDATE: string } };
    events: { EventType: { TIME_UPDATE: string; ERROR: string } };
    system: {
      MessageType: { JSON: string };
      DeviceCapabilities: { DISPLAY_SUPPORTED: string };
    };
  };
}

export interface ReceiverOptions {
  /** Start with the now-playing view on. Default `true` on a device with a display (a TV runs the receiver in front anyway); `false` starts dark. */
  screen?: boolean;
  /** Burn-in guard while the view is lit; `false` turns it off. */
  burnIn?: BurnInOptions | false;
  /** Picks an accent from a cover URL (`null` when it cannot). Default: a small canvas sample. */
  pickColor?: (url: string) => Promise<string | null>;
}

interface QueueItem {
  itemId?: number;
  media?: CastMedia;
}

/** Wires the receiver to CAF and starts the context. `root` holds the `<cast-media-player>` element. */
export function startReceiver(cast: CastLike, root: HTMLElement, options: ReceiverOptions = {}): void {
  const { framework } = cast;
  const context = framework.CastReceiverContext.getInstance();
  const playerManager = context.getPlayerManager();
  const capabilities = context.getDeviceCapabilities();
  const hasDisplay = capabilities?.[framework.system.DeviceCapabilities.DISPLAY_SUPPORTED] !== false;
  const player = root.querySelector<HTMLElement>('cast-media-player');
  const view = new NowPlayingView(root);
  const guard = options.burnIn === false
    ? null
    : new BurnInGuard(root, options.burnIn);
  const pickColor = options.pickColor ?? ((url: string) => dominantColor.fromUrl(url));
  const picked = new Map<string, string | null>();
  let current: CastMedia | null = null;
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

  playerManager.setMessageInterceptor(framework.messages.MessageType.LOAD, (request) => {
    try {
      const previous = current;

      current = request.media ?? null;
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
}
