// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { BackendLoaderState, BackendState } from '../../adapters/media-element';
import type { IMediaBackend } from '../../adapters/media-element/IMediaBackend';
import type { FaultRecoveryOptions } from '../../adapters/recovery/recovery-limits';
import type { AuthHeaderProvider, PlayerError } from '../../index';
import type { CastRemoteChange, CastRemoteSession } from './index';

type Listener = () => void;

/** A later backend swap takes precedence over a receiver disconnect. */
export function wrapBackend<Backend>(
  inner: Backend,
  wrap: (backend: Backend) => Backend,
  current: () => Backend | undefined,
  rewire: (backend: Backend) => void,
): () => void {
  const outer = wrap(inner);

  rewire(outer);

  return () => {
    if (current() === outer) {
      rewire(inner);
    }
  };
}

class CastOutput<Payload, Backend extends IMediaBackend<Payload>> {
  constructor(protected readonly inner: Backend) {}

  unload(): void {
    this.inner.unload();
  }

  setAuthHeaderProvider(provider: AuthHeaderProvider): void {
    this.inner.setAuthHeaderProvider?.(provider);
  }

  setFaultRecovery(options: FaultRecoveryOptions): void {
    this.inner.setFaultRecovery?.(options);
  }

  stopSource(cause: PlayerError): void {
    this.inner.stopSource?.(cause);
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
}

type TransportEvent = 'play' | 'pause' | 'timeupdate' | 'ended' | 'playing';

export abstract class CastBackend<Payload, Backend extends IMediaBackend<Payload>>
  extends CastOutput<Payload, Backend> {
  protected remote: CastRemoteSession | null = null;
  private unsubscribe: (() => void) | null = null;
  private remoteTime = 0;
  private remotePaused = true;
  private readonly listeners = new Map<string, Set<Listener>>();
  private readonly unbind = new Map<Listener, Listener>();

  abstract duration(): number;

  protected pauseLocal(): void {
    this.inner.pause();
  }

  protected restoreLocal?(): void;

  protected forwardsLocal(_event: keyof Payload): boolean {
    return false;
  }

  casting(): boolean {
    return this.remote !== null;
  }

  /** Move playback to the receiver. A receiver already on this item is followed, not restarted. */
  async attach(remote: CastRemoteSession): Promise<void> {
    const startTime = this.inner.currentTime();
    const autoplay = this.inner.state() === 'playing';

    this.remote = remote;
    this.pauseLocal();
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
    this.restoreLocal?.();

    if (!opts.resume) return;

    this.inner.currentTime(time);
    this.fire('timeupdate');

    if (playing) {
      void this.inner.play().catch(() => {
        this.fire('pause');
      });
    } else {
      this.fire('pause');
    }
  }

  protected async loadRemote(startTime: number): Promise<void> {
    if (!this.remote) return;

    this.remoteTime = startTime;
    this.remotePaused = true;

    await this.remote.loadCurrentItem({
      startTime,
      autoplay: false,
    });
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

  state(): BackendState {
    if (!this.remote)
      return this.inner.state();

    return this.remotePaused
      ? 'paused'
      : 'playing';
  }

  on<Key extends keyof Payload>(event: Key, listener: (data?: Payload[Key]) => void): void {
    if (this.forwardsLocal(event)) {
      this.inner.on(event, listener);

      return;
    }

    const forward = (data?: Payload[Key]): void => {
      if (!this.remote) {
        listener(data);
      }
    };

    const name = String(event);
    const listeners = this.listeners.get(name) ?? new Set<Listener>();

    listeners.add(listener);
    this.listeners.set(name, listeners);

    this.unbind.set(listener, () => {
      listeners.delete(listener);
      this.inner.off(event, forward);
    });

    this.inner.on(event, forward);
  }

  off<Key extends keyof Payload>(event: Key, listener: (data?: Payload[Key]) => void): void {
    if (this.forwardsLocal(event)) {
      this.inner.off(event, listener);

      return;
    }

    this.unbind.get(listener)?.();
    this.unbind.delete(listener);
  }

  dispose(): void {
    this.unsubscribe?.();
    this.remote = null;
    this.inner.dispose();
  }

  buffered(): number {
    return this.remote
      ? this.duration()
      : this.inner.buffered();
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

      if (paused) {
        this.fire('pause');
      } else {
        this.fire('play');
        this.afterPlay?.();
      }

      return;
    }

    this.remotePaused = true;
    this.fire('ended');
  }

  protected afterPlay?(): void;

  protected fire(event: TransportEvent): void {
    for (const listener of [...this.listeners.get(event) ?? []]) {
      listener();
    }
  }
}
