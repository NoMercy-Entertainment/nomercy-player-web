// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  AnsweredVariant,
  BaseEventMap,
  JudgedVerdicts,
  MeasuredResult,
  QualityLevel,
  ReasonCode,
  SourceFailure,
  SourceRefused,
  SourceVersion,
  VariantPane,
  VideoVariant,
} from '@nomercy-entertainment/nomercy-player-core';
import type Hls from 'hls.js';
import type { AbrController, Events, FragBufferedData } from 'hls.js';
import type { PrefetchFragment } from './hls-seek-prefetch';
import {
  adaptationVariants,
  BANDWIDTH_SHARE_TO_STAY,
  bandwidthShareToMoveUp,
  bandwidthShareToStay,
  betterVariants,
  bufferToKeep,
  failureRefusal,
  HostState,
  isSameCodec,
  isSameFamily,
  isUnplayable,
  judgedNow,
  measuredPartOf,
  playsAsWellAs,
  rankVariants,
  startingVariants,
  VariantCapabilities,
  variantsForNewScreen,
  variantSource,
} from '@nomercy-entertainment/nomercy-player-core';

const VIDEO_CODEC = /^(?:avc[1-4]|hvc1|hev1|dvh[1e]|vp0?[89]|av01|dav1)/i;
const SOUND_CODEC = /^(?:mp4a|ac-[34]|ec-3|opus|flac|dts)/i;

const NO_ANSWER = { verdicts: {} } as const satisfies JudgedVerdicts;

const REPLACEMENT_INTERVAL_MS = 24_000;

interface Replacement {
  time: number;
  state: 'requested' | 'reached' | 'dropped';
}

interface HlsLevelHealth {
  loadError?: number;
  fragmentError?: number;
}

export interface HlsLevel extends HlsLevelHealth {
  /** Absolute URL of the level's playlist. */
  uri?: string;
  attrs?: { CODECS?: string; 'VIDEO-RANGE'?: string };
  bitrate?: number;
  height?: number;
  width?: number;
  frameRate?: number;
  name?: string;
  /** Parsed playlist; present once hls.js has loaded this level. */
  details?: {
    startTimeOffset?: number | null;
    edge?: number;
    fragments?: PrefetchFragment[];
    averagetargetduration?: number;
    endSN?: number;
    live?: boolean;
  };
  /** hls.js skips a level with `smooth: false`, and asks the browser itself without this. */
  supportedResult?: {
    supported: boolean;
    configurations: readonly MediaDecodingConfiguration[];
    decodingInfoResults: readonly MediaCapabilitiesInfo[];
  };
}

export interface LevelFailure extends Pick<SourceRefused, 'part' | 'verdict'> {
  hasNext: boolean;
}

/** The part of hls.js that chooses levels. */
export interface HlsLevelChoice {
  mainForwardBufferInfo?: { len: number } | null;
  levels: HlsLevel[];
  /**
   * Level being loaded right now, known earlier than `currentLevel`. Setting it to -1
   * gives the choice back to hls.js and leaves the buffer alone.
   */
  loadLevel: number;
  /** Switches at the next fragment and holds that level; -1 gives the choice back. */
  nextLevel: number;
  /** Level hls.js takes for the next fragment by itself; a set value holds for one. */
  nextAutoLevel?: number;
  /** Highest level hls.js may choose by itself; -1 is uncapped. */
  autoLevelCapping: number;
  /** `false` while a level picked by hand is held. */
  autoLevelEnabled?: boolean;
  /** Bits per second: measured, or `abrEwmaDefaultEstimate` until then. */
  bandwidthEstimate?: number;
  abrEwmaDefaultEstimate?: number;
  /** Milliseconds a request waits for its first byte, as measured. */
  ttfbEstimate?: number;
}

/** A direct media playlist can be parsed before our asynchronous level choice calls startLoad. */
export function openingPosition(stream: HlsLevelChoice, position?: number): number | undefined {
  if (position !== -1)
    return position;

  const details = stream.levels.find((level) => level.details)?.details;
  const offset = details?.startTimeOffset;

  if (typeof offset === 'number' && details?.edge !== undefined) {
    const start = offset < 0
      ? details.edge + offset
      : offset;

    return Math.max(0, Math.min(start, details.edge));
  }

  const pieces = details?.fragments;

  if (!details?.live && pieces?.[0]?.gap)
    return pieces.find((piece) => !piece.gap)?.start;

  return position;
}

/** What hls.js measured on this connection; `undefined` while it only has its default. */
export function measuredBandwidth(hls: HlsLevelChoice): number | undefined {
  const { bandwidthEstimate, abrEwmaDefaultEstimate } = hls;

  return bandwidthEstimate && bandwidthEstimate !== abrEwmaDefaultEstimate
    ? bandwidthEstimate
    : undefined;
}

/** As hls.js counts with an empty buffer: a piece and its first-byte wait fit its playing time. */
function usableLine(hls: HlsLevelChoice, bandwidth: number): number {
  const seconds = hls.levels.find((level) => level.details)?.details?.averagetargetduration;
  const waitSeconds = (hls.ttfbEstimate || 0) / 1000;
  const loadShare = seconds
    ? Math.max(0, 1 - waitSeconds / seconds)
    : 1;

  return bandwidth * BANDWIDTH_SHARE_TO_STAY * loadShare;
}

function transferFunctionOf(level: HlsLevel): TransferFunction {
  switch (level.attrs?.['VIDEO-RANGE']?.toUpperCase()) {
    case 'PQ':
      return 'pq';
    case 'HLG':
      return 'hlg';
    default:
      return 'srgb';
  }
}

function levelCodecs(level: HlsLevel): string[] {
  return (level.attrs?.CODECS ?? '').split(',').map((codec) => codec.trim());
}

export function toQualityLevel(level: HlsLevel, index: number): QualityLevel {
  const codec = levelCodecs(level).find((entry) => VIDEO_CODEC.test(entry));

  return {
    ...(codec
      ? { codec }
      : {}),
    bitrate: level.bitrate ?? 0,
    ...(typeof level.height === 'number'
      ? { height: level.height }
      : {}),
    ...(typeof level.width === 'number'
      ? { width: level.width }
      : {}),
    label: level.name ?? (level.height
      ? `${level.height}p`
      : ''),
    index,
    dynamicRange: transferFunctionOf(level) === 'srgb'
      ? 'sdr'
      : 'hdr',
  };
}

function toVideoVariant(level: HlsLevel, index: number): VideoVariant {
  const codecs = levelCodecs(level);
  const quality = toQualityLevel(level, index);
  const videoCodec = quality.codec;

  return {
    ...quality,
    ...(videoCodec
      ? { videoCodec }
      : {}),
    ...(level.frameRate
      ? { frameRate: level.frameRate }
      : {}),
    soundCodecs: codecs.filter((codec) => SOUND_CODEC.test(codec)),
    transferFunction: transferFunctionOf(level),
  };
}

/** A file without a playlist, as the only variant: nobody told its codec. */
export function unansweredVariant(size: Pick<HlsLevel, 'width' | 'height'>): AnsweredVariant {
  return {
    ...toVideoVariant(size, 0),
    answer: NO_ANSWER,
  };
}

/** The variant with the sound that plays. A playlist with more codecs does not tell which one. */
function playedSource(playing: AnsweredVariant): SourceVersion {
  const source = variantSource(playing);

  return {
    ...source,
    sound: source.sound.length === 1
      ? source.sound
      : [],
  };
}

/** The browser said nothing. A playlist that leaves out a frame rate still has its answer. */
function isUnanswered({ videoCodec, answer }: AnsweredVariant): boolean {
  const { video_decoder: picture, sound_decoder: sound } = answer.verdicts;
  const answers = videoCodec
    ? [picture, sound]
    : [sound];

  return answers.every((verdict) => !verdict ||
    verdict.reason === 'system_no_answer' ||
    verdict.reason === 'system_unreliable');
}

/** The best variant that fits `bandwidth`, or the smallest when none does. */
function fittingVariant(
  variants: ReadonlyArray<AnsweredVariant>,
  bandwidth: number,
): AnsweredVariant | undefined {
  const [smallest] = [...variants].sort((first, second) => first.bitrate - second.bitrate);

  return variants.find((variant) => variant.bitrate <= bandwidth) ?? smallest;
}

/** The last index at the best height, so no codec or frame rate at that height is cut off. */
function cappingFor(levels: ReadonlyArray<HlsLevel>, best: AnsweredVariant): number {
  const bestHeight = best.height ?? Infinity;
  const fits = levels.map((level) => (level.height ?? 0) <= bestHeight);
  const highest = fits.lastIndexOf(true);

  return highest === levels.length - 1
    ? -1
    : highest;
}

/** Moves at the next fragment and keeps automatic quality on. A level the viewer picked stays. */
export function moveToLevel(hls: HlsLevelChoice, index: number): void {
  if (hls.autoLevelEnabled === false) return;

  // Setting nextLevel holds that level like a pick; loadLevel gives the choice back.
  hls.nextLevel = index;
  hls.nextAutoLevel = index;
  hls.loadLevel = -1;
}

/** The level that shows `playing` in the other dynamic range: same codec and height. */
export function otherRangePeer(
  levels: ReadonlyArray<HlsLevel>,
  playing: number,
  isOpen: (index: number) => boolean,
): number | undefined {
  const variants = levels.map(toVideoVariant);
  const current = variants[playing];

  if (!current)
    return undefined;

  const peers = variants.filter((variant) =>
    isOpen(variant.index) &&
    variant.dynamicRange !== current.dynamicRange &&
    variant.height === current.height &&
    isSameCodec(variant, current));

  return (peers.find((peer) => peer.frameRate === current.frameRate) ?? peers[0])?.index;
}

/** Knows what this device answers per hls.js level, and keeps hls.js inside the best family. */
export class HlsVariants {
  private _host = new HostState();
  /** The playlist that plays: a level has no address of its own that names the file. */
  private _url = '';
  private _capabilities = this._newCapabilities();

  private readonly _answers = new WeakMap<HlsLevel, JudgedVerdicts>();
  /** Levels of this source that stopped here; none is tried twice. */
  private readonly _failed = new Set<number>();
  private readonly _replaced = new Map<number, Replacement>();
  private _chosen: AnsweredVariant[] = [];
  private _isChosenForHdr = false;
  /** The family was chosen without a measured connection, so one move to a better one is open. */
  private _mayMoveUp = false;
  private _startBitrateLimit: number | undefined;
  /** The offer names which levels are closed; without one only the device closes levels. */
  private _offered: { leavesOut: (level: HlsLevel) => boolean } | undefined;
  /** The open list changed, so the best level of it is taken at the next fragment. */
  private _hasNewList = false;

  setOffered(offered: { leavesOut: (level: HlsLevel) => boolean } | undefined): void {
    this._offered = offered;
  }

  /** The list of open levels changed; the device is asked again, as the reason may be gone. */
  askAgain(): void {
    this._capabilities = this._newCapabilities();
    this._hasNewList = true;
  }

  /** Shares what playback showed, and what the device is short of, with the player. */
  setHostState(host: HostState): void {
    this._host = host;
    this._capabilities = this._newCapabilities();
  }

  private _newCapabilities(): VariantCapabilities {
    const options = this._host.judgeOptions();

    return new VariantCapabilities({
      ...options,
      measured: (source, track) => options.measured({
        ...source,
        url: this._url,
      }, track),
    });
  }

  /** Bits per second; `undefined` keeps the default of the ranking. */
  setStartBitrateLimit(bitsPerSecond: number | undefined): void {
    this._startBitrateLimit = bitsPerSecond;
  }

  /** A new source chooses its family again. */
  reset(url = ''): void {
    this._url = url;
    this._chosen = [];
    this._mayMoveUp = false;
    this._hasNewList = false;
    this._failed.clear();
    this._replaced.clear();
  }

  /** `playing` stopped here: the part that is the reason, and whether another level is left. */
  fail(
    playing: AnsweredVariant,
    levels: ReadonlyArray<HlsLevel>,
    failure: SourceFailure,
  ): LevelFailure {
    const { index, answer } = playing;
    const source = playedSource(playing);
    const refusal = failureRefusal(failure, source, answer.verdicts);
    const isSilent = failure.reason === 'measured_no_sound';
    const sound = playing.soundCodecs.join();

    const hasNext = !this._failed.has(index) && levels.some((other, position) => {
      const isOpen = position !== index && !this._failed.has(position) && !this.isRefused(other);

      return isOpen && !(isSilent && toVideoVariant(other, position).soundCodecs.join() === sound);
    });

    // A verdict that was there already is asked again next time, so it is not remembered.
    if (refusal.part && failure.reason !== 'container_codec_pair_unsupported' &&
      refusal.verdict.reason === failure.reason) {
      void this._host.memory.add({
        ...source,
        url: this._url,
      }, failure, measuredPartOf(refusal.part));
    }

    // Without other sound the silent picture plays on, so its level stays open.
    if (hasNext || !isSilent) {
      this._failed.add(index);
      this._chosen = [];
    }

    return {
      ...refusal,
      hasNext,
    };
  }

  /** `playing` does not play as it should; the next `ask` hears about it. */
  remember(playing: AnsweredVariant, result: MeasuredResult): void {
    void this._host.memory.add({
      ...playedSource(playing),
      url: this._url,
    }, result);
  }

  async ask(levels: ReadonlyArray<HlsLevel>): Promise<void> {
    await this._host.memory.ready();

    await Promise.all(levels.map(async (level, index) => {
      const answer = await this._capabilities.ask(toVideoVariant(level, index));

      this._answers.set(level, answer);
    }));
  }

  refusal(level: HlsLevel): ReasonCode | undefined {
    const verdicts = this._answers.get(level)?.verdicts;

    if (!verdicts || !isUnplayable(verdicts))
      return undefined;

    return [verdicts.container, verdicts.video_decoder, verdicts.screen]
      .find((verdict) => verdict?.answer === 'no')?.reason;
  }

  /** The one list: automatic quality, the quality list and a pick all read this. */
  isRefused(level: HlsLevel | undefined): boolean {
    return level !== undefined &&
      (this._offered?.leavesOut(level) === true ||
        isUnplayable(this._answers.get(level)?.verdicts ?? {}));
  }

  /** Every level with its verdicts, against the screen and the connection as they are now. */
  judged(hls: HlsLevelChoice, isHdr: boolean, bandwidth: number | undefined): AnsweredVariant[] {
    const usable = bandwidth && usableLine(hls, bandwidth);

    return this.answered(hls.levels).map((variant) => judgedNow(variant, isHdr, usable));
  }

  /**
   * Points hls.js at the variants it may switch between. Codec and range stay the same
   * until the screen changes. `false` when the browser could answer nothing.
   */
  steer(hls: HlsLevelChoice, pane: VariantPane, bandwidth: number | undefined): boolean {
    const open = this._openVariants(hls.levels);

    if (open.every(isUnanswered))
      return false;

    this._chosen = this._choose(open, pane, bandwidth);
    this._isChosenForHdr = pane.hdr;
    const [best] = this._chosen;

    if (!best)
      return false;

    this._limitTo(hls, best);
    this._takeFromNewList(hls);
    this._leaveOtherFamily(hls, this.answered(hls.levels)[hls.loadLevel], best);

    return true;
  }

  /** Moves one time to a better family, from the next fragment on: no flush, unlike `nextLevel`. */
  moveUp(hls: HlsLevelChoice, pane: VariantPane): void {
    const [current] = this._chosen;
    const bandwidth = measuredBandwidth(hls);
    const isOpen = this._mayMoveUp && hls.autoLevelEnabled !== false;

    if (!isOpen || !current || !bandwidth) return;

    const ranked = this._ranked(this._openVariants(hls.levels), pane);
    const seconds = hls.mainForwardBufferInfo?.len ?? 0;
    const better = betterVariants(ranked, current, bandwidth, seconds);
    const [best] = better;
    const next = fittingVariant(better, bandwidth * bandwidthShareToMoveUp(seconds));

    if (!best || !next) return;

    this._mayMoveUp = false;
    this._chosen = better;
    this._limitTo(hls, best);
    hls.nextAutoLevel = next.index;
  }

  private _canReplace(hls: Hls, current: number, next: number): boolean {
    const level = hls.levels[next];
    const from = hls.levels[current];

    if (!level || !from)
      return false;

    if (hls.autoLevelCapping >= 0 && next > hls.autoLevelCapping)
      return false;

    if (this._failed.has(next) || this.isRefused(level))
      return false;

    if (level.loadError || level.fragmentError)
      return false;

    return isSameFamily(toVideoVariant(from, current), toVideoVariant(level, next));
  }

  /** Count completed pieces. Repeated requests alone cannot reopen a step. */
  bufferedHeight(height: number): void {
    if (!height) return;

    for (const [target, replacement] of this._replaced) {
      if (height >= target) {
        replacement.state = 'reached';
      } else if (replacement.state === 'reached') {
        replacement.state = 'dropped';
      }
    }
  }

  /** Only replace a tail in the same family after a real drop and a cooldown. */
  replacementRange(hls: Hls, piece: FragBufferedData['frag'], next: number) {
    const { media, levels, mainForwardBufferInfo: buffer } = hls;
    const target = levels[next];
    const details = levels[piece.level]?.details;

    if (!media || media.seeking) return;

    if (!buffer || !details || details.live) return;

    if (!target || !this._canReplace(hls, piece.level, next)) return;

    const rate = Math.max(1, Math.abs(media.playbackRate));
    const time = performance.now();
    const last = this._replaced.get(target.height);
    const blocked = last && (last.state !== 'dropped' || time - last.time < REPLACEMENT_INTERVAL_MS);
    const keep = bufferToKeep({
      levels,
      current: piece.level,
      next,
      bandwidth: measuredBandwidth(hls),
      seconds: buffer.len / rate,
      duration: piece.duration,
      wait: (hls.ttfbEstimate || 0) / 1000,
      metered: isMetered(),
      replaced: Boolean(blocked),
    });

    if (keep === undefined) return;

    const earliest = media.currentTime + keep * rate;
    const boundary = details.fragments.find(({ start }) => start >= earliest);

    if (!boundary || boundary.start + piece.duration > buffer.end) return;

    this._replaced.set(target.height, {
      time,
      state: 'requested',
    });

    return {
      startOffset: boundary.start,
      endOffset: buffer.end,
    };
  }

  /** The level to start on; `undefined` leaves it to hls.js, when every level is open. */
  startLevel(
    warmedLevel: number,
    stream: HlsLevelChoice,
    estimate: number,
  ): number | undefined {
    const { levels } = stream;
    const bandwidth = usableLine(stream, estimate);

    if (this._isChosen(warmedLevel))
      return warmedLevel;

    const chosen = fittingVariant(this._chosen, bandwidth)?.index;
    const isAnyRefused = levels.some((level) => this.isRefused(level));

    // Left alone, hls.js measures the line with level 0, open or not.
    return chosen ?? (isAnyRefused
      ? fittingVariant(this._openVariants(levels), bandwidth)?.index
      : undefined);
  }

  /** `level` when hls.js may take it by itself, else the best level that fits. */
  allowedLevel(level: number, levels: ReadonlyArray<HlsLevel>, bandwidth: number): number {
    const isRefused = this.isRefused(levels[level]);

    if (level < 0 || (this._isChosen(level) && !isRefused))
      return level;

    // hls.js also leaves the family when its levels fail to load, and then it is right.
    const working = this._chosen.filter(({ index }) =>
      !this.isRefused(levels[index]) && !levels[index]?.loadError && !levels[index]?.fragmentError);
    const fallback = isRefused
      ? fittingVariant(this._openVariants(levels), bandwidth)?.index
      : undefined;

    return fittingVariant(working, bandwidth)?.index ?? fallback ?? level;
  }

  /** Every level with the verdicts from the last time the device was asked. */
  answered(levels: ReadonlyArray<HlsLevel>): AnsweredVariant[] {
    return levels.map((level, index) => ({
      ...toVideoVariant(level, index),
      answer: this._answers.get(level) ?? NO_ANSWER,
    }));
  }

  private _openVariants(levels: ReadonlyArray<HlsLevel>): AnsweredVariant[] {
    return this.answered(levels).filter(({ index }) => !this.isRefused(levels[index]));
  }

  private _takeFromNewList(hls: HlsLevelChoice): void {
    const next = fittingVariant(this._chosen, hls.bandwidthEstimate ?? 0);

    if (!this._hasNewList || !next || hls.autoLevelEnabled === false) return;

    this._hasNewList = false;
    hls.nextAutoLevel = next.index;
  }

  private _ranked(
    answered: ReadonlyArray<AnsweredVariant>,
    pane: VariantPane,
  ): AnsweredVariant[] {
    return rankVariants(answered.filter(({ index }) => !this._failed.has(index)), pane);
  }

  /** Keeps the automatic choice of hls.js inside the chosen family, up to `best`. */
  private _limitTo(hls: HlsLevelChoice, best: AnsweredVariant): void {
    this._markLevels(hls.levels);
    hls.autoLevelCapping = cappingFor(hls.levels, best);
  }

  private _isChosen(index: number): boolean {
    return this._chosen.some((variant) => variant.index === index);
  }

  private _choose(
    answered: ReadonlyArray<AnsweredVariant>,
    pane: VariantPane,
    bandwidth: number | undefined,
  ): AnsweredVariant[] {
    const ranked = this._ranked(answered, pane);
    const [best] = ranked;
    // A new open list is ranked afresh, or the family on screen hides a better one.
    const current = this._hasNewList
      ? undefined
      : this._chosen[0];
    const kept = current && this._isChosenForHdr === pane.hdr
      ? ranked.filter((variant) => isSameFamily(variant, current))
      : [];
    const [bestKept] = kept;

    // A busy device can make the whole family too heavy, and then another one is better.
    if (best && bestKept && playsAsWellAs(bestKept, best))
      return adaptationVariants(kept);

    this._mayMoveUp = bandwidth === undefined;

    const limit = bandwidth ?? this._startBitrateLimit;

    return current
      ? variantsForNewScreen(ranked, current, limit)
      : startingVariants(ranked, limit);
  }

  private _markLevels(levels: ReadonlyArray<HlsLevel>): void {
    levels.forEach((level, index) => {
      level.supportedResult = {
        supported: true,
        configurations: [],
        decodingInfoResults: [{
          supported: true,
          powerEfficient: true,
          smooth: this._isChosen(index),
        }],
      };
    });
  }

  private _leaveOtherFamily(
    hls: HlsLevelChoice,
    loading: AnsweredVariant | undefined,
    best: AnsweredVariant,
  ): void {
    if (!loading || isSameFamily(loading, best)) return;

    const next = fittingVariant(this._chosen, hls.bandwidthEstimate ?? 0) ?? best;

    moveToLevel(hls, next.index);
  }
}

function isMetered(): boolean {
  const connection = Reflect.get(navigator, 'connection');

  if (!connection || typeof connection !== 'object')
    return false;

  return Reflect.get(connection, 'saveData') === true ||
    Reflect.get(connection, 'metered') === true ||
    Reflect.get(connection, 'type') === 'cellular';
}

/** Wraps the level choice of hls.js, which falls back to index 0 even when that is refused. */
export function createFamilyAbrController(
  Base: typeof AbrController,
  variants: HlsVariants,
  flushing: Events.BUFFER_FLUSHING,
  active: (instance: HlsLevelChoice) => boolean,
  considered: (decision: BaseEventMap['stream:level-considered']) => void,
): typeof AbrController {
  return class FamilyAbrController extends Base {
    private bufferedLevel: number | undefined;
    private justUpgraded = false;
    private _lastPiece?: FragBufferedData['frag'];

    private _stayFactor(seconds: number): number {
      const { hls, _lastPiece: piece } = this;
      const level = hls.levels[hls.loadLevel];

      if (!piece || piece.level !== hls.loadLevel)
        return BANDWIDTH_SHARE_TO_STAY;

      if (level?.details?.live !== false || !hls.autoLevelEnabled)
        return BANDWIDTH_SHARE_TO_STAY;

      const { loading, loaded } = piece.stats;
      const elapsed = loading.end - loading.first;

      return bandwidthShareToStay({
        seconds,
        duration: level.details.averagetargetduration || piece.duration,
        wait: (hls.ttfbEstimate || 0) / 1000,
        bitrate: level.maxBitrate ?? level.bitrate,
        bandwidth: measuredBandwidth(hls),
        latest: elapsed > 0
          ? loaded * 8000 / elapsed
          : undefined,
      });
    }

    override get nextAutoLevel(): number {
      if (!this.hls)
        return -1;

      const { config, mainForwardBufferInfo } = this.hls;
      const original = config.abrBandWidthUpFactor;
      const stay = config.abrBandWidthFactor;
      const rate = Math.max(1, Math.abs(this.hls.media?.playbackRate ?? 1));
      const seconds = measuredBandwidth(this.hls) && mainForwardBufferInfo
        ? mainForwardBufferInfo.len / rate
        : 0;

      // The emergency abort check and manual switches also read this factor.
      try {
        config.abrBandWidthUpFactor = bandwidthShareToMoveUp(seconds);
        config.abrBandWidthFactor = this._stayFactor(seconds);
        const level = super.nextAutoLevel;

        const allowed = level < 0
          ? level
          : variants.allowedLevel(level, this.hls.levels, this.hls.bandwidthEstimate);

        return this._decide(level, allowed);
      } finally {
        config.abrBandWidthUpFactor = original;
        config.abrBandWidthFactor = stay;
      }
    }

    private _decide(candidate: number, allowed: number): number {
      const hold = this.justUpgraded && this.bufferedLevel !== undefined && allowed > this.bufferedLevel;
      const decided = hold
        ? this.bufferedLevel ?? allowed
        : allowed;
      const level = this.hls.levels[candidate];

      if (candidate === decided || !level || !active(this.hls))
        return decided;

      const reason = hold
        ? 'buffered-level'
        : variants.refusal(level) ?? 'codec-family';

      considered({
        candidate,
        decided,
        reason,
      });

      return decided;
    }

    override set nextAutoLevel(level: number) {
      super.nextAutoLevel = level;
    }

    protected override onFragBuffered(event: Events.FRAG_BUFFERED, data: FragBufferedData): void {
      super.onFragBuffered(event, data);
      const { hls } = this;
      const { frag, part } = data;

      if (part || frag.type !== 'main') return;

      if (frag.sn === 'initSegment' || frag.bitrateTest) return;

      if (!frag.stats.aborted) {
        this.justUpgraded = this.bufferedLevel !== undefined && frag.level > this.bufferedLevel;
        this.bufferedLevel = frag.level;
      }

      if (frag.stats.aborted || !hls.bufferingEnabled) return;

      if (!active(hls) || hls.loadLevel !== frag.level) return;

      if (!hls.autoLevelEnabled || hls.levels.length < 2) return;

      this._lastPiece = frag;
      variants.bufferedHeight(hls.levels[frag.level]?.height ?? 0);
      const next = this.nextAutoLevel;

      if (next <= frag.level) return;

      const range = variants.replacementRange(hls, frag, next);

      if (!range) return;

      // The stream controller ticks on this same event. Skip that tick so it cannot
      // start another request at the old end before the removal takes effect.
      hls.pauseBuffering();

      queueMicrotask(() => {
        if (hls.media) {
          hls.resumeBuffering();
        }
      });

      hls.nextAutoLevel = next;

      hls.trigger(flushing, {
        ...range,
        type: hls.audioTracks[hls.audioTrack]?.url
          ? 'video'
          : null,
      });
    }
  };
}
