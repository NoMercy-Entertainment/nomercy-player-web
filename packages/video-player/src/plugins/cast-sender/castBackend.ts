// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  AudioTrack,
  AuthHeaderProvider,
  CastRemoteChange,
  CastRemoteSession,
  HdrOnSdrFallback,
  PlayerError,
  QualityLevel,
  SourceVersion,
  SubtitleTrack,
  VideoCodec,
} from '@nomercy-entertainment/nomercy-player-core';
import type {
  BackendEvent,
  BackendEventPayload,
  BackendLoaderState,
  BackendState,
  IVideoBackend,
  LiveSyncOptions,
  StreamResolver,
} from '../../adapters/video-backend/IVideoBackend';

type Listener = (data?: unknown) => void;

/** Transport events: while casting the receiver makes these, the local element's own are dropped. */
const CAST_EVENTS = ['play', 'playing', 'pause', 'ended', 'timeupdate', 'waiting', 'stalled'] as const;

type CastEvent = typeof CAST_EVENTS[number];

const CAST_EVENT_SET: ReadonlySet<BackendEvent> = new Set<BackendEvent>(CAST_EVENTS);

function isCastEvent(event: BackendEvent): event is CastEvent {
  return CAST_EVENT_SET.has(event);
}

/**
 * The local video backend with the receiver in front of it. While casting the
 * local video is paused and muted; play, pause, seek, time and state go to the
 * receiver. Track lists, metadata and the picture element stay the local ones.
 */
export class CastBackend implements IVideoBackend {
  readonly kind: IVideoBackend['kind'];
  readonly canStartAt?: boolean;
  readonly reportsAudioTrackApplied?: true;
  /** Optional on the interface: present only when the local backend has the audio taps. */
  readonly outputNode?: (ctx: AudioContext) => AudioNode;
  readonly analysisNode?: (ctx: AudioContext) => AudioNode;
  private remote: CastRemoteSession | null = null;
  private unsubscribe: (() => void) | null = null;
  /** The last receiver position and play state, kept for the hand back: the SDK clears them on disconnect. */
  private remoteTime = 0;
  private remotePaused = true;
  /** The mute the viewer wants locally; the element itself stays muted while casting. */
  private localMuted = false;
  private castListeners = new Map<CastEvent, Set<Listener>>(CAST_EVENTS.map((event) => [event, new Set<Listener>()]));
  private forwarders = new Map<Listener, Listener>();

  constructor(private readonly inner: IVideoBackend) {
    this.kind = inner.kind;

    if (inner.canStartAt !== undefined) {
      this.canStartAt = inner.canStartAt;
    }

    if (inner.reportsAudioTrackApplied) {
      this.reportsAudioTrackApplied = true;
    }

    if (inner.outputNode) {
      this.outputNode = inner.outputNode.bind(inner);
    }

    if (inner.analysisNode) {
      this.analysisNode = inner.analysisNode.bind(inner);
    }
  }

  casting(): boolean {
    return this.remote !== null;
  }

  /** Move playback to the receiver. A receiver already on this item is followed, not restarted. */
  async attach(remote: CastRemoteSession): Promise<void> {
    const startTime = this.inner.currentTime();
    const autoplay = this.inner.state() === 'playing';
    const element = this.inner.mediaElement();

    this.remote = remote;
    this.localMuted = element.muted;
    this.inner.pause();
    element.muted = true;
    this.inner.on('play', this.keepLocalPaused);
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

  /** Bring playback back to the local video at the receiver's last position. */
  detach(opts: { resume: boolean }): void {
    if (!this.remote) return;

    const time = this.remoteTime;
    const playing = !this.remotePaused;

    this.unsubscribe?.();
    this.unsubscribe = null;
    this.remote = null;
    this.inner.off('play', this.keepLocalPaused);
    this.inner.mediaElement().muted = this.localMuted;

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

  playingVersion(): string | undefined {
    return this.inner.playingVersion?.();
  }

  setOpenVersions(versions: ReadonlyArray<SourceVersion>): void {
    this.inner.setOpenVersions?.(versions);
  }

  async load(url: string, opts?: Parameters<IVideoBackend['load']>[1]): Promise<void> {
    await this.inner.load(url, opts);

    // A queue move during a cast: the next item goes to the receiver; the player's play() starts it.
    if (this.remote) {
      this.remoteTime = opts?.startTime ?? 0;
      this.remotePaused = true;

      await this.remote.loadCurrentItem({
        startTime: this.remoteTime,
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

  /** Either device may only know the buffered portion of this title. */
  duration(): number {
    const local = this.inner.duration();
    const receiver = this.remote?.duration();

    if (receiver === undefined || !Number.isFinite(receiver) || receiver <= 0)
      return local;

    return Number.isFinite(local)
      ? Math.max(local, receiver)
      : receiver;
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

    if (!isCastEvent(event)) {
      this.inner.on(event, fn);

      return;
    }

    this.castListeners.get(event)?.add(listener);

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

    if (!isCastEvent(event)) {
      this.inner.off(event, fn);

      return;
    }

    this.castListeners.get(event)?.delete(listener);

    const forwarder = this.forwarders.get(listener);

    if (forwarder) {
      this.inner.off(event, forwarder);
      this.forwarders.delete(listener);
    }
  }

  stopSource(cause: PlayerError): void {
    this.inner.stopSource?.(cause);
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

  setStreamResolver(resolver: StreamResolver): void {
    this.inner.setStreamResolver?.(resolver);
  }

  setHdrOnSdrFallback(fallback: HdrOnSdrFallback): void {
    this.inner.setHdrOnSdrFallback?.(fallback);
  }

  setLiveSync(options: LiveSyncOptions): void {
    this.inner.setLiveSync?.(options);
  }

  setPreferHlsJs(prefer: boolean): void {
    this.inner.setPreferHlsJs?.(prefer);
  }

  setStartBitrateLimit(bitsPerSecond: number | undefined): void {
    this.inner.setStartBitrateLimit?.(bitsPerSecond);
  }

  setVideoCodecOrder(codecOrder: ReadonlyArray<VideoCodec> | undefined): void {
    this.inner.setVideoCodecOrder?.(codecOrder);
  }

  async warm(url: string, opts?: { segments?: number }): Promise<void> {
    if (!this.remote) {
      await this.inner.warm?.(url, opts);
    }
  }

  cancelWarm(): void {
    this.inner.cancelWarm?.();
  }

  async prefetchAt(seconds: number, opts?: { seconds?: number }): Promise<void> {
    if (!this.remote) {
      await this.inner.prefetchAt?.(seconds, opts);
    }
  }

  async prerollAt(seconds: number): Promise<void> {
    if (!this.remote) {
      await this.inner.prerollAt?.(seconds);
    }
  }

  setStandbyDecoder(enabled: boolean): void {
    this.inner.setStandbyDecoder?.(enabled);
  }

  isPrerolled(seconds: number): boolean {
    return !this.remote && (this.inner.isPrerolled?.(seconds) ?? false);
  }

  isLive(): boolean {
    return this.inner.isLive?.() ?? false;
  }

  /** The receiver holds its own buffer: the bar shows it full rather than the idle local buffer. */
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
    if (this.remote) {
      this.localMuted = true;

      return;
    }

    this.inner.mute();
  }

  unmute(): void {
    if (this.remote) {
      this.localMuted = false;

      return;
    }

    this.inner.unmute();
  }

  videoWidth(): number {
    return this.inner.videoWidth();
  }

  videoHeight(): number {
    return this.inner.videoHeight();
  }

  audioTracks(): AudioTrack[] {
    return this.inner.audioTracks();
  }

  setAudioTrack(idx: number): void {
    this.inner.setAudioTrack(idx);
  }

  subtitleTracks(): SubtitleTrack[] {
    return this.inner.subtitleTracks();
  }

  setSubtitleTrack(idx: number | null): void {
    this.inner.setSubtitleTrack(idx);
  }

  qualityLevels(): QualityLevel[];
  qualityLevels(opts: { includeUnsupported: true }): QualityLevel[];
  qualityLevels(opts?: { includeUnsupported: true }): QualityLevel[] {
    return opts
      ? this.inner.qualityLevels(opts)
      : this.inner.qualityLevels();
  }

  setQuality(idx: number | 'auto'): void {
    this.inner.setQuality(idx);
  }

  currentLevel(): number {
    return this.inner.currentLevel();
  }

  bandwidthEstimate(): number {
    return this.inner.bandwidthEstimate?.() ?? 0;
  }

  mediaElement(): HTMLVideoElement {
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

  /** A browser media key can start the element itself; the receiver stays the only output. */
  private readonly keepLocalPaused = (): void => {
    if (this.remote) {
      this.inner.pause();
    }
  };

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
        this.fire('playing');
      }

      return;
    }

    this.remotePaused = true;
    this.fire('ended');
  }

  /** A backend event made by the cast; the player reads the state from the backend, not the payload. */
  private fire(event: CastEvent): void {
    for (const listener of [...this.castListeners.get(event) ?? []]) {
      listener();
    }
  }
}
