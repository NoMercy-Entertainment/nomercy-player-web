import { frameBackdrop } from './backdrop';
import { FrameClock } from './frame-clock';
import { FramePresenter } from './presenter';
import type { Frame, FrameSink, Presented } from './presentation';

export interface PlaybackOptions {
  presentationLeadFrames?: 0 | 1;
  synchronizedVideo?: boolean;
}

interface Layer<F extends Frame> {
  paint(frame: Presented<F>, backdrop: ReturnType<typeof frameBackdrop>): void;
  clear(): void;
  failure(error: Error): void;
}

export class OverlayPlayback<F extends Frame> {
  private presenter?: FramePresenter<F>;
  private clock = new FrameClock(() => this.presenter, (...args) => this.draw(...args));
  private inFlight = 0;
  private discontinuity = 0;
  private paused?: { time: number; generation: number };
  private source?: HTMLVideoElement;

  constructor(
    private engine: FrameSink<F>,
    private layer: Layer<F>,
    private signal: AbortSignal,
    private options?: PlaybackOptions,
  ) {}

  get busy() { return this.inFlight > 0; }

  seeking(target: EventTarget | null, current?: HTMLVideoElement): void {
    if (target === (this.clock.video ?? current)) this.invalidate(true);
  }

  seek(time: number): void {
    const video = this.clock.video;
    if (video?.mediaKeys && time !== video.currentTime) this.invalidate(false);
  }

  seeked(): void {
    if (!this.clock.video) this.invalidate(false);
  }

  private invalidate(native: boolean): void {
    this.discontinuity++;
    delete this.paused;
    this.clock.restart();
    const video = native && this.options?.synchronizedVideo !== false ? this.clock.video : undefined;
    const target = video ? { video, discontinuity: this.discontinuity } : undefined;
    if (!this.presenter?.seek(target)) this.layer.clear();
  }

  dispose(): void {
    this.clock.detachVideo();
    this.presenter?.reset();
    delete this.presenter;
    delete this.source;
    delete this.paused;
  }

  tick(video: HTMLVideoElement): Promise<void> | undefined {
    this.source = video;
    const time = this.clock.presentationTime(video);
    const fallback = this.clock.needsClockFallback(video);

    if (video.seeking) return;

    if (video.paused) {
      // At pause the element clock may still be behind the last displayed frame.
      const current = time;
      const { generation } = this.engine.stats();

      if (this.paused?.time === current && this.paused.generation === generation) return;

      this.paused = {
        time: current,
        generation,
      };

      const pending = this.draw(current, 0);

      return video.mediaKeys
        ? pending
        : undefined;
    } else {
      delete this.paused;

      if (fallback) {
        this.draw(video.currentTime * 1000, video.playbackRate);
      }
    }
  };

  private draw(
    mediaTimeMs: number,
    rate: number,
    display?: VideoFrameCallbackMetadata,
    recoveredCount?: number,
  ): Promise<void> | undefined {
    const { engine, signal } = this;

    if (signal.aborted) return;

    this.presenter ??= new FramePresenter(engine, (frame, packet) => {
      if (!signal.aborted) {
        this.layer.paint(frame, frameBackdrop(packet));
      }
    }, this.clock.video
      ? this.options?.presentationLeadFrames
      : 0);

    this.inFlight++;
    const source = this.options?.synchronizedVideo === false
      ? undefined
      : this.clock.video ?? (rate === 0 && typeof VideoFrame === 'undefined'
        ? this.source
        : undefined);
    const time = {
      display,
      recoveredCount,
      mediaTimeMs,
      rate,
      discontinuity: this.discontinuity,
    };

    return this.presenter.present(time, source).then((frame) => {
      if (!signal.aborted) this.clock.resume(source);

      if (!signal.aborted && frame.kind === 'held') {
        delete this.paused;
      }
    })
      .catch((error) => {
        if (!signal.aborted) {
          delete this.paused;
          this.layer.failure(error);
        }
      })
      .finally(() => { this.inFlight--; });
  };
}
