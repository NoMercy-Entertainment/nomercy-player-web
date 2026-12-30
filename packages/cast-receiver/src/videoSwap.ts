const SAMPLE_MS = 100;
const STALL_MS = 2500;
const START_MS = 10000;
const SETTLE_MS = 300;

function presented(video: HTMLVideoElement): number {
  const quality = video.getVideoPlaybackQuality();

  return quality.totalVideoFrames - quality.droppedVideoFrames;
}

function recover(video: HTMLVideoElement, report: (reason: string) => void): void {
  const position = video.currentTime;

  video.load();
  video.currentTime = position;
  void video.play().catch(() => report('decoder-restart-failed'));
}

export function coverSwap(video: HTMLVideoElement, report: (reason: string) => void): () => void {
  const opacity = video.style.opacity;
  const callbacks = typeof video.requestVideoFrameCallback === 'function' &&
    typeof video.cancelVideoFrameCallback === 'function';
  let previous = callbacks
    ? 0
    : presented(video);
  let frame: number | undefined;
  let timestamp: number | undefined;
  let waited = 0;
  let advances = 0;
  let retried = false;

  video.style.opacity = '0';

  const finish = (): void => {
    clearInterval(timer);

    if (frame !== undefined) {
      video.cancelVideoFrameCallback(frame);
    }

    video.style.opacity = opacity;
  };

  const observe: VideoFrameRequestCallback = (_now, metadata) => {
    if (timestamp !== undefined && metadata.mediaTime > timestamp) {
      advances++;
    }

    timestamp = metadata.mediaTime;
    frame = video.requestVideoFrameCallback(observe);
  };

  if (callbacks) {
    frame = video.requestVideoFrameCallback(observe);
  }

  const sample = (): void => {
    waited += SAMPLE_MS;

    if (!callbacks) {
      const count = presented(video);

      if (count > previous) {
        advances++;
      }

      previous = count;
    }

    const moving = advances >= 2 && waited >= SETTLE_MS;

    if (moving || video.ended)
      return finish();

    if (video.paused || video.seeking) {
      if (waited >= START_MS) {
        finish();
      }

      return;
    }

    if (waited < STALL_MS) return;

    if (retried) {
      finish();
      report('decoder-stalled');

      return;
    }

    retried = true;
    advances = 0;
    timestamp = undefined;
    waited = 0;
    recover(video, report);
  };

  const timer = setInterval(sample, SAMPLE_MS);

  return finish;
}
