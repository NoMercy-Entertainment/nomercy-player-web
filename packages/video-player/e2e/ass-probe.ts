// Test-only probe. Record the end of the actual mask draw, without reading video pixels.
import type { RenderedFrame, TrackRenderer } from '@nomercy-entertainment/nomercy-libass';
import { MaskCompositor } from '@nomercy-entertainment/nomercy-libass';

interface Sample {
  sequence: number;
  mediaMs: number;
  expectedMs: number;
  paintedMs?: number;
  kind?: string;
}

function percentile(values: number[], fraction: number) {
  const sorted = values.slice().sort((first, second) => first - second);

  return sorted[Math.max(0, Math.ceil(sorted.length * fraction) - 1)] ?? null;
}

function summary(rows: Sample[], intervals: number[]) {
  const refreshMs = percentile(intervals, 0.5);

  if (!refreshMs || !rows.length)
    throw new Error('Missing display cadence or video callbacks');

  const updates = rows.filter((row) => row.kind === 'frame' || row.kind === 'empty');
  const offsets = updates.flatMap((row) =>
    row.paintedMs === undefined
      ? []
      : [row.paintedMs - row.expectedMs]);

  if (!offsets.length)
    throw new Error('No matching subtitle draws');

  return {
    refreshMs,
    callbacks: rows.length,
    sequenceGaps: rows.reduce((gaps, row, index) => {
      const previous = rows[index - 1];

      return previous
        ? gaps + Math.max(0, row.sequence - previous.sequence - 1)
        : gaps;
    }, 0),
    missing: rows.filter((row) => row.paintedMs === undefined).length,
    changed: offsets.length,
    late: offsets.filter((ms) => ms > 0).length,
    beyondRefresh: offsets.filter((ms) => ms > refreshMs).length,
    p95Ms: percentile(offsets, 0.95),
    maxMs: Math.max(...offsets),
  };
}

export async function measure(video: HTMLVideoElement, renderer: TrackRenderer) {
  const samples = new Map<number, Sample>();
  const rows: Sample[] = [];
  const media = new WeakMap<RenderedFrame, number>();
  const intervals: number[] = [];
  let previous = 0;
  let animation = 0;
  let handle = 0;

  const refresh = (now: number) => {
    if (previous && now > previous) {
      intervals.push(now - previous);
    }

    previous = now;
    animation = requestAnimationFrame(refresh);
  };

  const presented: VideoFrameRequestCallback = (_now, metadata) => {
    const mediaMs = metadata.mediaTime * 1000;

    const sample = {
      mediaMs,
      sequence: metadata.presentedFrames,
      expectedMs: metadata.expectedDisplayTime,
    };

    samples.set(mediaMs, sample);
    rows.push(sample);
    handle = video.requestVideoFrameCallback(presented);
  };

  const paint = MaskCompositor.prototype.paint;
  const render = renderer.render;

  renderer.render = async (time, force) => {
    const result = await render.call(renderer, time, force);

    media.set(result, time.mediaTimeMs);

    return result;
  };

  MaskCompositor.prototype.paint = function (frame) {
    paint.call(this, frame);
    const at = media.get(frame);
    const sample = at === undefined
      ? undefined
      : samples.get(at);

    if (sample && sample.paintedMs === undefined) {
      sample.paintedMs = performance.now();
      sample.kind = frame.kind;
    }
  };

  try {
    handle = video.requestVideoFrameCallback(presented);
    animation = requestAnimationFrame(refresh);
    await video.play();

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timing playback stalled')), 20000);

      video.addEventListener('ended', () => {
        clearTimeout(timeout);
        resolve();
      }, { once: true });
    });

    return {
      result: summary(rows, intervals),
      rows,
    };
  } finally {
    cancelAnimationFrame(animation);
    video.cancelVideoFrameCallback(handle);
    renderer.render = render;
    MaskCompositor.prototype.paint = paint;
  }
}
