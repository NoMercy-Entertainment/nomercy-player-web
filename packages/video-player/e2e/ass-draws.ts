// Test-only probe. Record the end of the actual mask draw, without reading video pixels.
import type { RenderedFrame, TrackRenderer } from '@nomercy-entertainment/nomercy-libass';
import { MaskCompositor } from '@nomercy-entertainment/nomercy-libass';

interface RenderTime {
  mediaMs: number;
  renderStartMs: number;
}

export interface Sample {
  sequence: number;
  mediaMs: number;
  callbackMs: number;
  expectedMs: number;
  renderStartMs?: number;
  paintedMs?: number;
  kind?: 'frame' | 'reused';
}

export type SelectTrack = (watch: (renderer: TrackRenderer | null) => void) => Promise<void>;

// The player paints the paused picture during track selection, before play().
// Match repeated timestamps only while that same mask is still on the surface.
export class Draws {
  private media = new WeakMap<RenderedFrame, RenderTime>();
  private samples = new Map<number, Sample>();
  private visible: (RenderTime & { paintedMs: number }) | undefined;
  private restore?: () => void;

  watch = (renderer: TrackRenderer | null) => {
    if (!renderer || this.restore)
      throw new Error('Expected one ASS renderer');

    const render = renderer.render;

    this.restore = () => {
      renderer.render = render;
    };

    renderer.render = async (time, force) => {
      const renderStartMs = performance.now();
      const result = await render.call(renderer, time, force);

      this.media.set(result, {
        mediaMs: time.mediaTimeMs,
        renderStartMs,
      });

      return result;
    };
  };

  clear() {
    this.visible = undefined;
  }

  painted(frame: RenderedFrame) {
    if (frame.kind === 'unchanged' || frame.kind === 'held') return;

    this.clear();
    const time = this.media.get(frame);

    if (!time || frame.kind !== 'frame' || !frame.images.length) return;

    const paintedMs = performance.now();

    this.visible = {
      ...time,
      paintedMs,
    };

    const sample = this.samples.get(time.mediaMs);

    if (sample && sample.paintedMs === undefined) {
      sample.renderStartMs = time.renderStartMs;
      sample.paintedMs = paintedMs;
      sample.kind = 'frame';
    }
  }

  presented(sample: Sample) {
    if (this.visible?.mediaMs === sample.mediaMs) {
      sample.renderStartMs = this.visible.renderStartMs;
      sample.paintedMs = this.visible.paintedMs;
      sample.kind = 'reused';
    }

    this.samples.set(sample.mediaMs, sample);
  }

  dispose() {
    this.restore?.();
  }
}

export function observe(trace: Draws) {
  const { paint, clear, setSurface } = MaskCompositor.prototype;

  MaskCompositor.prototype.clear = function () {
    trace.clear();
    clear.call(this);
  };

  MaskCompositor.prototype.setSurface = function (surface) {
    trace.clear();
    setSurface.call(this, surface);
  };

  MaskCompositor.prototype.paint = function (frame) {
    paint.call(this, frame);
    trace.painted(frame);
  };

  return () => {
    trace.dispose();
    MaskCompositor.prototype.paint = paint;
    MaskCompositor.prototype.setSurface = setSurface;
    MaskCompositor.prototype.clear = clear;
  };
}
