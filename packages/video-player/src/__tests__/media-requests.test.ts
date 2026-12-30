// Copyright (c) NoMercy Entertainment
// SPDX-License-Identifier: Apache-2.0

import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NMVideoPlayer } from '../index';
import { DesktopUiPlugin } from '../plugins/desktop-ui';

const baseUrl = 'https://media.example.com/library';
const manifest = '/previews/film.vtt';
const sheet = 'sheet.webp';
const bearerToken = 'example-preview';
const preview = `WEBVTT

00:00:00.000 --> 00:00:05.000
${sheet}#xywh=0,0,160,90
`;

let player: NMVideoPlayer;
let requests: Request[];

class PreviewImage extends EventTarget {
  onload?: () => void;

  set src(address: string) {
    if (address.startsWith('blob:')) {
      this.onload?.();
    }
  }
}

async function servePreview(input: RequestInfo | URL, options?: RequestInit): Promise<Response> {
  const request = new Request(input, options);

  requests.push(request);

  return new Response(request.url.endsWith(manifest)
    ? preview
    : new Uint8Array([1, 2, 3]));
}

beforeEach(async () => {
  vi.useFakeTimers();
  requests = [];
  vi.stubGlobal('fetch', servePreview);
  vi.stubGlobal('Image', PreviewImage);
  const mount = document.createElement('div');
  const style = document.createElement('style');

  style.id = 'desktop-ui-styles';
  document.body.appendChild(style);
  mount.id = 'preview';
  mount.className = 'nomercyplayer';
  document.body.appendChild(mount);
  player = new NMVideoPlayer(mount.id);
  player.addPlugin(DesktopUiPlugin);

  player.setup({
    baseUrl,
    auth: { bearerToken: () => bearerToken },
    playlist: [{
      id: 'film',
      title: 'Film',
      url: '/film.mp4',
      previewSpriteUrl: manifest,
    }],
  });

  await player.ready();
  await vi.advanceTimersByTimeAsync(0);
});

afterEach(async () => {
  await player.dispose();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.replaceChildren();
});

// line-start/seek-sprite-no-auth
it('sends the bearer token for the seek preview image', () => {
  const images = requests.filter((request) => request.url.endsWith(sheet));

  expect(images.map((request) => request.headers.get('Authorization'))).toEqual([
    `Bearer ${bearerToken}`,
  ]);
});

// system-setup/sprites-use-auth
it('requests the protected preview and its sheet from the media server', () => {
  const previews = requests.filter((request) => request.url.includes('/previews/'));

  expect(previews.map((request) => request.url)).toEqual([
    `${baseUrl}${manifest}`,
    `${baseUrl}/previews/${sheet}`,
  ]);

  expect(previews[0]?.headers.get('Authorization')).toBe(`Bearer ${bearerToken}`);
});
