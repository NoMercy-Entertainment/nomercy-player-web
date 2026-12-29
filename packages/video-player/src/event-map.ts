// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.
import type { AudioTrack, BaseEventMap, QualityLevel } from '@nomercy-entertainment/nomercy-player-core';

import type {
  SegmentBoundaryPayload,
  Stretching,
  VideoPlaylistItem,
  VideoRect,
} from './types';

export interface VideoEventMap<T extends VideoPlaylistItem = VideoPlaylistItem> extends BaseEventMap<T> {
  /** The viewer asked for a quality level. */
  'quality:requested': { level: number | 'auto' };
  /** Picture-in-picture was turned on or off. */
  pip: { active: boolean };
  /** Theater view was turned on or off. */
  theater: { active: boolean };
  /** Full screen was turned on or off. */
  fullscreen: { active: boolean };
  /** The way the picture fills its space changed. */
  aspectRatio: { value: Stretching };
  /** The source turned live or stopped being live. `player.live()` holds the same value. */
  live: { live: boolean };
  /** `replaceSidecarTracks()` changed the preview images; `undefined` when there are none. */
  previews: { url: string | undefined };
  /**
   * Fired whenever the displayed video content rectangle changes — driven by
   * mediaReady, duration, fullscreen, and ResizeObserver on container + videoElement.
   * Overlay plugins subscribe here instead of maintaining their own observers.
   */
  videoRect: { rect: VideoRect | null };
  /**
   * Fired when the active segment window's endSec is reached — regardless of
   * the onEnd mode applied. Generic for intros, chapter loops, etc.
   */
  segmentBoundary: SegmentBoundaryPayload;
  /**
   * Buffering / network-readiness signals forwarded from the HTML5 backend.
   * Overlay plugins use these to show / hide the spinner without polling.
   */
  waiting: void;
  /** Enough data is there to start playback. */
  canplay: void;
  /** The engine stopped getting data. */
  stalled: void;
  /**
   * Track-list availability signals forwarded from the HTML5 backend.
   * Fires after HLS manifest parse — the list may not be populated at
   * `mediaReady` time, so overlay plugins subscribe here for button
   * visibility rather than polling the getter at startup.
   */
  levels: { levels: QualityLevel[] };
  /** The list of audio tracks is known or changed. */
  audioTracks: { tracks: AudioTrack[] };
  /**
   * OSD toast request — plugins emit this instead of rendering text themselves.
   * The active UI plugin (DesktopUiPlugin, TvKeyHandlerPlugin) subscribes and renders.
   * `ms` is the display duration in milliseconds; omit for the UI's default.
   */
  'display-message': { text: string; ms?: number };
  /** Dismiss the active toast before its duration elapses (v1 surface). */
  'remove-message': undefined;
  /**
   * Navigation intent emitted by the DesktopUiPlugin back button.
   * The player itself has no navigation stack — consumers wire a listener
   * and handle routing (e.g. router.back(), close the player modal).
   * The back button in the UI is only visible when at least one listener
   * is registered (checked via `player.hasListeners('back')` at ready time).
   */
  back: void;
  /**
   * Close intent emitted by the DesktopUiPlugin close button.
   * The player itself has no window/modal concept — consumers wire a listener
   * and handle dismissal (e.g. hide the player overlay).
   * The close button is only visible when at least one listener is registered
   * (checked via `player.hasListeners('close')` at ready time).
   */
  close: void;
  /**
   * Cast intent emitted by the DesktopUiPlugin top-bar cast button. The player
   * has no opinion on how a device gets picked or how playback gets handed
   * off; it only surfaces the click. Consumers wire a listener and open their
   * own device picker — never route it through `CastSenderPlugin` /
   * `session.loadMedia()`. Opt-in via `DesktopUiButtonOptions.cast` (default
   * off) — unlike back/close, visibility does NOT depend on listener presence.
   */
  cast: void;
  /**
   * Subtitle-size step request emitted by KeyHandlerPlugin's `+`/`-` bindings.
   * The active UI plugin (or an overlay renderer) subscribes and steps
   * `subtitleStyle().fontSize` — the key handler doesn't own the step size.
   */
  'subtitle-size-up': void;
  /** A step to smaller subtitles was asked for. */
  'subtitle-size-down': void;
}
