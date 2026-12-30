// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SubtitleTrack } from '@nomercy-entertainment/nomercy-player-core';
import type { SubtitleCueChange } from './IVideoBackend';
import { buildResolvedUrl } from '@nomercy-entertainment/nomercy-player-core';
import { mergeCaptionRows, normaliseVttCue } from './caption-text';

export interface HlsSubtitleTrack {
  name?: string;
  lang?: string;
  default?: boolean;
  forced?: boolean;
  url?: string;
}

/** The part of the hls.js instance that the caption tracks read and write. */
interface HlsCaptionHost {
  subtitleTracks: HlsSubtitleTrack[];
  subtitleTrack: number;
}

export interface CaptionTracksOptions {
  element: () => HTMLVideoElement;
  hls: () => HlsCaptionHost | undefined;
  ended: () => boolean;
  onTracks: (change: { tracks: SubtitleTrack[] }) => void;
  onCue: (change: SubtitleCueChange) => void;
  onEmptyCue: () => void;
}

/** Owns the subtitle tracks of one element: which exist, which is shown, and its cues. */
export class CaptionTracks {
  /**
   * Listener attached to the active `TextTrack` so we can detach on track
   * switch / dispose without rebuilding the rest of the listeners map.
   */
  private cueChangeHandler: (() => void) | null = null;
  private _textTrackWatch: { list: TextTrackList; handler: () => void } | undefined;

  constructor(private readonly _options: CaptionTracksOptions) {}

  /** Report a track the element gains or loses after load; the list is read once at load otherwise. */
  watchTextTracks(): void {
    if (this._textTrackWatch) {
      this._textTrackWatch.list.removeEventListener('addtrack', this._textTrackWatch.handler);
      this._textTrackWatch.list.removeEventListener('removetrack', this._textTrackWatch.handler);
      this._textTrackWatch = undefined;
    }

    const list = this._options.element().textTracks;

    if (typeof list?.addEventListener !== 'function') return;

    const handler = (): void => this._options.onTracks({ tracks: this.subtitleTracks() });

    list.addEventListener('addtrack', handler);
    list.addEventListener('removetrack', handler);

    this._textTrackWatch = {
      list,
      handler,
    };
  }

  subtitleTracks(): SubtitleTrack[] {
    const hls = this._options.hls();

    if (hls?.subtitleTracks?.length) {
      return hls.subtitleTracks.map((hlsSubtitleTrack, index) => ({
        id: `subtitle-${index}`,
        ...(typeof hlsSubtitleTrack.lang === 'string'
          ? { language: hlsSubtitleTrack.lang }
          : {}),
        label: hlsSubtitleTrack.name ?? `Subtitles ${index + 1}`,
        kind: 'subtitles' as const,
        url: hlsSubtitleTrack.url ?? '',
        ...(hlsSubtitleTrack.forced !== undefined
          ? { forced: hlsSubtitleTrack.forced }
          : {}),
        ...(hlsSubtitleTrack.url
          ? { format: buildResolvedUrl(hlsSubtitleTrack.url, hlsSubtitleTrack.url).ext }
          : {}),
        default: hlsSubtitleTrack.default === true,
      }));
    }

    const tt = this._options.element().textTracks;

    if (!tt || tt.length === 0)
      return [];

    const out: SubtitleTrack[] = [];

    for (let i = 0; i < tt.length; i++) {
      const track = tt[i]!;

      if (track.kind !== 'subtitles' && track.kind !== 'captions') continue;

      out.push({
        id: track.id || `subtitle-${i}`,
        ...(track.language
          ? { language: track.language }
          : {}),
        label: track.label || `Subtitles ${i + 1}`,
        kind: track.kind === 'captions'
          ? 'captions'
          : 'subtitles',
        url: '',
        default: track.mode === 'showing',
      });
    }

    return out;
  }

  /** The part of `setSubtitleTrack` that runs when no switch is in progress. */
  setSubtitleTrack(idx: number | null): void {
    // Detach any previous track listener regardless of new selection;
    // switching tracks (or to "off") must release the prior cuechange
    // hook so it doesn't keep emitting stale cues.
    this.detachActiveTextTrack();

    // Tell HLS.js which subtitle track to demux. `-1` disables the
    // HLS subtitle pipeline entirely (cues stop being fed into the
    // element's textTrack list).
    const hls = this._options.hls();

    if (hls) {
      hls.subtitleTrack = idx ?? -1;
    }

    if (idx === null || idx < 0) {
      this.disableAllSubtitleTextTracks();
      this.emitEmptySubtitleCue();

      return;
    }

    // Resolve the matching `TextTrack`. For native HLS, HLS.js
    // drives `track.mode` — but we want the browser NOT to paint
    // natively (renderers consume `subtitleCue` events) so we hold
    // the active track at `mode: 'hidden'` (cues fire `cuechange`,
    // browser doesn't paint), and disable the rest.
    const target = this.resolveSubtitleTextTrack(idx);
    const tt = this._options.element().textTracks;

    if (tt) {
      for (let i = 0; i < tt.length; i++) {
        const track = tt[i]!;

        if (track.kind !== 'subtitles' && track.kind !== 'captions') continue;

        track.mode = track === target
          ? 'hidden'
          : 'disabled';
      }
    }

    if (!target) {
      // Track requested but no matching textTrack yet (HLS.js may
      // still be parsing the WebVTT manifest). Emit empty for now;
      // the cuechange listener will fire once cues arrive.
      this.emitEmptySubtitleCue();

      return;
    }

    let previous: TextTrackCue[] = [];

    const handler = (): void => {
      previous = Array.from(target.activeCues ?? []);
      this.emitActiveCues(target);
    };

    const refresh = (): void => {
      if (this._options.element().seeking || this._options.ended()) return;

      const current = target.activeCues;

      if (current?.length !== previous.length || previous.some((cue, i) => current[i] !== cue)) {
        handler();
      }
    };

    const clearExpired = () => {
      const time = this._options.element().currentTime;
      const cues = Array.from(target.activeCues ?? []);

      if (!cues.some((cue) => cue.startTime <= time && time < cue.endTime)) {
        this.emitEmptySubtitleCue();
      }
    };

    target.addEventListener('cuechange', handler);
    this._options.element().addEventListener('timeupdate', refresh);
    this._options.element().addEventListener('seeking', clearExpired);

    this.cueChangeHandler = () => {
      target.removeEventListener('cuechange', handler);
      this._options.element().removeEventListener('timeupdate', refresh);
      this._options.element().removeEventListener('seeking', clearExpired);
    };

    // Paint the cues that are already active at this moment (cuechange
    // won't fire again until the next boundary).
    handler();
  }

  /**
   * Match the kit-facing subtitle index back to the underlying
   * `TextTrack` instance.
   *
   * For HLS-managed tracks (`hls.subtitleTracks[idx]`), match against
   * `element.textTracks` by `language + label`. The catch: HLS streams
   * with CEA-608 / CEA-708 closed captions embedded in the MPEG-TS
   * video (e.g. Apple's bipbop-advanced) get auto-extracted by HLS.js
   * into a `kind: 'captions'` track that often shares the same
   * `language` and `label` as the WebVTT subtitle track.  Match-by-
   * lang+label alone ambiguously picks the FIRST one — usually the
   * CEA captions, which are NOT the same as the WebVTT track the
   * user selected.  Prefer `kind: 'subtitles'` (WebVTT) over
   * `kind: 'captions'` (CEA) when both match.
   *
   * Native (non-HLS) sources index the textTrack list directly.
   */
  private resolveSubtitleTextTrack(idx: number): TextTrack | null {
    const tt = this._options.element().textTracks;

    if (!tt || tt.length === 0)
      return null;

    const hls = this._options.hls();

    if (hls?.subtitleTracks?.[idx]) {
      const want = hls.subtitleTracks[idx];
      let captionsFallback: TextTrack | null = null;

      for (let i = 0; i < tt.length; i++) {
        const track = tt[i]!;

        if (track.kind !== 'subtitles' && track.kind !== 'captions') continue;

        const langOk = !want.lang || track.language === want.lang;
        const labelOk = !want.name || track.label === want.name;

        if (!langOk || !labelOk) continue;

        if (track.kind === 'subtitles')
          return track;

        if (!captionsFallback) {
          captionsFallback = track;
        }
      }

      return captionsFallback;
    }

    // Native: walk subtitle/caption tracks in order and pick the Nth.
    let nth = -1;

    for (let i = 0; i < tt.length; i++) {
      const track = tt[i]!;

      if (track.kind !== 'subtitles' && track.kind !== 'captions') continue;

      nth++;

      if (nth === idx)
        return track;
    }

    return null;
  }

  private disableAllSubtitleTextTracks(): void {
    const tt = this._options.element().textTracks;

    if (!tt) return;

    for (let i = 0; i < tt.length; i++) {
      const track = tt[i]!;

      if (track.kind === 'subtitles' || track.kind === 'captions') {
        track.mode = 'disabled';
      }
    }
  }

  detachActiveTextTrack(): void {
    const fn = this.cueChangeHandler;

    this.cueChangeHandler = null;

    if (fn) {
      fn();
    }
  }

  /**
   * Read the active cues off a `TextTrack` and emit them through the
   * backend's `subtitleCue` channel. Each `VTTCue` is normalized into
   * the backend-agnostic `SubtitleCue` shape so renderers don't have
   * to know whether the source was an HLS-fed VTT or a native track.
   */
  emitEmptySubtitleCue(): void {
    this._options.onEmptyCue();
  }

  private emitActiveCues(tt: TextTrack): void {
    const active = tt.activeCues;
    const rows: VTTCue[] = [];

    if (active && active.length > 0) {
      for (let i = 0; i < active.length; i++) {
        rows.push(active[i] as VTTCue);
      }
    }

    // CEA-608/708 gives one cue per screen row at its grid position; a viewer reads them as one block at the bottom.
    const cues = tt.kind === 'captions'
      ? mergeCaptionRows(rows)
      : rows.map(normaliseVttCue);
    const change: SubtitleCueChange = {
      cues,
      ...(tt.language
        ? { language: tt.language }
        : {}),
    };

    this._options.onCue(change);
  }
}
