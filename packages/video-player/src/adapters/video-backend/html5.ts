// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  AudioTrack,
  DisplayRangeProbe,
  FaultRecoveryOptions,
  HdrOnSdrFallback,
  HostState,
  LiveSyncOptions,
  PlayerError,
  QualityLevel,
  SourceVersion,
  SubtitleTrack,
  VideoCodec,
} from '@nomercy-entertainment/nomercy-player-core';
import type { HlsInstance } from './hls-instance';
import type {
  BackendEventPayload,
  BackendState,
  IVideoBackend,
  StreamResolver,
} from './IVideoBackend';
import type { BackendLoadOptions } from './source-opening';
import { MediaElementBackend, playsNativeHls } from '@nomercy-entertainment/nomercy-player-core';
import { BackendParts } from './backend-parts';
import { bufferedEnd } from './buffered-end';
import { wireElementEvents } from './element-events';
import { elementIn, elementOwners } from './element-owners';
import { closeSource } from './source-closing';
import { swapToStandby } from './standby-swap';

/**
 * Default video backend. Wraps an `<HTMLVideoElement>` for transport.
 *
 * HLS support: native pass-through when `canPlayType` reports support,
 * otherwise dynamically imports `hls.js` and attaches it. `hls.js` is a
 * runtime dependency of nomercy-player-core, not a peer dependency, so an
 * npm consumer installs it without asking. The IIFE build externalizes it
 * as `window.Hls`; the ESM build resolves it from node_modules. MSE /
 * WebCodecs backends ship later.
 */
export class Html5VideoBackend
  extends MediaElementBackend<HTMLVideoElement, BackendEventPayload>
  implements IVideoBackend {
  readonly kind = 'html5' as const;
  readonly reportsAudioTrackApplied = true as const;

  private hls: HlsInstance | undefined;
  private _preferHlsJs = false;
  private _fetch: FaultRecoveryOptions['fetch'];
  private _stopHostWatch: (() => void) | undefined;

  private readonly _parts = new BackendParts({
    backend: this,
    element: () => this.element,
    setElement: (element) => {
      this.element = element;
    },
    ownsElement: () => this.ownsElement,
    domHandlers: () => this.domHandlers,
    detachDomBridges: (element) => this.detachDomBridges(element),
    routeSecondary: (element) => this.routeSecondary(element),
    hls: () => this.hls,
    setHls: (hls) => {
      this.hls = hls;
      this.hlsInstance = hls;
    },
    // Stays in this file: auto-advance-and-scrub.test.ts reads its text for this setting.
    hlsSettings: { startFragPrefetch: true },
    useNativeHls: () => playsNativeHls(this.element, this._preferHlsJs),
    authHeader: () => this._authHeaderProvider,
    authHeaderFor: (url) => this._authHeaderProvider?.(url),
    probeCodecCapabilities: () => this._probeCodecCapabilities(),
    loadSignal: () => this.loadSignal(),
    fetch: () => this._fetch ?? globalThis.fetch,
  });

  constructor(container: HTMLElement) {
    const { element, ownsElement } = elementIn(container);

    super(element, ownsElement, 'html5');
    this.element.preservesPitch = true;
    wireElementEvents(this._parts);
    this._parts.displayRange.wire();
    this._parts.paneWatch.wire();
  }

  // ── Lifecycle ──

  /**
   * `startTime` is consumed natively (declared via `canStartAt`): the hls.js
   * path maps it to `startPosition` so the FIRST fragment fetched is the one
   * containing the offset — fragment 0 is never requested. The native /
   * progressive path sets `element.currentTime` once metadata arrives.
   */
  readonly canStartAt: boolean = true;

  load(url: string, opts?: BackendLoadOptions): Promise<void> {
    return this._parts.opening.load(url, opts);
  }

  setOpenVersions(versions: ReadonlyArray<SourceVersion>): void {
    this._parts.opening.setOpenVersions(versions);
  }

  playingVersion(): string | undefined {
    return this._parts.report.versionAt(this.currentLevel())?.id;
  }

  setFaultRecovery(options: FaultRecoveryOptions): void {
    this._parts.recovery.configure(options);
    this._fetch = options.fetch;
  }

  setLiveSync(options: LiveSyncOptions): void {
    this._parts.liveEdge.setLiveSync(options);
  }

  setPreferHlsJs(prefer: boolean): void {
    this._preferHlsJs = prefer;
  }

  setStartBitrateLimit(bitsPerSecond: number | undefined): void {
    this._parts.variants.setStartBitrateLimit(bitsPerSecond);
  }

  setVideoCodecOrder(codecOrder: ReadonlyArray<VideoCodec> | undefined): void {
    this._parts.levelLimits.setVideoCodecOrder(codecOrder);
  }

  setHostState(host: HostState): void {
    this._stopHostWatch?.();
    this._parts.variants.setHostState(host);

    this._stopHostWatch = host.onChange(() => {
      if (this.hls) {
        void this._parts.levelLimits.prepare(this.hls);
      }
    });
  }

  override playbackRate(): number;
  override playbackRate(rate: number): void;
  override playbackRate(rate?: number): number | void {
    const { session, liveEdge } = this._parts;

    if (rate === undefined) {
      return session.live
        ? liveEdge.viewerRate()
        : super.playbackRate();
    }

    liveEdge.chooseRate(rate);
    super.playbackRate(rate);

    liveEdge.applyToHls(rate);
  }

  isLive(): boolean {
    return this._parts.session.live || (!this.hls && this.element.duration === Number.POSITIVE_INFINITY);
  }

  async warm(url: string, opts?: { segments?: number }): Promise<void> {
    await this._parts.warmAhead.warm(url, opts);
  }

  cancelWarm(): void {
    this._parts.warmAhead.cancel();
  }

  async prefetchAt(seconds: number, opts?: { seconds?: number }): Promise<void> {
    await this._parts.warmAhead.prefetchAt(seconds, opts);
  }

  setStandbyDecoder(enabled: boolean): void {
    this._parts.standbySwap.setStandbyDecoder(enabled);
  }

  isPrerolled(seconds: number): boolean {
    return this._parts.standbySwap.isPrerolled(seconds);
  }

  async prerollAt(seconds: number): Promise<void> {
    await this._parts.standbySwap.prerollAt(seconds);
  }

  protected override secondaryElement(): HTMLVideoElement | undefined {
    return this._parts.standbySwap.standbyElement();
  }

  override currentTime(): number;
  override currentTime(seconds: number): void;
  override currentTime(seconds?: number): number | void {
    const { session, restart, liveEdge } = this._parts;

    if (seconds === undefined)
      return session.switching?.seconds ?? super.currentTime();

    restart.drop();

    if (session.switching) {
      session.switching.seconds = seconds;

      if (this.hls) {
        this.hls.config.startPosition = seconds;
      }

      return;
    }

    const target = liveEdge.seekTarget(seconds);

    if (this.isPrerolled(target) && swapToStandby(this._parts, target)) return;

    super.currentTime(target);
  }

  unload(): void {
    this.abortLoad();
    closeSource(this._parts);
  }

  dispose(): void {
    this._parts.warmAhead.cancel();
    this._stopHostWatch?.();

    this._parts.outage.cancelRetry();

    this._parts.displayRange.teardown();
    this._parts.paneWatch.teardown();
    this._parts.sound.teardown();
    this.unload();
    this.detachDomBridges(this.element);

    const mayRemove = this.ownsElement && !elementOwners.has(this.element);

    if (mayRemove && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
  }

  // ── Transport, time, volume — inherited from MediaElementBackend ──
  // play / pause / stop / currentTime / duration / bufferedRanges / seekable /
  // playbackRate / volume / mute / unmute / captureStream / setSinkId /
  // getSinkId / mediaKeys / setMediaKeys / mediaElement / pauseLoader /
  // resumeLoader / loaderState / setAuthHeaderProvider

  /**
   * Wire the lookup that asks the player's stream registry for a consumer's
   * factory. Without it the backend keeps its own HLS and progressive handling
   * and a registered factory is never consulted.
   */
  setStreamResolver(resolver: StreamResolver): void {
    this._parts.opening.streamResolver = resolver;
  }

  // ── Time / position (video-specific: buffered uses currentTime walk) ──

  buffered(): number {
    return bufferedEnd(this.element);
  }

  // ── Video-specific ──

  videoWidth(): number {
    return this.element.videoWidth;
  }

  videoHeight(): number {
    return this.element.videoHeight;
  }

  audioTracks(): AudioTrack[] {
    return this._parts.audioTracks.list();
  }

  override play(): Promise<void> {
    const { session } = this._parts;

    if (session.live && this.element.currentTime < session.liveStart) {
      this.element.currentTime = this.hls?.liveSyncPosition ?? session.liveStart;
    }

    if (!session.switching)
      return super.play();

    session.switching.isPlaying = true;

    return Promise.resolve();
  }

  override hasSource(): boolean {
    return super.hasSource() || (this.isLive() && this.element.seekable.length > 0);
  }

  override pause(): void {
    const { session, restart } = this._parts;

    // An element the browser already paused tells no second pause.
    restart.wantPlay(false);

    if (session.switching) {
      session.switching.isPlaying = false;
    }

    super.pause();
  }

  setAudioTrack(idx: number): void {
    const { session, audioTracks } = this._parts;

    if (session.switching) {
      session.switching.audioTrack = idx;

      return;
    }

    audioTracks.select(idx);
  }

  subtitleTracks(): SubtitleTrack[] {
    return this._parts.captions.subtitleTracks();
  }

  setSubtitleTrack(idx: number | null): void {
    const { session, captions } = this._parts;

    if (session.switching) {
      session.switching.subtitleTrack = idx;

      return;
    }

    captions.setSubtitleTrack(idx);
  }

  qualityLevels(): QualityLevel[];
  qualityLevels(opts: { includeUnsupported: true }): QualityLevel[];
  qualityLevels(opts?: { includeUnsupported?: true }): QualityLevel[] {
    return this._parts.quality.qualityLevels(opts);
  }

  private async _probeCodecCapabilities(): Promise<void> {
    await this._parts.variants.ask(this.hls?.levels ?? []);
  }

  setQuality(idx: number | 'auto'): void {
    this._parts.quality.setQuality(idx);
  }

  currentLevel(): number {
    return this._parts.quality.currentLevel();
  }

  /**
   * Live throughput estimate in bits per second, read straight off the
   * active hls.js instance's own EWMA estimator. `0` when no HLS instance
   * is bound (native/progressive playback, or before `load()` has attached
   * one) — the kit's public `bandwidth()` treats `0` as "no estimate yet",
   * so this never reports a stale or fabricated number.
   */
  bandwidthEstimate(): number {
    return this.hls?.bandwidthEstimate ?? 0;
  }

  measuredBandwidth(): number | undefined {
    return this._parts.connection.bandwidth();
  }

  // ── State ──

  state(): BackendState {
    return this._parts.session.stateOn(this.element);
  }

  // ── Capability surface ──
  // captureStream / setSinkId / getSinkId / mediaKeys / setMediaKeys /
  // mediaElement / pauseLoader / resumeLoader / loaderState
  // — all inherited from MediaElementBackend

  outputProtectionState(): 'unrestricted' | 'restricted' | 'unsupported' {
    // Real HDCP probing requires DRM platform-specific keys. Default
    // 'unrestricted' so plugins can probe without throwing; the DRM
    // plugin overrides this once a key system is wired.
    return 'unrestricted';
  }

  // ── Web Audio graph tap ───────────────────────────────────────────────────

  /**
   * Returns the tail of the backend's Web Audio graph (a `GainNode` whose
   * output flows to `ctx.destination` by default). Mirrors
   * `AudioElementBackend.outputNode` exactly. The graph is built lazily on
   * first call so backends that are never tapped pay zero Web Audio cost and
   * the autoplay policy is never triggered ahead of user interaction.
   *
   * `AudioGraphPlugin` disconnects the baseline `outputGain → destination`
   * routing and rewires through its effect chain on `use()`.
   */
  outputNode(ctx: AudioContext): AudioNode {
    return this._parts.sound.outputNode(ctx);
  }

  /**
   * Returns the raw `MediaElementAudioSourceNode` — the pre-volume source —
   * so that `AudioGraphPlugin` can tap the `AnalyserNode` upstream of the
   * volume fader and produce volume-independent spectrum/FFT magnitudes.
   */
  analysisNode(ctx: AudioContext): AudioNode {
    return this._parts.sound.analysisNode(ctx);
  }

  // ── Events ──
  // `on`, `off`, `once`, `emit`, `hasListeners` are inherited from
  // `EventEmitter<BackendEventPayload>` — no per-class storage, no
  // per-method casts. The map is generic over the payload map so
  // every call site narrows automatically.

  // ── HLS error recovery ──

  /**
   * True while the ladder is riding out a source the server stopped serving —
   * see `_recoveringFromOutage`. A consumer probes server reachability on this
   * so its own offline screen rises from the evidence that arrives first.
   */
  get isRecoveringFromOutage(): boolean {
    return this._parts.outage.isRecovering;
  }

  stopSource(cause: PlayerError): void {
    this._parts.source.stopSource(cause);
  }

  // ── Display- and pane-aware ABR helpers ──

  /**
   * Consumer policy for an all-HDR item on an SDR display with no converter.
   * Pushed once by `NMVideoPlayer` right after construction — see `IVideoBackend`.
   */
  setHdrOnSdrFallback(fallback: HdrOnSdrFallback): void {
    this._parts.levelLimits.setHdrOnSdrFallback(fallback);
  }

  setDisplayRangeProbe(probe: DisplayRangeProbe): void {
    this._parts.displayRange.setDisplayRangeProbe(probe);
  }
}
