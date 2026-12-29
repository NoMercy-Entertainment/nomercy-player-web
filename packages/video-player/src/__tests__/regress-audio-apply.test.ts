// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Regression cells for the video-player side of the audio switch (629152fe):
 * the html5 backend declares it reports the switch, the facade releases a pick
 * only for the index the backend reports, and a default-language pick made by
 * `_selectDefaultAudio` waits for that report like a user's pick.
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Html5VideoBackend } from '../adapters/video-backend/html5';
import { NMVideoPlayer } from '../index';

const TRACKS = [
  {
    id: 'audio-0',
    language: 'en',
    label: 'English',
    default: true,
  },
  {
    id: 'audio-1',
    language: 'nl',
    label: 'Dutch',
  },
];

const wait = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

async function makePlayer(config: Record<string, unknown> = {}): Promise<{
  player: NMVideoPlayer;
  backend: Html5VideoBackend;
  applied: number[];
}> {
  const backend = new Html5VideoBackend(document.createElement('div'));
  const player = new NMVideoPlayer('regress-audio-apply').setup({
    backendFactory: () => backend,
    ...config,
  });

  await player.backend('html5');
  backend.audioTracks = () => TRACKS;
  const applied: number[] = [];

  backend.setAudioTrack = (index: number) => { applied.push(index); };

  return {
    player,
    backend,
    applied,
  };
}

describe('VAPPLY: video-player audio switch is announced after the backend applies it', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="regress-audio-apply"></div>';
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
  });

  afterEach(() => {
    document.body.innerHTML = '';
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
  });

  it('VAPPLY-1 the html5 backend declares that it reports applied audio switches', () => {
    expect(new Html5VideoBackend(document.createElement('div')).reportsAudioTrackApplied).toBe(true);
  });

  it('VAPPLY-2 a report for another index does not announce the pending pick', async () => {
    const { player, backend } = await makePlayer();
    const seen: Array<number | null> = [];

    player.on('audioTrack', (data) =>
      seen.push(data.id));

    const pending = player.audioTrack(1);

    await wait();
    backend.emit('audio-track-switched', { index: 0 });
    await wait();
    expect(seen).toEqual([]);

    backend.emit('audio-track-switched', { index: 1 });
    await pending;

    expect(seen).toEqual([1]);
  });

  it('VAPPLY-3 a duplicate report announces the pick once', async () => {
    const { player, backend } = await makePlayer();
    const seen: Array<number | null> = [];

    player.on('audioTrack', (data) =>
      seen.push(data.id));

    const pending = player.audioTrack(1);

    await wait();
    backend.emit('audio-track-switched', { index: 1 });
    backend.emit('audio-track-switched', { index: 1 });
    await pending;
    await wait();

    expect(seen).toEqual([1]);
  });

  it('VAPPLY-4 a default-language pick when the list arrives is announced only after the backend reports it', async () => {
    const { player, backend, applied } = await makePlayer({ defaultAudioLanguage: 'nl' });
    const seen: Array<number | null> = [];

    player.on('audioTrack', (data) =>
      seen.push(data.id));

    backend.emit('audioTracks', { tracks: TRACKS });
    await wait();

    expect(applied).toEqual([1]);
    expect(seen).toEqual([]);

    backend.emit('audio-track-switched', { index: 1 });
    await wait();

    expect(seen).toEqual([1]);
  });

  // An app puts the saved language back while the film opens; `mediaReady` came before the switch was applied.
  it('VAPPLY-5 the defaults leave a pick alone that the backend has not applied yet', async () => {
    const { player, applied } = await makePlayer();

    void player.audioTrack(1);
    await wait();
    player.emit('mediaReady', undefined);
    await wait();

    expect(applied).toEqual([1]);
  });

  it('VAPPLY-6 a pick that is not applied yet goes before the default language', async () => {
    const { player, backend, applied } = await makePlayer({ defaultAudioLanguage: 'en' });

    void player.audioTrack(1);
    await wait();
    backend.emit('audioTracks', { tracks: TRACKS });
    await wait();

    expect(applied).toEqual([1]);
  });

  it('VAPPLY-7 a pick that is not applied yet follows its language into another track list', async () => {
    const { player, backend, applied } = await makePlayer();

    void player.audioTrack(1);
    await wait();
    backend.audioTracks = () => [...TRACKS].reverse();
    player.emit('mediaReady', undefined);
    await wait();

    expect(applied).toEqual([1, 0]);
  });

  it('VAPPLY-8 the defaults leave a pick without a language alone', async () => {
    const { player, backend, applied } = await makePlayer();

    backend.audioTracks = () => TRACKS.map(({ id, label }, index) => ({
      id,
      label,
      default: index === 0,
    }));

    void player.audioTrack(1);
    await wait();
    player.emit('mediaReady', undefined);
    await wait();

    expect(applied).toEqual([1]);
  });
});
