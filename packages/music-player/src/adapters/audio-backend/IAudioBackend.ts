// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  BackendLoaderState,
  BackendState,
  CrossfadeCurve,
  IMediaBackend,
  MediaBackendEvents,
  PlayerError,
} from '@nomercy-entertainment/nomercy-player-core';

export const AUDIO_BACKEND_KIND = {
  AUDIO_ELEMENT: 'audio-element',
  WEBAUDIO: 'webaudio',
} as const;

/** Backend selection — which audio engine handles playback. */
export type AudioBackendKind = typeof AUDIO_BACKEND_KIND[keyof typeof AUDIO_BACKEND_KIND];

/**
 * Backend-internal events forwarded to the player's eventTarget. Derived from
 * `BackendEventPayload` below — a single source of truth for the event-name
 * set instead of a hand-maintained union kept in sync by hand.
 */
export type BackendEvent = keyof BackendEventPayload;

export interface BackendEventPayload extends MediaBackendEvents {
  loadedmetadata: Event;
  'source:stopped': {
    cause: PlayerError;
    atSeconds: number;
    wasPlaying: boolean;
  };
  'backend:loading': { url: string; kind: AudioBackendKind };
  'backend:loaded': {
    url: string;
    kind: AudioBackendKind;
    duration: number;
  };
  /**
   * Emitted after a crossfade swap — the active source node changed.
   * `sourceNode` is the new volume GainNode (chain entry point).
   * `analysisNode` is the new pre-volume raw source node when the backend
   * exposes one; omitted by backends that don't maintain a separate analysis tap.
   */
  'backend:sourceswap': { sourceNode: AudioNode; analysisNode?: AudioNode };
}

export { BACKEND_LOADER_STATE, BACKEND_STATE } from '@nomercy-entertainment/nomercy-player-core';
export type { BackendLoaderState, BackendState, CrossfadeCurve };

/**
 * Concrete contract every audio backend implements. The Player calls these; plugins
 * tap into `outputNode` / `analyserSource` to build effect chains.
 *
 * Two built-in implementations:
 *   - `AudioElementBackend` (html5-audio) — `<audio>` + lazy MediaElementSource
 *   - `WebAudioBackend` (web-audio) — `<audio>` + `MediaElementAudioSourceNode` routed through an `AudioContext` gain/analyser graph
 *
 * Method conventions:
 *   - **Stateful = overloaded function:** `volume()` / `volume(level)`
 *   - **Action = verb:** `play()`, `pause()`, `stop()`, `mute()`, `unmute()`
 *   - **Time / position uses `currentTime(seconds)` for seeking** — no separate `seek`
 */
export interface IAudioBackend extends IMediaBackend<BackendEventPayload> {
  readonly kind: AudioBackendKind;

  // Lifecycle
  load(url: string, opts?: { preload: 'auto' | 'metadata' | 'none' }): Promise<void>;

  // Effect-chain mount points — audio-graph plugins tap these
  outputNode(ctx: AudioContext): AudioNode;
  analyserSource(ctx: AudioContext): AudioNode;

  /**
   * Returns the raw audio source node BEFORE the volume GainNode.
   *
   * AudioGraphPlugin uses this to tap the AnalyserNode upstream of the volume
   * control, so spectrum/FFT magnitudes are volume-independent. Optional —
   * backends that do not maintain an explicit pre-volume source node omit this;
   * AudioGraphPlugin falls back to `outputNode` when it is absent.
   *
   * The returned node must be in the same `AudioContext` as `outputNode`.
   */
  analysisNode?(ctx: AudioContext): AudioNode;

  /**
   * Returns the `AudioContext` this backend owns, if any. Optional — only
   * `WebAudioBackend` implements this. The player calls this immediately after
   * backend construction to register the context via `setPlayerAudioContext`
   * so the shared kit context and the backend context are always the same
   * object. Backends without an `AudioContext` (e.g. `AudioElementBackend`)
   * omit this method.
   */
  audioContext?(): AudioContext;

  // Raw element access — cast SDKs and other low-level integrations bind here
  mediaElement(): HTMLMediaElement;

  // ── Crossfade ────────────────────────────────────────────────────────────

  /**
   * Returns `true` when this backend supports parallel playback required for
   * crossfade. Both built-in backends return `true`. Custom backends that
   * cannot allocate a second playback handle should return `false`; the player
   * will throw `StateError('core:player/crossfade-unsupported')` rather than
   * attempting the transition.
   */
  supportsCrossfade(): boolean;

  /**
   * Allocate the secondary playback handle and begin loading `url` into it
   * without affecting primary playback. Safe to call multiple times with the
   * same URL — subsequent calls with an already-loaded URL are no-ops.
   *
   * @param url - Fully-resolved media URL for the incoming item.
   */
  loadSecondary(url: string): Promise<void>;

  /**
   * Tear down the secondary handle: pause, disconnect, and release all
   * resources. Idempotent — safe to call when no secondary is allocated.
   */
  disposeSecondary(): void;

  /**
   * Pre-roll the secondary so it is ready to play at `seekMs` (default 0).
   * Waits for the `canplay` event on the secondary element before resolving.
   *
   * @param seekMs - Start position in milliseconds.
   */
  primeSecondary(seekMs?: number): Promise<void>;

  /**
   * Atomic crossfade: ramp primary gain → 0 and secondary gain → the
   * player's current volume over `durationMs`. Starts secondary playback at
   * t = 0. On completion the secondary becomes the primary; the old primary
   * is disposed.
   *
   * NOTE (`AudioElementBackend`): fade is driven by a requestAnimationFrame
   * loop at ~50 fps and is NOT sample-accurate. Expect sub-frame-length seams
   * at item boundaries. Use `WebAudioBackend` for sample-accurate transitions.
   *
   * @param durationMs - Total crossfade duration in milliseconds. 0 = instant swap.
   * @param curve - Gain trajectory. `'equal-power'` applies the constant-power
   * cosine fade (both gains pass ≈ 0.707 at the midpoint — no perceived volume
   * dip); omitted or `'linear'` keeps the plain linear ramp.
   * @param at - Fade start in seconds on `audioContext().currentTime` (else
   * `performance.now() / 1000`); omitted or past = now. Disposing the
   * secondary before the fade ends resolves at once, without a promote.
   */
  crossfade(durationMs: number, curve?: CrossfadeCurve, at?: number): Promise<void>;

  /**
   * Read the secondary's current gain (0..1). Returns `0` when no secondary
   * is allocated. Intended for test introspection and advanced callers that
   * need to inspect mid-crossfade state.
   */
  secondaryGain(): number;

  /**
   * Write the secondary's gain directly (0..1). Clamped to [0, 1]. Has no
   * effect when no secondary is allocated.
   *
   * @param value - Target gain in the range [0, 1].
   */
  secondaryGain(value: number): void;
}
