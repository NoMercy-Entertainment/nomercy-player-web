import type { Credits, EndingLabels } from '@video/endingActions';
import type { BurnInOptions } from './burnIn';
import type { FeedEntry } from './feed';
import type { AudioChoice, ReceiverProgress, ReceiverTrack } from './handoff';
import type { CastMedia, NowPlaying } from './media';
import type { CastCredentials } from './protocol';
import { mountEndingActions } from '@video/endingActions';
import { BurnInGuard } from './burnIn';
import { dominantColor } from './color';
import { activeEntry, parseFeedMessage } from './feed';
import { bestAudio, saveProgress, selectAudio } from './handoff';
import { applyEntry, mediaKind, nowPlaying } from './media';
import { NowPlayingView } from './nowPlayingView';
import { parseCredentials, parseScreenMessage, SCREEN_NAMESPACE } from './protocol';
import { coverSwap } from './videoSwap';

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
          getMediaElement?: () => HTMLMediaElement | null;
          play?: () => void;
          getAudioTracksManager?: () => {
            getTracks: () => ReceiverTrack[];
            setActiveById: (id: number) => void;
          };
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
      MessageType: {
        LOAD: string;
        QUEUE_UPDATE: string;
        SEEK?: string;
        STOP?: string;
      };
      Command?: { EDIT_TRACKS: number; PLAYBACK_RATE: number };
    };
    events: {
      EventType: {
        TIME_UPDATE: string;
        ERROR: string;
        PLAYER_LOAD_COMPLETE?: string;
      };
    };
    system: {
      MessageType: { JSON: string };
      DeviceCapabilities: { DISPLAY_SUPPORTED: string };
    };
  };
}

export interface ReceiverOptions {
  /** Scoped by the host to the signed-in viewer and series. */
  progress?: ReceiverProgress;
  /** Authorize and activate a sender's server after sign-in, before playback. */
  selectServer?: (serverId: string) => boolean;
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
  dispose: () => void;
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

  if (sent?.items) {
    const index = sent.startIndex ?? 0;
    const selected = sent.items[index];
    const items = sent.items.filter((item) => item.media?.contentId?.trim());

    if (items.length !== sent.items.length) {
      sent.items = items;

      sent.startIndex = selected
        ? Math.max(0, items.indexOf(selected))
        : 0;
    }

    return sent;
  }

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
  let disposed = false;
  let turn = 0;
  let furthest = 0;
  let uncover: (() => void) | undefined;
  let preview: HTMLProgressElement | undefined;
  let pendingAudio: { choice: AudioChoice; play: boolean } | undefined;
  const complete = framework.events.EventType.PLAYER_LOAD_COMPLETE;

  const flush = (): void => {
    if (!queued || !current) return;

    saveProgress(options.progress, {
      index: queued.startIndex ?? 0,
      seconds: furthest,
    });
  };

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
      if (!disposed && color !== null && shownCover === url) {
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
    })
      .catch(() => reportError('cover-failed'));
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
    if (disposed) return;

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

  const begin = (media: CastMedia | null, seconds: number): void => {
    uncover?.();
    updateEnding?.(0);
    pendingAudio = undefined;
    preview?.remove();
    preview = undefined;
    clock = seconds;
    furthest = seconds;
    duration = media?.duration ?? 0;

    if (current !== null && media?.contentId !== current.contentId) {
      feed = [];
      live = null;
    }

    current = media;
    applied = activeEntry(feed, clock);

    if (media === null) {
      view.show(nowPlaying({}));
    } else if (mediaKind(media) === 'video') {
      const element = playerManager.getMediaElement?.() ?? root.querySelector('video');

      if (element instanceof HTMLVideoElement && typeof element.getVideoPlaybackQuality === 'function') {
        uncover = coverSwap(element, reportError);
      }
    }

    show();
    render();
  };

  const load = (request: any): any => {
    try {
      const server = request.customData?.server_id;

      // An app that has no choice of servers plays the load as sent.
      if (server !== undefined && options.selectServer && !(typeof server === 'string' && options.selectServer(server))) {
        reportError('server-refused');

        return null;
      }

      flush();
      queued = queueOf(request, queued);
      const saved = request.customData?.resume === true && options.progress?.read();

      if (saved && queued?.items[saved.index]) {
        queued.startIndex = saved.index;
        request.currentTime = saved.seconds;
        request.media = queued.items[saved.index]?.media;
      }

      begin(request.media ?? queued?.items[queued.startIndex ?? 0]?.media ?? null, request.currentTime ?? 0);
      const choice = selectAudio(request);

      if (choice && complete && playerManager.getAudioTracksManager && playerManager.play) {
        pendingAudio = {
          choice,
          play: request.autoplay !== false,
        };

        request.autoplay = false;
      }
    } catch (error) {
      reportError(error instanceof Error
        ? error.message
        : 'load-failed');

      return null;
    }

    return request;
  };

  // The SDK changes tracks and speed itself; senders only offer it when the receiver says it takes it.
  const commands = framework.messages.Command;

  if (complete) {
    playerManager.addEventListener(complete, () => {
      const pending = pendingAudio;

      if (!pending) return;

      pendingAudio = undefined;

      try {
        const manager = playerManager.getAudioTracksManager?.();
        const selected = bestAudio(manager?.getTracks() ?? [], pending.choice);

        if (selected) {
          manager?.setActiveById(selected.trackId);
        } else {
          reportError('audio-track-unavailable');
        }

        if (pending.play) {
          playerManager.play?.();
        }
      } catch {
        reportError('audio-track-failed');
      }
    });
  }

  if (commands) {
    playerManager.addSupportedMediaCommands?.(commands.EDIT_TRACKS | commands.PLAYBACK_RATE, false);
  }

  playerManager.setMessageInterceptor(framework.messages.MessageType.LOAD, (request) => {
    if (disposed)
      return null;

    const generation = ++turn;
    const credentials = parseCredentials(request);

    if (credentials === null || !options.signIn)
      return load(request);

    return signedIn(options.signIn, credentials, request).then((ok) => {
      if (generation !== turn)
        return null;

      if (ok)
        return load(request);

      reportError('sign-in-failed');

      return null;
    });
  });

  playerManager.setMessageInterceptor(framework.messages.MessageType.QUEUE_UPDATE, (request) => {
    if (disposed)
      return null;

    if (queued && typeof request.currentItemId === 'number') {
      const index = queued.items.findIndex((item) => item.itemId === request.currentItemId);
      const media = queued.items[index]?.media;

      if (media && index !== queued.startIndex) {
        flush();
        queued.startIndex = index;
        begin(media, 0);
      }
    }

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

  const exit = (): void => {
    turn++;

    if (!current) return;

    flush();
    queued = null;
    begin(null, 0);

    try {
      context.sendCustomMessage(SCREEN_NAMESPACE, undefined, { type: 'exit' });
    } catch {
      reportError('exit-failed');
    }
  };

  const { SEEK, STOP } = framework.messages.MessageType;

  if (STOP) {
    playerManager.setMessageInterceptor(STOP, (request) => {
      exit();

      return request;
    });
  }

  if (SEEK) {
    playerManager.setMessageInterceptor(SEEK, (request) => {
      if (!current || !hasDisplay || !Number.isFinite(request.currentTime))
        return request;

      preview?.remove();
      preview = root.ownerDocument.createElement('progress');
      preview.max = duration || playerManager.getDurationSec();
      preview.value = request.currentTime;
      preview.style.cssText = 'position:fixed;bottom:5%;left:5%;width:90%;z-index:1';
      root.append(preview);

      return request;
    });
  }

  playerManager.addEventListener(framework.events.EventType.TIME_UPDATE, (event) => {
    if (current === null || !Number.isFinite(event.currentMediaTime)) return;

    clock = event.currentMediaTime;
    furthest = Math.max(furthest, clock);

    if (!hasDisplay) return;

    if (preview && Math.abs(clock - preview.value) < 1) {
      preview.remove();
      preview = undefined;
    }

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
    if (disposed) return;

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
  const page = root.ownerDocument.defaultView;

  page?.addEventListener('pagehide', exit);

  return {
    dispose: () => {
      page?.removeEventListener('pagehide', exit);
      exit();
      disposed = true;
      guard?.stop();
      view.element.remove();
    },
    requestCredentials: () => {
      try {
        context.sendCustomMessage(SCREEN_NAMESPACE, undefined, { type: 'credentials' });
      } catch { /* no sender connected: drop. */ }
    },
    reportError,
  };
}
