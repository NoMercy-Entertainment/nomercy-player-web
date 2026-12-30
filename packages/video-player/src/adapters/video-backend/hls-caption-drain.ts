// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

interface CaptionParser {
  channels: Array<{
    mode: string | null;
    cueSplitAtTime(time: number): void;
    outputFilter: { dispatchCue(): void };
  } | null>;
}

interface TimelineControllerLike {
  cea608Parser1?: CaptionParser;
  cea608Parser2?: CaptionParser;
  cueCache: Record<string, TextTrackCue[]>;
  captionsTracks: Record<string, { track?: TextTrack } | undefined>;
}

function isTimelineController(value: unknown): value is TimelineControllerLike {
  return typeof value === 'object' && value !== null && 'cueCache' in value && 'captionsTracks' in value;
}

function flushRollUp(parser: CaptionParser, end: number): void {
  for (const channel of parser.channels) {
    if (channel?.mode !== 'MODE_ROLL-UP') continue;

    channel.cueSplitAtTime(end);
    channel.outputFilter.dispatchCue();
  }
}

function timelineOf(hls: object): TimelineControllerLike | undefined {
  if (!('coreComponents' in hls) || !Array.isArray(hls.coreComponents)) return;

  return hls.coreComponents.find(isTimelineController);
}

// Publish the displayed rows before buffer append, even if the next
// carriage return is in a later fragment.
export function finishCaptionFragment(hls: object, end: number): void {
  const timeline = timelineOf(hls);

  if (!timeline || !Number.isFinite(end)) return;

  for (const parser of [timeline.cea608Parser1, timeline.cea608Parser2]) {
    if (parser) {
      flushRollUp(parser, end);
    }
  }
}

// Muxed buffers skip the video-only drain in hls.js.
export function drainCaptionCache(hls: object): void {
  const timeline = timelineOf(hls);

  if (!timeline) return;

  for (const [channel, cues] of Object.entries(timeline.cueCache)) {
    const track = timeline.captionsTracks[channel]?.track;

    if (track) {
      updateTrack(track, cues);
    }

    delete timeline.cueCache[channel];
  }
}

function updateTrack(track: TextTrack, cues: TextTrackCue[]): void {
  const mode = track.mode;

  if (mode === 'disabled') {
    track.mode = 'hidden';
  }

  try {
    for (const cue of cues) {
      if (track.cues && !track.cues.getCueById(cue.id)) {
        track.addCue(cue);
      }
    }
  } finally {
    track.mode = mode;
  }
}

export function pruneCaptions(tracks: TextTrackList, start: number): void {
  for (const track of Array.from(tracks)) {
    if (track.kind !== 'captions') continue;

    const mode = track.mode;

    track.mode = 'hidden';

    try {
      for (const cue of Array.from(track.cues ?? [])) {
        if (cue.endTime <= start) {
          track.removeCue(cue);
        }
      }
    } finally {
      track.mode = mode;
    }
  }
}
