import type { IPlatform } from '@nomercy-entertainment/nomercy-player-core';
import { browserPlatform } from '@nomercy-entertainment/nomercy-player-core';

interface FullscreenVideo extends HTMLVideoElement {
  webkitDisplayingFullscreen?: boolean;
  webkitEnterFullscreen?(): void;
  webkitExitFullscreen?(): void;
}

interface Display {
  container: HTMLElement;
  videoElement: FullscreenVideo | undefined;
  platform(): IPlatform;
}

export function ownsFullscreen(player: Display): boolean {
  const { container, videoElement } = player;
  const document = container.ownerDocument;
  const target = document.fullscreenElement;

  if (target)
    return target === container || target === videoElement;

  if ('webkitFullscreenElement' in document && document.webkitFullscreenElement) {
    return document.webkitFullscreenElement === container ||
      document.webkitFullscreenElement === videoElement;
  }

  return Boolean(videoElement?.webkitDisplayingFullscreen);
}

export function ownsPip(player: Display): boolean {
  const video = player.videoElement;

  return Boolean(video && video.ownerDocument.pictureInPictureElement === video);
}

export function canFloat(video?: HTMLVideoElement): boolean {
  if (!video || !video.videoWidth || !video.readyState)
    return false;

  return video.ownerDocument.pictureInPictureEnabled &&
    !video.disablePictureInPicture &&
    typeof video.requestPictureInPicture === 'function';
}

export async function setFullscreen(player: Display, active: boolean): Promise<void> {
  const platform = player.platform();
  const { fullscreen, pip } = platform;
  const video = player.videoElement;

  if (!fullscreen) return;

  if (!active) {
    if (video?.webkitDisplayingFullscreen && video.webkitExitFullscreen)
      return video.webkitExitFullscreen();

    return fullscreen.exit();
  }

  if (platform === browserPlatform && ownsPip(player)) {
    await pip?.exit();
  }

  if (platform === browserPlatform && !player.container.requestFullscreen) {
    if (video?.webkitEnterFullscreen)
      return video.webkitEnterFullscreen();
  }

  return fullscreen.enter(player.container);
}

const EXIT_TIMEOUT_MS = 3000;

// Chromium resolves exitFullscreen before delivering fullscreenchange.
function leaveFullscreen(player: Display): Promise<void> {
  const document = player.container.ownerDocument;

  if (!document.fullscreenElement)
    return setFullscreen(player, false);

  return new Promise((resolve, reject) => {
    const timer = setTimeout(expired, EXIT_TIMEOUT_MS);

    function cleanup(): void {
      clearTimeout(timer);
      document.removeEventListener('fullscreenchange', changed);
    }

    function changed(): void {
      if (document.fullscreenElement) return;

      cleanup();
      resolve();
    }

    function expired(): void {
      cleanup();
      reject(new Error('Fullscreen exit timed out'));
    }

    document.addEventListener('fullscreenchange', changed);

    void setFullscreen(player, false).catch((error: Error) => {
      cleanup();
      reject(error);
    });
  });
}

export async function setPip(player: Display, video: HTMLVideoElement): Promise<void> {
  const platform = player.platform();

  if (platform === browserPlatform && ownsFullscreen(player)) {
    await leaveFullscreen(player);
  }

  if (video === player.videoElement) {
    await platform.pip?.enter(video);
  }
}
