// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.
import type { SourceChosen, SourceRefused, SourceSwitched } from '../adapters/quality/source-events';
import type { PlayerErrorEvent } from '../errors';

import type { Chapter } from './chapter';
import type { BasePlayerConfig, CastTarget } from './config';
import type { CueEventPayload, SubtitleCueChange } from './cues';
import type { BeforeEvent } from './events';
import type { PlaybackSnapshot } from './metrics';
import type { TimeState } from './playback';
import type {
  ActionOptions,
  ActionSource,
  PlayerPhase,
  PreventedReason,
} from './player';
import type { BasePlaylistItem } from './playlist';
import type { CastState, RepeatState, ShuffleState } from './state';
import type { SubtitleStyle, SubtitleTrack } from './tracks';

export interface BaseEventMap<I extends BasePlaylistItem = BasePlaylistItem> {
  /** Setup is about to start; a listener may still prevent it. */
  beforeSetup: void;
  /** Setup started for this container. */
  setupStart: { container: HTMLElement };
  /** The settings of the player are complete. */
  configResolved: { config: BasePlayerConfig };
  /** The plugins are about to be registered. */
  pluginsRegistering: void;
  /** All plugins are registered. */
  pluginsRegistered: void;
  /** The stream readers are ready. */
  streamsReady: void;
  /** Sign-in is ready for requests. */
  authReady: void;
  /** The playlist is being fetched from this address. */
  playlistResolving: { url: string };
  /** The playlist is in the queue. */
  playlistReady: { length: number };
  /** The playlist could not be fetched or read. */
  playlistError: {
    url: string;
    error: Error;
    code: string;
  };
  /**
   * The item is ready to play. It always comes before `playing`, also when play was asked while the
   * item loaded.
   */
  mediaReady: void;
  /** Setup is complete and the player takes commands. */
  ready: void;
  /** The first stage of setup failed. */
  setupStartError: PlayerErrorEvent;
  /** The settings could not be completed. */
  configResolvedError: PlayerErrorEvent;
  /** The registration of the plugins failed to start. */
  pluginsRegisteringError: PlayerErrorEvent;
  /** The registration of the plugins failed to finish. */
  pluginsRegisteredError: PlayerErrorEvent;
  /** The stream readers could not be made ready. */
  streamsReadyError: PlayerErrorEvent;
  /** Sign-in could not be made ready. */
  authReadyError: PlayerErrorEvent;
  /** The playlist stage of setup failed. */
  playlistResolveError: PlayerErrorEvent;
  /** The media stage of setup failed. */
  mediaReadyError: PlayerErrorEvent;
  /** Playback is about to start; a listener may prevent or delay it. */
  beforePlay: BeforeEvent<ActionOptions>;
  /** While true the opening title will play, so the available action is pause. */
  playPending: boolean;
  /** The first picture or sound of the item is out. */
  firstFrame: void;
  /**
   * Fires when the backend confirms media is actively rendering — equivalent
   * to the HTML `playing` event (fires after buffering resolves, not just on
   * `play()` call). Emitted by per-library backend wiring, not by kit transport.
   * Carries no payload — the signal itself is the notification.
   */
  playing: void;
  /** A listener refused the start of playback. */
  playPrevented: { reason: PreventedReason; cause?: unknown };
  /** Playback is about to pause; a listener may prevent or delay it. */
  beforePause: BeforeEvent<ActionOptions>;
  /** A listener refused the pause. */
  pausePrevented: { reason: PreventedReason; cause?: unknown };
  /** Playback is about to stop; a listener may prevent or delay it. */
  beforeStop: BeforeEvent<ActionOptions>;
  /** A listener refused the stop. */
  stopPrevented: { reason: PreventedReason; cause?: unknown };
  /** The player is about to go to the next item; a listener may prevent or delay it. */
  beforeNext: BeforeEvent<ActionOptions>;
  /** A listener refused the step to the next item. */
  nextPrevented: { reason: PreventedReason; cause?: unknown };
  /** The player is about to go to the previous item; a listener may prevent or delay it. */
  beforePrevious: BeforeEvent<ActionOptions>;
  /** A listener refused the step to the previous item. */
  previousPrevented: { reason: PreventedReason; cause?: unknown };
  /** The clamped destination in seconds. A listener may change the time or prevent the seek. */
  beforeSeek: BeforeEvent<{ time: number; source?: ActionSource }>;
  /** A listener refused the seek. */
  seekPrevented: { reason: PreventedReason; cause?: unknown };
  /** An item is about to be loaded; a listener may prevent or delay it. */
  beforeLoad: BeforeEvent<{
    item: I;
    source?: ActionSource;
    startAt?: number;
  }>;
  /** A listener refused the load. */
  loadPrevented: { reason: PreventedReason; cause?: unknown };
  /** A method is about to change the player; a listener may prevent it. */
  beforeMutation: BeforeEvent<{
    method: string;
    args: ReadonlyArray<unknown>;
    phase: PlayerPhase;
    dispatchStack: ReadonlyArray<string>;
  }>;
  /** A listener refused a change to the player. */
  mutationPrevented: {
    method: string;
    reason: PreventedReason;
    cause?: unknown;
  };
  /** The player moved from one phase to another. */
  phase: { from: PlayerPhase; to: PlayerPhase };
  /** Playback was started. */
  play: ActionOptions;
  /** Playback was paused. */
  pause: ActionOptions;
  /** Playback was stopped. */
  stop: ActionOptions;
  /** The player went to the next item. */
  next: ActionOptions;
  /** The player went to the previous item. */
  previous: ActionOptions;
  /** The item played to its end. */
  ended: void;
  /** Only a changed step emits its value. Setup, repeats and invalid writes are silent. */
  seekStep: { seconds: number };
  /** A seek was asked for this time. */
  seek: { time: number; source?: ActionSource };
  /**
   * Fires after a seek settles — once the backend has repositioned and
   * confirmed the new position. `seek` fires at dispatch time (before the
   * backend moves); `seeked` fires after.
   */
  seeked: { time: number };
  /**
   * Throttled time update — fires at most every `progressIntervalMs`
   * (default 5000 ms). Use this instead of `time` for server-side
   * watch-position saves and analytics to avoid per-frame callback noise.
   */
  progress: {
    time: number;
    duration: number;
    percentage: number;
  };
  /**
   * Per-tick playback clock. The payload is the full `TimeState` snapshot —
   * `time`/`position`, `duration`, `buffered`, `remaining`, `percentage` —
   * the same shape `timeData()` returns, so listeners never re-derive time
   * math from getters inside the handler.
   */
  time: TimeState;
  /** The player is gone and takes no more commands. */
  dispose: void;
  /**
   * Fires before `dispose()` tears the player down. A listener may
   * `preventDefault()` — e.g. a Connect plugin flushing final playback state
   * to a remote session before allowing teardown. Prevented calls leave the
   * player fully alive; `disposePrevented` fires instead of `dispose`.
   */
  beforeDispose: BeforeEvent<void>;
  /** A listener refused the dispose. */
  disposePrevented: { reason: PreventedReason; cause?: unknown };
  /** The language of the player changed. */
  language: { lang: string };
  /**
   * Fires before `language(tag)` switches the active language and loads
   * plugin translation bundles. A listener may `preventDefault()` to keep
   * the current language, or mutate `data.lang` to redirect the switch.
   */
  beforeLanguage: BeforeEvent<{ lang: string }>;
  /** A listener refused the change of language. */
  languagePrevented: { reason: PreventedReason; cause?: unknown };
  /** A device change refreshed the list of available sound outputs. */
  'audioOutputs:changed': { outputs: MediaDeviceInfo[] };
  /** The active sound output changed. A null deviceId means the system default. */
  'audioOutput:changed': { deviceId: string | null };
  /** The volume changed. */
  volume: { level: number };
  /**
   * Fires before `volume(level)` applies a new level. Fires unconditionally
   * — independent of `setup({ mutationGuards })` — so a Connect plugin can
   * reliably intercept volume changes without opting the player into the
   * generic mutation-guard surface. Internal fade-in ramps (`load({ fadeIn })`)
   * bypass this hook entirely; they are not user-facing volume commands.
   */
  beforeVolume: BeforeEvent<{ level: number }>;
  /** A listener refused the change of volume. */
  volumePrevented: { reason: PreventedReason; cause?: unknown };
  /** The sound was muted or unmuted. */
  mute: { muted: boolean };
  /**
   * Fires before `mute()` or `unmute()` changes the mute state. `data.muted`
   * carries the target state (`true` for `mute()`, `false` for `unmute()`).
   * No-ops (already in the target state) never dispatch.
   */
  beforeMute: BeforeEvent<{ muted: boolean }>;
  /** A listener refused the mute change. */
  mutePrevented: { reason: PreventedReason; cause?: unknown };
  /** The repeat mode changed. */
  repeat: { state: RepeatState };
  /** Fires before `repeatState(state)` changes the repeat mode. */
  beforeRepeat: BeforeEvent<{ state: RepeatState }>;
  /** A listener refused the change of repeat mode. */
  repeatPrevented: { reason: PreventedReason; cause?: unknown };
  /** Shuffle was turned on or off. */
  shuffle: { state: ShuffleState };
  /**
   * Fires before `shuffleState(state)` changes the shuffle mode. `data.state`
   * is already normalised to `ShuffleState` — the boolean shorthand accepted
   * by `shuffleState()` is resolved before this dispatches.
   */
  beforeShuffle: BeforeEvent<{ state: ShuffleState }>;
  /** A listener refused the shuffle change. */
  shufflePrevented: { reason: PreventedReason; cause?: unknown };
  /** The playback speed changed. */
  playbackRate: { rate: number };
  /**
   * Fires before `playbackRate(rate)` applies a new rate. Fires
   * unconditionally — independent of `setup({ mutationGuards })` — same
   * rationale as `beforeVolume`. `data.rate` is already clamped to
   * `[0.25, 2]`.
   */
  beforePlaybackRate: BeforeEvent<{ rate: number }>;
  /** A listener refused the change of speed. */
  playbackRatePrevented: { reason: PreventedReason; cause?: unknown };
  /** An error that ends playback. */
  fatal: PlayerErrorEvent;
  /** An error that broke an action; the player goes on. */
  error: PlayerErrorEvent;
  /** Something went wrong and playback is not broken. */
  warning: PlayerErrorEvent;
  /** A note that needs no action. */
  info: PlayerErrorEvent;
  /** An item was picked, or after setup a `queue()` changed the current one (in a microtask). */
  item: { item: I | undefined; index: number };
  /** The queue changed. */
  queue: I[] & { source?: ActionSource };
  /** The queue changed, silent calls included; for parts that keep state from the queue. */
  'queue:mutated': void;
  /** Items were added at the end of the queue. */
  'queue:append': {
    items: I[];
    from: number;
    source?: ActionSource;
  };
  /** Items were added at the start of the queue. */
  'queue:prepend': { items: I[]; source?: ActionSource };
  /** Items were added inside the queue. */
  'queue:insert': {
    items: I[];
    index: number;
    source?: ActionSource;
  };
  /** Items were removed from the queue. */
  'queue:remove': {
    id: string | number;
    index: number;
    item: I;
    source?: ActionSource;
  };
  /** An item moved to another place in the queue. */
  'queue:move': {
    from: number;
    to: number;
    source?: ActionSource;
  };
  /** The queue was emptied. */
  'queue:clear': { previousLength: number; source?: ActionSource };
  /** The queue was put in a random order. */
  'queue:shuffle': { source?: ActionSource } | void;
  /** The queue was sorted. */
  'queue:sort': { source?: ActionSource } | void;
  /**
   * Fires from `next()` when there is nothing to move to: the end of a
   * non-repeating queue, or an empty queue under any repeat mode. An item
   * ending on its own reaches it only with auto advance: video's
   * `autoAdvance` (on by default) or music's `AutoAdvancePlugin`.
   */
  'queue:exhausted': void;
  /** Fires from `next()` when an item's media is missing (HTTP 404 or 410) and the player moves on. */
  itemSkipped: { item: I; status: number };
  /** Fires once when an item fails to start: a codec, stream, URL, file or server failure. */
  itemFailed: { item: I; error: PlayerErrorEvent['error'] };
  /** The list of played items changed. */
  backlog: I[];
  /** Items were added to the list of played items. */
  'backlog:append': { items: I[] };
  /** Items were removed from the list of played items. */
  'backlog:remove': {
    id: string | number;
    index: number;
    item: I;
  };
  /** The list of played items was emptied. */
  'backlog:clear': { previousLength: number };
  /**
   * Fires once per item when `remaining <= itemEndingSoonThreshold` (default 10 s).
   * `item` is the currently-playing item at the moment the threshold was crossed.
   * The latch resets on each new item so the event fires exactly once per item.
   */
  itemEndingSoon: { remaining: number; item: I };
  /** The length of the item is known or changed, in seconds. */
  duration: { duration: number };
  /** The player uses another engine now. */
  'backend:changed': { kind: string };
  /** The engine started to load a source. */
  'backend:loading': { url: string; kind: string };
  /** The engine loaded the source. */
  'backend:loaded': {
    url: string;
    kind: string;
    duration: number;
  };
  /** The engine failed. */
  'backend:error': { error: PlayerErrorEvent['error']; kind: string };
  /** The engine stopped getting data. */
  'backend:stalled': { time: number };
  /** The speed of the engine changed. */
  'backend:ratechange': { rate: number };
  /** The engine waits for data. */
  'backend:waiting': void;
  /** A new sign-in token was fetched. */
  'auth:refreshed': { tokenAcquiredAt: number };
  /** Sign-in failed. */
  'auth:failed': { error: PlayerErrorEvent['error'] };
  /** The list of levels and tracks of the stream was read. */
  'stream:manifest-loaded': { url: string };
  /** The stream reader went to another level. */
  'stream:level-switched': { level: number; label: string };
  /** One piece of the stream was fetched. */
  'stream:fragment-loaded': { url: string; durationMs: number };
  /** The stream reader weighed a level. */
  'stream:level-considered': {
    candidate: number;
    decided: number;
    reason: string;
  };
  /** The stream reader failed. */
  'stream:error': { details: string; fatal: boolean };
  /** The stream says that it is encrypted. */
  'stream:encrypted': { initData: ArrayBuffer; initDataType: string };
  /** A timed line became active. */
  'cue:enter': CueEventPayload;
  /** A timed line stopped being active. */
  'cue:exit': CueEventPayload;
  /** The active subtitle lines changed. A change of item sends one with no lines. */
  subtitleCue: SubtitleCueChange;
  /** Active cues of the selected `descriptions` track; never drawn by the subtitle overlay. */
  descriptionCue: SubtitleCueChange;
  /** The look of the subtitles changed. */
  subtitleStyle: SubtitleStyle;
  /** `itemChange` is set when a new item started, so nobody picked this track. */
  subtitle: {
    track: number | null;
    itemChange?: true;
    origin?: 'manual' | 'automatic';
  };
  /**
   * Fires before `subtitle(idx)` changes the active subtitle track.
   * `data.track` mirrors the setter argument — `null` (or negative) disables
   * subtitles.
   */
  beforeSubtitle: BeforeEvent<{ track: number | null }>;
  /** A listener refused the change of subtitle track. */
  subtitlePrevented: { reason: PreventedReason; cause?: unknown };
  /**
   * Fires when `addSubtitleTrack()` or `removeSubtitleTrack()` changes the
   * sidecar subtitle set on the active item. Carries the full merged list
   * (backend + sidecar, same shape as `subtitles()`) so a subscribed menu
   * redraws without a separate `subtitles()` call.
   */
  subtitles: { tracks: ReadonlyArray<SubtitleTrack> };
  /** The active audio track changed. */
  audioTrack: { id: number | null; origin?: 'manual' | 'automatic' };
  /** Fires before `audioTrack(idx)` changes the active audio track. */
  beforeAudioTrack: BeforeEvent<{ id: number }>;
  /** A listener refused the change of audio track. */
  audioTrackPrevented: { reason: PreventedReason; cause?: unknown };
  /** The player went to a chapter. */
  chapter: { index: number; title: string };
  /** The chapter list of the item was read. */
  chapters: { chapters: ReadonlyArray<Chapter> };
  /** The state of playback on another device changed. */
  castState: { state: CastState };
  /**
   * Fires before `transferTo(target)` hands playback off to a remote target
   * (or pulls it back to local). The Connect-critical device-handoff hook —
   * a plugin may `preventDefault()` to block a handoff (e.g. DRM-restricted
   * content) or `delay()` while confirming the remote device is reachable.
   * Named `beforeTransfer` (not `beforeCastState`) because `castState` is the
   * state *notification*; `transferTo` is the action.
   */
  beforeTransfer: BeforeEvent<{ target: CastTarget }>;
  /** A listener refused the hand-over to another device. */
  transferPrevented: { reason: PreventedReason; cause?: unknown };
  /** Quality went to automatic or to a choice of the viewer. */
  qualityState: { state: 'auto' | 'manual' };
  /** The audio track went to the default or to a choice of the viewer. */
  audioTrackState: { state: 'default' | 'manual' };
  /** The picture plays another level of the stream now. */
  'level-switched': { level: number };
  /** This source plays now; without an offer it is a level of the playlist, by its index. */
  'source:chosen': SourceChosen;
  /** This source gives no picture on this device. */
  'source:refused': SourceRefused;
  /** The player went to another source by itself. A level the viewer picked is not in here. */
  'source:switched': SourceSwitched;
  /** A plugin was installed. */
  'plugin:installed': { id: string; version: string };
  /** A plugin was turned on. */
  'plugin:enabled': { id: string };
  /** A plugin was turned off. */
  'plugin:disabled': { id: string; reason?: string };
  /** The options of a plugin changed. */
  'plugin:opts:changed': { id: string; opts: unknown };
  /** A plugin was removed. */
  'plugin:disposed': { id: string };
  /** A plugin could not be installed. */
  'plugin:failed': { id: string; error: PlayerErrorEvent['error'] };
  /** A plugin raised an error. */
  'plugin:error': PlayerErrorEvent;
  /** A plugin raised a warning. */
  'plugin:warning': PlayerErrorEvent;
  /** The network is back. */
  'network:online': void;
  /** The network is gone. */
  'network:offline': void;
  /**
   * Fires when a network transition reveals a slow connection: online but
   * downlink < 1.5 Mbps. `rttMs` is `undefined` when the Network Information
   * API is unavailable (Firefox, Safari). Only fires when the condition
   * transitions from not-slow to slow — not on every heartbeat.
   */
  'network:slow': { rttMs: number | undefined };
  /** The player can be seen again. */
  'visibility:visible': void;
  /** The player cannot be seen any more. */
  'visibility:hidden': void;
  /** The figures about how playback goes. */
  'playback:metrics': PlaybackSnapshot;
  /** Fetch lifecycle — observability for loading UI / telemetry. */
  'fetch:start': { url: string; pluginId?: string };
  /** A request is tried again. */
  'fetch:retry': {
    url: string;
    attempt: number;
    reason: 'unauthenticated' | 'http-5xx' | 'timeout' | 'network';
    delayMs: number;
    pluginId?: string;
  };
  /** A request has its answer. */
  'fetch:complete': {
    url: string;
    ok: boolean;
    status?: number;
    durationMs: number;
    pluginId?: string;
  };
  /**
   * User activity state change. `active: true` when the user moves the
   * pointer, touches the screen, or presses a key; `active: false` after the
   * `inactivityMs` timeout while playing. Emitted by the player's own
   * activity tracker (see `bumpActivity()` / `activityTracking()`); the
   * container's `.active` / `.inactive` classes follow it automatically, so
   * UI show / hide is plain CSS. A UI plugin with a richer state machine can
   * take over emission via `activityTracking(false)`.
   */
  activity: { active: boolean };
  /**
   * Fires whenever the listener count for a named event changes. Useful for
   * devtools that want to track which events are being observed.
   */
  'listeners-changed': { name: string; count: number };
  /** The player began prefetching assets for the next item. */
  preloadStart: { item: I; assets: ReadonlyArray<{ url: string; category: string }> };
  /** An individual preload asset completed or failed — progress update. */
  preloadProgress: {
    item: I;
    loaded: number;
    total: number;
  };
  /** All queued preload assets have been fetched successfully. */
  preloadComplete: { item: I };
  /** One or more preload assets could not be fetched (non-fatal). */
  preloadError: { item: I; error: unknown };
  /** The transition window has begun (outgoing fading, incoming starting). */
  transitionStart: { outgoing: I; incoming: I };
  /**
   * Per-frame progress during the transition window.
   * `fraction` is [0..1] — 0 at transition start, 1 at completion.
   */
  transitionProgress: {
    outgoing: I;
    incoming: I;
    fraction: number;
  };
  /** The transition completed — incoming is now primary. */
  transitionComplete: { from: I; to: I };
  /** The transition was aborted before it could complete. */
  transitionCancelled: { reason: string };
}
