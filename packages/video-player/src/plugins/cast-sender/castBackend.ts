// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  AudioTrack,
  HdrOnSdrFallback,
  LiveSyncOptions,
  QualityLevel,
  SourceVersion,
  SubtitleTrack,
  VideoCodec,
} from '@nomercy-entertainment/nomercy-player-core';
import type {
  BackendEvent,
  BackendEventPayload,
  IVideoBackend,
  StreamResolver,
} from '../../adapters/video-backend/IVideoBackend';
import { CastBackend as CoreCastBackend } from '@nomercy-entertainment/nomercy-player-core';

const CAST_EVENTS = new Set<BackendEvent>([
  'play',
  'playing',
  'pause',
  'ended',
  'timeupdate',
  'waiting',
  'stalled',
]);

export class CastBackend extends CoreCastBackend<BackendEventPayload, IVideoBackend>
  implements IVideoBackend {
  readonly kind: IVideoBackend['kind'];
  readonly canStartAt?: boolean;
  readonly reportsAudioTrackApplied?: true;
  /** Optional on the interface: present only when the local backend has the audio taps. */
  readonly outputNode?: (ctx: AudioContext) => AudioNode;
  readonly analysisNode?: (ctx: AudioContext) => AudioNode;
  private localMuted = false;

  constructor(inner: IVideoBackend) {
    super(inner);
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

  protected override forwardsLocal(event: BackendEvent): boolean {
    return !CAST_EVENTS.has(event);
  }

  protected override afterPlay(): void {
    this.fire('playing');
  }

  protected override pauseLocal(): void {
    const element = this.inner.mediaElement();

    this.localMuted = element.muted;
    this.inner.pause();
    element.muted = true;
    this.inner.on('play', this.keepLocalPaused);
  }

  protected override restoreLocal(): void {
    this.inner.off('play', this.keepLocalPaused);
    this.inner.mediaElement().muted = this.localMuted;
  }

  playingVersion(): string | undefined {
    return this.inner.playingVersion?.();
  }

  setOpenVersions(versions: ReadonlyArray<SourceVersion>): void {
    this.inner.setOpenVersions?.(versions);
  }

  async load(url: string, opts?: Parameters<IVideoBackend['load']>[1]): Promise<void> {
    await this.inner.load(url, opts);
    await this.loadRemote(opts?.startTime ?? 0);
  }

  duration(): number {
    const local = this.inner.duration();
    const receiver = this.remote?.duration();

    if (receiver === undefined || !Number.isFinite(receiver) || receiver <= 0)
      return local;

    return Number.isFinite(local)
      ? Math.max(local, receiver)
      : receiver;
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

  private readonly keepLocalPaused = (): void => {
    if (this.remote) {
      this.inner.pause();
    }
  };
}
