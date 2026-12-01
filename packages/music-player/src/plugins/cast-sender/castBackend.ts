// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  AuthHeaderProvider,
  CastRemoteChange,
  CastRemoteSession,
  CrossfadeCurve,
} from '@nomercy-entertainment/nomercy-player-core';
import type {
  BackendEvent,
  BackendEventPayload,
  BackendLoaderState,
  BackendState,
  IAudioBackend,
} from '../../adapters/audio-backend/IAudioBackend';

type Listener = (data?: unknown) => void;

const CAST_EVENTS = ['play', 'pause', 'timeupdate', 'ended'] as const;

/** The backend events a cast makes itself. */
type CastEvent = typeof CAST_EVENTS[number];

const CAST_EVENT_SET: ReadonlySet<BackendEvent> = new Set<BackendEvent>(CAST_EVENTS);

function isCastEvent(event: BackendEvent): event is CastEvent {
  return CAST_EVENT_SET.has(event);
}

/**
 * The local backend with the receiver in front of it. While casting the local
 * media is paused and silent, and play, pause, seek, time and state go to the receiver.
 */
export class CastBackend implements IAudioBackend {
  readonly kind: IAudioBackend['kind'];
  private remote: CastRemoteSession | null = null;
  private unsubscribe: (() => void) | null = null;
  /** The last receiver position and play state, kept for the hand back: the SDK clears them on disconnect. */
  private remoteTime = 0;
  private remotePaused = true;
  private castListeners: Record<CastEvent, Set<Listener>> = {
    play: new Set(),
    pause: new Set(),
    timeupdate: new Set(),
    ended: new Set(),
  };

  /** The gated forwarder each listener got on the local backend, so off() can remove it there too. */
  private forwarders = new Map<Listener, Listener>();

  constructor(private readonly inner: IAudioBackend) {
    this.kind = inner.kind;
  }

  casting(): boolean {
    return this.remote !== null;
  }

  /** Move playback to the receiver. A receiver already on this item is followed, not restarted. */
  async attach(remote: CastRemoteSession): Promise<void> {
    const startTime = this.inner.currentTime();
    const autoplay = this.inner.state() === 'playing';

    this.remote = remote;
    this.inner.pause();
    this.unsubscribe = remote.onChange((change) => { this.onRemote(change); });

    if (await remote.playsCurrentItem()) {
      this.remoteTime = remote.currentTime();
      this.remotePaused = remote.isPaused();
    } else {
      this.remoteTime = startTime;
      this.remotePaused = !autoplay;

      await remote.loadCurrentItem({
        startTime,
        autoplay,
      });
    }

    this.fire(this.remotePaused
      ? 'pause'
      : 'play');

    this.fire('timeupdate');
  }

  /** Bring playback back to the local media at the receiver's last position. */
  detach(opts: { resume: boolean }): void {
    if (!this.remote) return;

    const time = this.remoteTime;
    const playing = !this.remotePaused;

    this.unsubscribe?.();
    this.unsubscribe = null;
    this.remote = null;

    if (!opts.resume) return;

    this.inner.currentTime(time);
    this.fire('timeupdate');

    if (playing) {
      void this.inner.play().catch(() => {
        // Autoplay refused: the player shows paused and the play button starts it.
        this.fire('pause');
      });
    } else {
      this.fire('pause');
    }
  }

  async load(url: string, opts?: { preload: 'auto' | 'metadata' | 'none' }): Promise<void> {
    await this.inner.load(url, opts);

    // A queue move during a cast: the next item goes to the receiver; the player's play() starts it.
    if (this.remote) {
      this.remoteTime = 0;
      this.remotePaused = true;

      await this.remote.loadCurrentItem({
        startTime: 0,
        autoplay: false,
      });
    }
  }

  play(): Promise<void> {
    if (!this.remote)
      return this.inner.play();

    this.remote.play();

    return Promise.resolve();
  }

  pause(): void {
    if (!this.remote) {
      this.inner.pause();

      return;
    }

    this.remote.pause();
  }

  stop(): void {
    if (!this.remote) {
      this.inner.stop();

      return;
    }

    this.pause();
    this.currentTime(0);
  }

  currentTime(): number;
  currentTime(seconds: number): void;
  currentTime(seconds?: number): number | undefined {
    if (seconds === undefined) {
      return this.remote
        ? this.remoteTime
        : this.inner.currentTime();
    }

    if (!this.remote) {
      this.inner.currentTime(seconds);

      return undefined;
    }

    this.remoteTime = seconds;
    this.remote.seek(seconds);

    return undefined;
  }

  duration(): number {
    const remote = this.remote?.duration() ?? 0;

    return remote > 0
      ? remote
      : this.inner.duration();
  }

  state(): BackendState {
    if (!this.remote)
      return this.inner.state();

    return this.remotePaused
      ? 'paused'
      : 'playing';
  }

  on<E extends BackendEvent>(event: E, fn: (data?: BackendEventPayload[E]) => void): void {
    const listener = fn as Listener;

    if (isCastEvent(event)) {
      this.castListeners[event].add(listener);
    }

    // The local media's own events reach the player only while nothing is cast.
    const forwarder: Listener = (data) => {
      if (!this.remote) {
        listener(data);
      }
    };

    this.forwarders.set(listener, forwarder);
    this.inner.on(event, forwarder);
  }

  off<E extends BackendEvent>(event: E, fn: (data?: BackendEventPayload[E]) => void): void {
    const listener = fn as Listener;
    const forwarder = this.forwarders.get(listener);

    if (isCastEvent(event)) {
      this.castListeners[event].delete(listener);
    }

    if (forwarder) {
      this.inner.off(event, forwarder);
      this.forwarders.delete(listener);
    }
  }

  unload(): void {
    this.inner.unload();
  }

  dispose(): void {
    this.unsubscribe?.();
    this.remote = null;
    this.inner.dispose();
  }

  setAuthHeaderProvider(provider: AuthHeaderProvider): void {
    this.inner.setAuthHeaderProvider?.(provider);
  }

  buffered(): number {
    return this.remote
      ? this.duration()
      : this.inner.buffered();
  }

  bufferedRanges(): TimeRanges {
    return this.inner.bufferedRanges();
  }

  seekable(): TimeRanges {
    return this.inner.seekable();
  }

  playbackRate(): number;
  playbackRate(rate: number): void;
  playbackRate(rate?: number): number | undefined {
    if (rate === undefined)
      return this.inner.playbackRate();

    this.inner.playbackRate(rate);

    return undefined;
  }

  /** The receiver keeps its own volume; the plugin forwards volume events itself. */
  volume(): number;
  volume(level: number): void;
  volume(level?: number): number | undefined {
    if (level === undefined)
      return this.inner.volume();

    this.inner.volume(level);

    return undefined;
  }

  mute(): void {
    this.inner.mute();
  }

  unmute(): void {
    this.inner.unmute();
  }

  outputNode(ctx: AudioContext): AudioNode {
    return this.inner.outputNode(ctx);
  }

  analyserSource(ctx: AudioContext): AudioNode {
    return this.inner.analyserSource(ctx);
  }

  mediaElement(): HTMLMediaElement {
    return this.inner.mediaElement();
  }

  captureStream(): MediaStream {
    return this.inner.captureStream();
  }

  setSinkId(deviceId: string): Promise<void> {
    return this.inner.setSinkId(deviceId);
  }

  getSinkId(): string {
    return this.inner.getSinkId();
  }

  mediaKeys(): MediaKeys | undefined {
    return this.inner.mediaKeys();
  }

  setMediaKeys(keys: MediaKeys): Promise<void> {
    return this.inner.setMediaKeys(keys);
  }

  outputProtectionState(): 'unrestricted' | 'restricted' | 'unsupported' {
    return this.inner.outputProtectionState();
  }

  pauseLoader(): void {
    this.inner.pauseLoader();
  }

  resumeLoader(): void {
    this.inner.resumeLoader();
  }

  loaderState(): BackendLoaderState {
    return this.inner.loaderState();
  }

  /** A receiver plays one stream: no local crossfade while casting. */
  supportsCrossfade(): boolean {
    return !this.remote && this.inner.supportsCrossfade();
  }

  loadSecondary(url: string): Promise<void> {
    return this.inner.loadSecondary(url);
  }

  disposeSecondary(): void {
    this.inner.disposeSecondary();
  }

  primeSecondary(seekMs?: number): Promise<void> {
    return this.inner.primeSecondary(seekMs);
  }

  crossfade(durationMs: number, curve?: CrossfadeCurve, at?: number): Promise<void> {
    return at === undefined
      ? this.inner.crossfade(durationMs, curve)
      : this.inner.crossfade(durationMs, curve, at);
  }

  secondaryGain(): number;
  secondaryGain(value: number): void;
  secondaryGain(value?: number): number | undefined {
    if (value === undefined)
      return this.inner.secondaryGain();

    this.inner.secondaryGain(value);

    return undefined;
  }

  private onRemote(change: CastRemoteChange): void {
    const remote = this.remote;

    if (!remote) return;

    if (change === 'time') {
      this.remoteTime = remote.currentTime();
      this.fire('timeupdate');

      return;
    }

    if (change === 'paused') {
      const paused = remote.isPaused();

      if (paused === this.remotePaused) return;

      this.remotePaused = paused;

      this.fire(paused
        ? 'pause'
        : 'play');

      return;
    }

    this.remotePaused = true;
    this.fire('ended');
  }

  /** A backend event made by the cast; the player reads the state from the backend, not the payload. */
  private fire(event: CastEvent): void {
    for (const listener of [...this.castListeners[event]]) {
      listener();
    }
  }
}
