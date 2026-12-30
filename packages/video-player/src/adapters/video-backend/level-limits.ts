// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  HdrOnSdrFallback,
  QualityLevel,
  VariantPane,
  VideoCodec,
} from '@nomercy-entertainment/nomercy-player-core';
import type { HlsLevelChoice, HlsVariants } from './hls-variants';
import type {
  BackendEventPayload,
} from './IVideoBackend';
import {
  abrCeiling,
  hdrDecision,
  mediaFormatError,
  panePixels,
  sizeAbrCeiling,
} from '@nomercy-entertainment/nomercy-player-core';
import { moveToLevel, otherRangePeer } from './hls-variants';

export interface LevelLimitsOptions {
  element: () => HTMLVideoElement;
  hls: () => HlsLevelChoice | undefined;
  stopLoad: () => void;
  variants: () => HlsVariants;
  probeCodecCapabilities: () => Promise<void>;
  displayHdr: () => boolean;
  recordDisplayHdr: (displayHdr: boolean) => void;
  markScreenRefused: () => void;
  bandwidth: () => number | undefined;
  qualityLevels: () => QualityLevel[];
  playingLevel: () => number;
  emitLevels: () => void;
  escalate: (
    details: string,
    message: string,
    why: Pick<BackendEventPayload['stream:error'], 'status' | 'reason' | 'part' | 'rawCodec'>,
  ) => void;
}

/**
 * HDR-aware ABR state. On manifests that carry both SDR and HDR (PQ/HLG) level variants —
 * e.g. Cosmos Laundromat (7 resolution tiers × SDR + HDR = 14 levels) —
 * HLS.js ABR is oblivious to display capability and can freely pick a PQ
 * variant on an SDR display (colors look washed out). This block wires
 * three responses:
 *
 *   1. Constraint on load  — after MANIFEST_PARSED, if the display is SDR
 *      the highest-SDR-level index is stored in `autoLevelCapping` so ABR
 *      never selects above it. For interleaved manifests (HDR index < SDR
 *      index at the same resolution) `nextLevel` force-switches away from
 *      any currently-playing HDR variant to its SDR peer.
 *
 *   2. Live display flip   — matchMedia `change` listener (wired in the
 *      constructor, torn down in dispose). On SDR→HDR: lift the cap and
 *      optionally prefer a PQ peer at the same resolution. On HDR→SDR:
 *      cap + force-switch the playing level if it is a PQ variant.
 *
 *   3. Audio continuity    — switching levels via `nextLevel` is seamless
 *      when the new level shares the same audio group ID, which HLS.js
 *      ensures for well-formed manifests (same resolution tier). No extra
 *      audio continuity guard is needed here.
 */
export class LevelLimits {
  /**
   * Per-level SDR/HDR classification. Populated after each MANIFEST_PARSED.
   * Index matches `hls.levels[i]`. `true` = HDR (PQ or HLG), `false` = SDR.
   */
  private _levelIsHdr: boolean[] = [];
  /**
   * Consumer policy for an all-HDR item on an SDR display, pushed in by
   * `NMVideoPlayer` via `setHdrOnSdrFallback`. `undefined` until then —
   * `hdrDecision`'s own default (`'play'`) applies at read time.
   */
  private _hdrOnSdrFallback: HdrOnSdrFallback | undefined;
  private _codecOrder: Pick<VariantPane, 'codecOrder'> = {};

  constructor(private readonly _options: LevelLimitsOptions) {}

  /**
   * Ask the device about every level of `hls`, then point its automatic choice at
   * the best ones and emit `levels`. Runs per hls.js instance, and when the device changes.
   */
  async prepare(hls: HlsLevelChoice): Promise<void> {
    this._classifyHdrLevels();
    await this._options.probeCodecCapabilities();

    if (this._options.hls() === hls) {
      this.applyAbrConstraints(this._options.displayHdr());
    }
  }

  setHdrOnSdrFallback(fallback: HdrOnSdrFallback): void {
    this._hdrOnSdrFallback = fallback;
  }

  setVideoCodecOrder(codecOrder: ReadonlyArray<VideoCodec> | undefined): void {
    this._codecOrder = codecOrder
      ? { codecOrder }
      : {};
  }

  /** The pane as the variant chooser sees it: its size, its codec order and the display's HDR. */
  screen(): VariantPane {
    return {
      ...panePixels(this._options.element()),
      ...this._codecOrder,
      hdr: this._options.displayHdr(),
    };
  }

  /**
   * Constrain HLS.js ABR to what this display and this pane can show. `HlsVariants`
   * does it when the browser answers; the rest here is for one that cannot.
   *
   * The pane ceiling applies on every branch, including the ones with no
   * dynamic-range cap to make: an SDR item in a 740px player is the ordinary
   * case, and it is the one that was pulling a 4K rendition.
   *
   * `as-is` (HDR display, or an ordinary SDR item with no HDR rungs to cap):
   *   - `autoLevelCapping` falls back to the pane ceiling, or `-1` when the
   *     pane is unmeasured or already as large as the ladder's best rung. If
   *     the current level is SDR and an HDR peer exists at the same
   *     resolution, prefer it via `nextLevel` (soft switch — the next fragment
   *     boundary picks it up, no stutter). The peer shares the current level's
   *     resolution, so it cannot violate the pane ceiling. A no-op on the
   *     SDR-only case: there is no HDR peer to find.
   *
   * `cap-to` (SDR display, an SDR rung exists):
   *   - Caps `autoLevelCapping` to the more restrictive of the dynamic-range
   *     rung and the pane rung, by raw manifest index. For interleaved
   *     manifests (HDR index < SDR index at the same resolution) the cap alone
   *     is insufficient — `nextLevel` also forces off any currently-playing
   *     HDR variant to its SDR peer.
   *
   * `tone-map` — never returned here; see `backendCanToneMap` below.
   *
   * `play-unconverted` — no SDR rung, no converter, consumer opted in: the
   *   dynamic range goes unconstrained on purpose, the pane ceiling still
   *   holds, no error.
   *
   * `refuse` — no SDR rung, no converter, consumer opted out: escalated
   *   through the same fatal-error channel HLS stream errors use.
   *
   * Announces changed levels so overlay plugins can update their menus.
   */
  applyAbrConstraints(displayHdr: boolean): void {
    this._options.recordDisplayHdr(displayHdr);

    const hls = this._options.hls();

    if (!hls || this._levelIsHdr.length === 0) return;

    const levels = this._options.qualityLevels();
    const pane = panePixels(this._options.element());
    const sizeCeiling = sizeAbrCeiling(levels, pane.widthPx, pane.heightPx);
    const sizeCapIndex = sizeCeiling === null
      ? -1
      : sizeCeiling.index;

    // Neither hls.js nor any shipping <video> implementation performs an
    // HDR→SDR tone-map during decode — a platform fact, not unfinished work.
    const backendCanToneMap = false;
    const decision = hdrDecision(levels, displayHdr, backendCanToneMap, this._hdrOnSdrFallback ?? 'play');

    if (decision.kind !== 'refuse' &&
      this._options.variants().steer(hls, this.screen(), this._options.bandwidth())) {
      this._options.emitLevels();

      return;
    }

    switch (decision.kind) {
      case 'as-is': {
        hls.autoLevelCapping = sizeCapIndex;

        const playingIdx = this._options.playingLevel();

        const playingHeight = hls.levels[playingIdx]?.height ?? 0;
        const isTooLarge = playingHeight > (sizeCeiling?.height ?? Infinity);
        const hdrPeerIdx = this._levelIsHdr[playingIdx] || isTooLarge
          ? undefined
          : this._openRangePeer(playingIdx);

        if (hdrPeerIdx !== undefined) {
          // hls.js holds its own choice under the cap, and a peer of the same height sorts above it.
          if (sizeCapIndex >= 0) {
            hls.autoLevelCapping = Math.max(sizeCapIndex, hdrPeerIdx);
          }

          moveToLevel(hls, hdrPeerIdx);
        }

        break;
      }

      case 'cap-to': {
        const ceiling = abrCeiling(decision.level, sizeCeiling) ?? decision.level;

        hls.autoLevelCapping = ceiling.index;

        const playingIdx = this._options.playingLevel();

        if (this._levelIsHdr[playingIdx]) {
          moveToLevel(
            hls,
            this._openRangePeer(playingIdx) ?? ceiling.index,
          );
        }

        break;
      }

      case 'tone-map': {
        // Unreachable while `backendCanToneMap` is false above — handled
        // explicitly so a backend that DOES gain a converter can't fall
        // through this switch unnoticed.
        break;
      }

      case 'play-unconverted': {
        hls.autoLevelCapping = sizeCapIndex;
        break;
      }

      case 'refuse': {
        const err = mediaFormatError(
          'video:media/hdr-unplayable',
          'Every rendition in this manifest is HDR and the active display cannot render HDR.',
        );

        this._options.markScreenRefused();
        this._options.stopLoad();
        this._options.escalate(err.code, err.message, { reason: 'screen_no_hdr' });
        break;
      }
    }

    // Re-emit the level list so overlay plugins can update their menus
    // to show or hide HDR variants without waiting for the next user action.
    this._options.emitLevels();
  }

  /**
   * Build `_levelIsHdr[]` from the current HLS level list.
   * A level is HDR when its VIDEO-RANGE attribute is `PQ` or `HLG`.
   */
  private _classifyHdrLevels(): void {
    const hls = this._options.hls();

    if (!hls?.levels?.length) {
      this._levelIsHdr = [];

      return;
    }

    this._levelIsHdr = hls.levels.map((level) => {
      const videoRange = (level.attrs?.['VIDEO-RANGE'] ?? '').toUpperCase();

      return videoRange === 'PQ' || videoRange === 'HLG';
    });
  }

  private _openRangePeer(playing: number): number | undefined {
    const levels = this._options.hls()?.levels ?? [];

    return otherRangePeer(levels, playing, (index) =>
      !this._options.variants().isRefused(levels[index]));
  }
}
