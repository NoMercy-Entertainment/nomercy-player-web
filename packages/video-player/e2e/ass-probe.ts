import type { Sample, SelectTrack } from './ass-draws';
import { Draws, observe } from './ass-draws';

function percentile(values: number[], fraction: number) {
  const sorted = values.slice().sort((first, second) => first - second);

  return sorted[Math.max(0, Math.ceil(sorted.length * fraction) - 1)] ?? null;
}

function summary(rows: Sample[], intervals: number[]) {
  const refreshMs = percentile(intervals, 0.5);

  if (!refreshMs || !rows.length)
    throw new Error('Missing display cadence or video callbacks');

  const updates = rows.filter((row) => row.kind === 'frame');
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
    reused: rows.filter((row) => row.kind === 'reused').length,
    changed: offsets.length,
    late: offsets.filter((ms) => ms > 0).length,
    beyondRefresh: offsets.filter((ms) => ms > refreshMs).length,
    p95Ms: percentile(offsets, 0.95),
    maxMs: Math.max(...offsets),
  };
}

function cadence() {
  const intervals: number[] = [];
  let previous = 0;
  let animation = 0;

  const refresh = (now: number) => {
    if (previous && now > previous) {
      intervals.push(now - previous);
    }

    previous = now;
    animation = requestAnimationFrame(refresh);
  };

  animation = requestAnimationFrame(refresh);

  return {
    intervals,
    stop: () => cancelAnimationFrame(animation),
  };
}

export async function measure(video: HTMLVideoElement, select: SelectTrack) {
  const trace = new Draws();
  const dispose = observe(trace);
  const rows: Sample[] = [];
  let handle = 0;

  const presented: VideoFrameRequestCallback = (callbackMs, metadata) => {
    const mediaMs = metadata.mediaTime * 1000;

    const sample = {
      mediaMs,
      callbackMs,
      sequence: metadata.presentedFrames,
      expectedMs: metadata.expectedDisplayTime,
    };

    trace.presented(sample);
    rows.push(sample);
    handle = video.requestVideoFrameCallback(presented);
  };

  try {
    await select(trace.watch);
    const display = cadence();

    try {
      handle = video.requestVideoFrameCallback(presented);
      await video.play();
      await waitForEnd(video);

      return {
        result: summary(rows, display.intervals),
        rows,
      };
    } finally {
      display.stop();
      video.cancelVideoFrameCallback(handle);
    }
  } finally {
    dispose();
  }
}

function waitForEnd(video: HTMLVideoElement) {
  return new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Timing playback stalled')), 20000);

    video.addEventListener('ended', () => {
      clearTimeout(timeout);
      resolve();
    }, { once: true });
  });
}
