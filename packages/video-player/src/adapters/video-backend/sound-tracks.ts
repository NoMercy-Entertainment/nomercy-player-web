// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { AudioTrack, SourceVersion } from '@nomercy-entertainment/nomercy-player-core';
import type { PrefetchFragment } from './hls-seek-prefetch';

export interface HlsAudioTrack {
  lang?: string;
  name?: string;
  default?: boolean;
  channels?: string;
  audioCodec?: string;
  sampleRateHz?: number;
  bitDepth?: number;
  characteristics?: string;
  details?: { fragments?: PrefetchFragment[] };
}

/** The part of the hls.js instance that the audio tracks read and write. */
interface HlsAudioHost {
  audioTracks: HlsAudioTrack[];
  audioTrack: number;
}

export interface AudioTracksOptions {
  element: () => HTMLVideoElement;
  hls: () => HlsAudioHost | undefined;
  /** The context the sound graph was built in; its channel limit is the track's `maxChannels`. */
  context: () => AudioContext | undefined;
  version: () => SourceVersion | undefined;
  onSameTrack: (change: { index: number }) => void;
  onSwitched: (change: { index: number }) => void;
  onTracks: (change: { tracks: AudioTrack[] }) => void;
}

/** Non-standard HTMLMediaElement.audioTracks, absent from lib.dom. */
interface NativeAudioTrackList {
  length: number;
  [k: number]: {
    id: string;
    language: string;
    label: string;
    enabled: boolean;
  };
}

function nativeAudioTracksOf(element: HTMLVideoElement): NativeAudioTrackList | undefined {
  return (element as unknown as { audioTracks?: NativeAudioTrackList } /* non-standard HTMLMediaElement.audioTracks, absent from lib.dom */).audioTracks;
}

function audioFacts(track: HlsAudioTrack, version?: SourceVersion): Partial<AudioTrack> {
  const matches = version?.sound.filter((sound) => sound.language === track.lang);
  const sound = matches?.length === 1
    ? matches[0]
    : undefined;
  const codec = track.audioCodec ?? sound?.codec;
  const sampleRateHz = track.sampleRateHz ?? sound?.sampleRateHz ?? sound?.sampleRate;
  const bitDepth = track.bitDepth ?? sound?.bitDepth;

  return {
    ...(codec
      ? { codec }
      : {}),
    ...(sampleRateHz !== undefined
      ? { sampleRateHz }
      : {}),
    ...(bitDepth !== undefined
      ? { bitDepth }
      : {}),
  };
}

/** The audio tracks of the source on screen, and the switch to one of them. */
export class AudioTracks {
  constructor(private readonly _options: AudioTracksOptions) {}

  list(): AudioTrack[] {
    const hls = this._options.hls();

    // HLS-managed sources: hls.audioTracks gives language + name.
    if (hls?.audioTracks?.length) {
      return this._hlsTracks(hls);
    }

    return this._nativeTracks();
  }

  select(idx: number): void {
    const hls = this._options.hls();

    if (hls && typeof idx === 'number') {
      // hls.js fires no switch event for the track it already plays.
      if (hls.audioTrack === idx) {
        this._options.onSameTrack({ index: idx });

        return;
      }

      hls.audioTrack = idx;

      return;
    }

    this._selectNative(idx);
  }

  announce(): void {
    const tracks = this.list();

    if (tracks.length > 0) {
      this._options.onTracks({ tracks });
    }
  }

  private _hlsTracks(hls: HlsAudioHost): AudioTrack[] {
    return hls.audioTracks.map((track, index) => {
      const channels = track.channels && Number.parseInt(track.channels, 10);
      const maxChannels = this._options.context()?.destination.maxChannelCount;

      return {
        id: `audio-${index}`,
        ...(typeof track.lang === 'string'
          ? { language: track.lang }
          : {}),
        label: track.name ?? `Track ${index + 1}`,
        default: track.default === true,
        ...(channels && { channels }),
        ...(maxChannels && { maxChannels }),
        ...audioFacts(track, this._options.version()),
        ...(track.characteristics && { characteristics: track.characteristics }),
      };
    });
  }

  // Native: HTMLMediaElement.audioTracks. Measured absent in Chrome 152,
  // Edge 152 and bundled Chromium, so this branch is Safari in practice
  // and yields [] elsewhere; the HLS path above is what fills the list.
  private _nativeTracks(): AudioTrack[] {
    const nativeTracks = nativeAudioTracksOf(this._options.element());

    if (nativeTracks && nativeTracks.length > 0) {
      const out: AudioTrack[] = [];

      for (let i = 0; i < nativeTracks.length; i++) {
        const track = nativeTracks[i]!;

        out.push({
          id: track.id || `audio-${i}`,
          ...(track.language
            ? { language: track.language }
            : {}),
          label: track.label || `Track ${i + 1}`,
          default: track.enabled,
        });
      }

      return out;
    }

    return [];
  }

  private _selectNative(idx: number): void {
    const nativeTracks = nativeAudioTracksOf(this._options.element());

    if (nativeTracks) {
      for (let i = 0; i < nativeTracks.length; i++) {
        nativeTracks[i]!.enabled = i === idx;
      }
    }

    this._options.onSwitched({ index: idx });
  }
}
