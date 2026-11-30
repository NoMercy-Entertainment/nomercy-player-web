import type { CastMedia } from './media';
import { mediaKind, nowPlaying } from './media';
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
        getDeviceCapabilities: () => Record<string, boolean> | null;
        start: (options: unknown) => void;
      };
    };
    CastReceiverOptions: new () => { customNamespaces?: Record<string, string> };
    messages: { MessageType: { LOAD: string; QUEUE_UPDATE: string } };
    events: { EventType: { TIME_UPDATE: string } };
    system: {
      MessageType: { JSON: string };
      DeviceCapabilities: { DISPLAY_SUPPORTED: string };
    };
  };
}

export interface ReceiverOptions {
  /** Start with the now-playing view on. Default `false`: dark until a screen message asks for it. */
  screen?: boolean;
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
  let current: CastMedia | null = null;
  let duration = 0;
  let screen = hasDisplay && options.screen === true;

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
  };

  playerManager.setMessageInterceptor(framework.messages.MessageType.LOAD, (request) => {
    current = request.media ?? null;
    duration = current?.duration ?? 0;
    view.reset();

    if (hasDisplay && current) {
      view.show(nowPlaying(current));
    }

    render();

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

      if (hasDisplay) {
        view.show(nowPlaying(current));
      }
    }

    return request;
  });

  playerManager.addEventListener(framework.events.EventType.TIME_UPDATE, (event) => {
    if (!hasDisplay || current === null) return;

    view.progress(event.currentMediaTime ?? 0, duration || playerManager.getDurationSec());
  });

  context.addCustomMessageListener(SCREEN_NAMESPACE, (event) => {
    const on = parseScreenMessage(event.data);

    if (on === null || !hasDisplay) return;

    screen = on;
    render();
  });

  const startOptions = new framework.CastReceiverOptions();

  startOptions.customNamespaces = { [SCREEN_NAMESPACE]: framework.system.MessageType.JSON };
  render();
  context.start(startOptions);
}
