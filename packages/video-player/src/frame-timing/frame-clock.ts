import { DecodedFrameMonitor } from './decoded-frame-monitor';

export interface FrameObserver {
  canSampleVideo(video: HTMLVideoElement): boolean;
  indexedFrameCount(video: HTMLVideoElement): number | undefined;
  packetTimeMs(video: HTMLVideoElement): number | undefined;
}

export class FrameClock {
  constructor(
    private observer: () => FrameObserver | undefined,
    private draw: (time: number, rate: number, display?: VideoFrameCallbackMetadata, count?: number) => void,
  ) {}

  get video() { return this.clock?.video; }

  restart() {
    if (this.clock) this.watchVideo(this.clock.video);
  }

  resume(source?: HTMLVideoElement) {
    if (source && !source.paused && this.clock?.video === source) this.clock.monitor.start();
  }

  private clock?: {
    video: HTMLVideoElement;
    frame: number;
    monitor: DecodedFrameMonitor;
    timeMs?: number;
    silence?: { since: number; position: number };
  };

  detachVideo(): void {
    if (!this.clock) return;

    this.clock.monitor.detach();
    this.clock.video.cancelVideoFrameCallback(this.clock.frame);
    delete this.clock;
  }

  private watchVideo(video: HTMLVideoElement): void {
    this.detachVideo();

    const present: VideoFrameRequestCallback = (_now, metadata) => {
      if (this.clock !== clock) return;

      this.clock.frame = video.requestVideoFrameCallback(present);

      if (video.seeking) return;

      delete this.clock.silence;
      this.clock.timeMs = metadata.mediaTime * 1000;
      this.clock.monitor.observed(this.clock.timeMs);

      if (!video.paused) {
        this.draw(this.clock.timeMs, video.playbackRate, metadata);
      }
    };

    const clock: NonNullable<typeof this.clock> = {
      video,
      frame: video.requestVideoFrameCallback(present),
      monitor: new DecodedFrameMonitor(
        video,
        () => this.clock === clock && !!this.observer()?.canSampleVideo(video),
        (count) => {
          if (this.clock !== clock) return;

          delete this.clock.silence;
          delete this.clock.timeMs;
          this.draw(video.currentTime * 1000, video.playbackRate, undefined, count);
        },
        () => this.observer()?.indexedFrameCount(video),
        () => this.observer()?.packetTimeMs?.(video),
      ),
    };

    this.clock = clock;
  }

  // A decoder can expose the callback API but never call back after a seek
  // or resume. Wait for both elapsed time and advancing media before using
  // the element clock. A callback or a confirmed decoder sample takes over
  // again immediately. A new seek gets its own subscription and grace period.
  needsClockFallback(video: HTMLVideoElement): boolean {
    const clock = this.clock;

    if (!clock)
      return true;

    const stopped = video.paused || video.seeking || video.error || video.playbackRate <= 0;

    if (stopped || video.readyState < 2) {
      delete clock.silence;

      return false;
    }

    const now = performance.now();
    const position = video.currentTime;

    if (!clock.silence || position < clock.silence.position) {
      clock.silence = { since: now, position };

      return false;
    }

    if (now - clock.silence.since < 100 || position === clock.silence.position)
      return false;

    clock.silence.position = position;
    delete clock.timeMs;

    return true;
  }

  presentationTime(video: HTMLVideoElement): number {
    if (typeof video.requestVideoFrameCallback === 'function' && this.clock?.video !== video) {
      this.watchVideo(video);
    }

    return this.clock?.timeMs ?? video.currentTime * 1000;
  }
}
