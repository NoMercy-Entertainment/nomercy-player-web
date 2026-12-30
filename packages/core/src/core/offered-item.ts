// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { DeviceMoveCall } from '../adapters/quality/device-watch';
import type { OpenSource, SourceMove } from '../adapters/quality/offer-session';
import type { MeasuredResult } from '../adapters/quality/source-judge';
import type { SoundFacts, SourceOffer } from '../adapters/quality/source-offer';
import type { OfferAnswer } from '../adapters/quality/source-ranking';
import type {
  Part,
  ReasonCode,
  Verdict,
  Verdicts,
} from '../adapters/quality/verdicts';
import type { BasePlaylistItem } from '../types';
import type { Internals } from './state';
import { DEVICE_MOVE_INTERVAL_MS, DeviceWatch } from '../adapters/quality/device-watch';
import { OfferSession } from '../adapters/quality/offer-session';
import { panePixels } from '../adapters/quality/size-policy';
import { answerOffer } from '../adapters/quality/source-ranking';
import { inTime } from '../adapters/quality/target-requests';
import { SOURCE_PARTS } from '../adapters/quality/verdicts';
import { makePlayerErrorEvent, MediaFormatError, PlayerError } from '../errors';
import { PlayState, QualityState } from '../types';
import { emitItemFailed, itemError, reasonOfCause } from './item-failure';
import { normalizeLanguage } from './mixins/sidecar-util';
import { PlayingSource } from './playing-source';
import { forgetAudioPick, pickedAudioTrack, ViewerChoice } from './viewer-choice';

/** The part the engine named, so a refusal never picks another. */
function namedPart(cause: unknown): Part | undefined {
  const part = cause instanceof PlayerError
    ? cause.part
    : undefined;

  return SOURCE_PARTS.find((name) => name === part);
}

/** Where a source stopped; `id` when the backend knows which version it played. */
export interface SourcePlace {
  atSeconds?: number;
  id?: string;
  /** The backend looked at the failure first, and the element had paused by then. */
  wasPlaying?: boolean;
  /** Wrong from the first second of the source; only that is kept for later sessions. */
  isFromStart?: boolean;
}

export interface SourceMeasured {
  id?: string;
  result: MeasuredResult;
}

/** Another source has the same trouble, so the player stays and tells the reason. */
const STAYING_REASONS: ReadonlySet<ReasonCode> = new Set<ReasonCode>([
  'network_unreachable',
  'access_denied',
  'stopped_by_user',
  'engine_failed',
]);

/** Another source may well have this trouble too, so one other source is tried, and no more. */
const ONE_MORE_SOURCE_REASONS: ReadonlySet<ReasonCode> = new Set<ReasonCode>([
  'server_error',
  'source_protected',
]);

/** Plays the best source of an offer, and goes on in the next one when it stops. */
export class OfferedItem {
  /** Only there while a source opens: what the viewer does in that time goes in here. */
  viewer: ViewerChoice | undefined;

  private readonly _session: OfferSession;
  private _current: OpenSource | undefined;
  private readonly _playing: PlayingSource;
  private _pendingSeek: { seconds: number } | undefined;
  private _isImproving = false;
  private _isLeft = false;
  /** The failure that already had its one other source. */
  private _oneMore: PlayerError | undefined;
  private readonly _device = new DeviceWatch({
    review: () => this._review(),
    moveIntervalMs: () => this._player.options?.deviceMoveIntervalMs ?? DEVICE_MOVE_INTERVAL_MS,
  });

  constructor(
    private readonly _player: Internals,
    private readonly _item: BasePlaylistItem,
    offer: SourceOffer,
    released?: Promise<unknown>,
  ) {
    const { sourceRequester: requester } = _player.options ?? {};

    this._playing = new PlayingSource(_player);

    this._session = new OfferSession({
      offer,
      memory: _player._playerHost().memory,
      answer: (current, known) => this._answer(current, known),
      onRefused: (refusal) => _player.emit('source:refused', refusal),
      soundLanguage: (tracks) => this._soundLanguage(tracks),
      ...(requester
        ? { requester }
        : {}),
      ...(released
        ? { released }
        : {}),
    });
  }

  /** The source that plays was made on request of this player, so it may still be growing. */
  get isRequested(): boolean {
    return this._current?.requested !== undefined;
  }

  /** Rejects when nothing of the offer plays here, or when no source can be reached. */
  async open(startSeconds = 0): Promise<void> {
    this._session.wantedSeconds = startSeconds;
    this._player.on('item', this._onItem);
    this._player.on('audioOutput:changed', this._device.changed);
    // The device may have changed while nothing listened.
    this._player._sourceJudge.forget();

    try {
      await this._openNext(new ViewerChoice(this._player));
    } catch (cause) {
      void this.leave();
      throw cause;
    }

    if (!this._isLeft) {
      this._device.start(this._player._playerHost());
    }
  }

  /** The source that plays cannot go on. */
  async stopped(cause: unknown, place: SourcePlace = {}): Promise<void> {
    const {
      atSeconds,
      id,
      wasPlaying,
      isFromStart,
    } = place;
    const source = this._current;

    if (!source || this.viewer) return;

    const stoppedAt = atSeconds ?? this._player._internalCurrentTime;
    const viewer = new ViewerChoice(this._player).keepTracks();

    viewer.isPlaying ||= wasPlaying === true;
    this.viewer = viewer;
    this._session.wantedSeconds = this._pendingSeek?.seconds ?? stoppedAt;
    const reason = await reasonOfCause(this._player, cause, source.url);

    if (this._isLeft) return;

    if (this._stays(cause, reason)) {
      this.viewer = undefined;
      emitItemFailed(this._player, this._item, cause, reason);

      return;
    }

    this._refuse(source, reason, {
      atSeconds: stoppedAt,
      ...(id === undefined
        ? {}
        : { id }),
      ...(isFromStart === undefined
        ? {}
        : { isFromStart }),
    }, namedPart(cause));

    await this._goOn(viewer);
  }

  /** The source plays on, but it stutters or gives no sound. */
  async measured({ id, result }: SourceMeasured): Promise<void> {
    const source = this._current;
    const isBusy = this.viewer !== undefined || this._isImproving;

    if (!source || isBusy) return;

    const playingId = this._versionOf(source, id);
    const isStutter = result.reason === 'measured_dropped_frames';

    if (isStutter && this._player._qualityState === QualityState.MANUAL) return;

    const because = this._learn(playingId, result);

    if (!because) return;

    this._isImproving = true;
    const next = await this._session.better(playingId);

    this._isImproving = false;

    if (this._isLeft) return;

    const hasStopped = this.viewer !== undefined || source !== this._current;
    // The engine takes a smaller size of its playlist itself. A backend that cannot name
    // its version plays the same again from the same url.
    const staysOpen = next?.url === source.url && (isStutter || id === undefined);

    if (next && !hasStopped && !staysOpen) {
      this._session.wantedSeconds = this._player._internalCurrentTime;
      this._playing.failed(playingId, because);
      this._session.release(source);
      await this._goOn(new ViewerChoice(this._player).keepTracks(), next);

      return;
    }

    if (next) {
      this._session.release(next);
    }

    if (!hasStopped) {
      this._session.keep(playingId);
    }
  }

  /** Whether the seek is taken over: the source is not open yet, or its maker must move first. */
  seek(seconds: number): boolean {
    const requested = this._current?.requested;

    this._session.wantedSeconds = seconds;

    if (this.viewer)
      return true;

    if (!requested)
      return false;

    const pending = { seconds };

    this._pendingSeek = pending;

    void inTime(requested.seek(seconds)).then(() => {
      // A later seek, a stop or another item came in between.
      if (this._pendingSeek !== pending) return;

      this._pendingSeek = undefined;

      if (!this.viewer) {
        this._player._resolveBackend()?.currentTime?.(seconds);
      }
    });

    return true;
  }

  /** The item is over. Settles when the app ended what it made for it. */
  leave(): Promise<unknown> {
    if (this._isLeft)
      return this._session.released;

    this._isLeft = true;
    this._device.stop();
    this._player.off('item', this._onItem);
    this._player.off('audioOutput:changed', this._device.changed);
    this._session.leave();

    if (this._current) {
      this._session.release(this._current);
    }

    this._current = undefined;
    this._pendingSeek = undefined;
    this.viewer = undefined;

    return this._session.released;
  }

  /** Nothing moves while the player is stopped, opens a source or hands over to the next one. */
  private _movable(): OpenSource | undefined {
    const player = this._player;
    const isStill = player._playState === PlayState.STOPPED ||
      player._playState === PlayState.ERROR;
    const isBusy = this.viewer !== undefined || this._isImproving;

    return isStill || isBusy
      ? undefined
      : this._current;
  }

  private async _review(): Promise<DeviceMoveCall | undefined> {
    this._player._sourceJudge.forget();
    const source = this._movable();

    if (!source)
      return undefined;

    const backend = this._player._resolveBackend();
    const id = backend?.playingVersion?.() ?? source.id;
    const held = backend?.setOpenVersions
      ? source.versions
      : [];
    const move = await this._session.review(id, source.url, held);

    if (!move || source !== this._movable())
      return undefined;

    // A better source does not go over a picked quality, and nothing cuts a crossfade.
    const isHeld = !move.isRefused && !move.versions &&
      (this._player._qualityState === QualityState.MANUAL ||
        this._player._holdsBetterSource?.() === true);

    if (isHeld || this._player._isTransitioning)
      return undefined;

    return {
      isRefused: move.isRefused,
      follow: () => this._follow(source, id, move),
    };
  }

  private async _follow(source: OpenSource, id: string, move: SourceMove): Promise<void> {
    if (move.versions) {
      this._player._resolveBackend()?.setOpenVersions?.(move.versions);

      this._current = {
        ...source,
        versions: move.versions,
      };

      return;
    }

    const atSeconds = this._player._internalCurrentTime;

    this._session.wantedSeconds = atSeconds;
    this._isImproving = true;
    const next = await this._session.moveOn(id, move, atSeconds);

    this._isImproving = false;

    if (this._isLeft || !next) return;

    if (this.viewer !== undefined || source !== this._current) {
      this._session.release(next);

      return;
    }

    this._session.wantedSeconds = this._player._internalCurrentTime;
    this._playing.failed(id, move.refusal?.verdict);
    this._session.release(source);
    await this._goOn(new ViewerChoice(this._player).keepTracks(), next);
  }

  private readonly _onItem = ({ item }: { item: BasePlaylistItem | undefined }): void => {
    if (item?.id !== this._item.id) {
      void this.leave();
    }
  };

  /** The language the viewer chose, as `tracks` spell it. */
  private _soundLanguage(tracks: ReadonlyArray<SoundFacts>): string | undefined {
    const wanted = this.viewer?.soundLanguage ?? pickedAudioTrack(this._player)?.track.language;

    return wanted
      ? tracks.find(({ language }) =>
        normalizeLanguage(language) === normalizeLanguage(wanted))?.language
      : undefined;
  }

  private async _answer(
    offer: SourceOffer,
    known: ReadonlyMap<string, Verdicts>,
  ): Promise<OfferAnswer> {
    const player = this._player;
    const soundLanguage = this._soundLanguage(
      [...offer.versions, ...offer.targets].flatMap(({ sound }) => sound),
    );

    const { videoCodecOrder: codecOrder } = player.options ?? {};
    const pane = {
      ...panePixels(player.videoElement),
      ...(codecOrder
        ? { codecOrder }
        : {}),
    };

    await player._playerHost().memory.ready();

    return answerOffer(player._sourceJudge, offer, pane, {
      ...player._judgeContext(),
      ...(soundLanguage
        ? { soundLanguage }
        : {}),
    }, known);
  }

  /** Nobody waits for a source that opens during playback, so its failure is told here. */
  private async _goOn(viewer: ViewerChoice, first?: OpenSource): Promise<void> {
    try {
      await this._openNext(viewer, first);
    } catch (cause) {
      if (!this._isLeft) {
        emitItemFailed(this._player, this._item, cause);
      }
    }
  }

  private async _openNext(viewer: ViewerChoice, first?: OpenSource): Promise<void> {
    let source = first;

    this.viewer = viewer;

    try {
      for (;;) {
        source ??= await this._session.next();

        if (this._isLeft) return;

        if (!source)
          throw this._oneMore ?? nothingLeftError(this._item, this._session);

        if (await this._start(source)) break;

        source = undefined;
      }
    } finally {
      this.viewer = undefined;
    }

    this._tellPlaying(source);
    viewer.putBack();
  }

  /** `false` when `source` does not open here, and another one may. */
  private async _start(source: OpenSource): Promise<boolean> {
    const player = this._player;
    const backend = player._resolveBackend();
    const startTime = this._session.wantedSeconds;

    this._current = source;
    this._pendingSeek = undefined;
    forgetAudioPick(player);

    if (player._qualityState === QualityState.MANUAL) {
      player.quality('auto');
    }

    try {
      const url = source.requested
        ? source.url
        : (await player.resolveUrl(source.url, 'media')).href;

      if (this._isLeft)
        return false;

      await backend?.load?.(url, {
        versions: source.versions,
        ...(startTime > 0
          ? { startTime }
          : {}),
      });
    } catch (cause) {
      await this._onOpenFailed(source, cause);

      return false;
    }

    await this._catchUp(source, startTime);

    return !this._isLeft;
  }

  private async _onOpenFailed(source: OpenSource, cause: unknown): Promise<void> {
    if (this._isLeft) return;

    const id = this._player._resolveBackend()?.playingVersion?.();
    const reason = await reasonOfCause(this._player, cause, source.url);

    if (this._isLeft) return;

    if (this._stays(cause, reason))
      throw itemError(this._item, cause, reason);

    this._refuse(source, reason, {
      atSeconds: this._session.wantedSeconds,
      ...(id === undefined
        ? {}
        : { id }),
    }, namedPart(cause));
  }

  private _stays(cause: unknown, reason: ReasonCode): boolean {
    if (STAYING_REASONS.has(reason))
      return true;

    if (!ONE_MORE_SOURCE_REASONS.has(reason))
      return false;

    if (this._oneMore)
      return true;

    this._oneMore = itemError(this._item, cause, reason);
    this._player.emit('warning', makePlayerErrorEvent(this._oneMore, 'warning', this._oneMore.scope));

    return false;
  }

  /** The viewer may have moved while the source opened. */
  private async _catchUp({ requested }: OpenSource, startTime: number): Promise<void> {
    const backend = this._player._resolveBackend();
    let reached = startTime;

    while (reached !== this._session.wantedSeconds) {
      reached = this._session.wantedSeconds;

      if (requested) {
        await inTime(requested.seek(reached));
      }
    }

    const isThere = reached === startTime && (reached === 0 || backend?.canStartAt === true);

    if (!isThere && !this._isLeft) {
      backend?.currentTime?.(reached);
    }
  }

  /** One verdict per part of every offered source, by its id. */
  verdicts(): Record<string, Verdicts> {
    return this._session.verdicts();
  }

  private _learn(id: string, result: MeasuredResult): Verdict | undefined {
    switch (result.reason) {
      case 'measured_dropped_frames':
        return this._session.stutter(id, result);
      case 'measured_no_sound':
        return this._session.fail(id, result.reason, result.atSeconds, undefined, result.isFromStart);
      case 'measured_smooth':
        void this._session.played(id, result);

        return undefined;
      default:
        return undefined;
    }
  }

  private _versionOf(source: OpenSource, id: string | undefined): string {
    return source.versions.find((version) => version.id === id)?.id ?? source.id;
  }

  private _refuse(source: OpenSource, reason: ReasonCode, place: SourcePlace, part?: Part): void {
    const { atSeconds, id, isFromStart } = place;
    const failedId = this._versionOf(source, id);

    // A backend that cannot name the version cannot be kept from it either.
    if (failedId !== id) {
      this._session.close(source.url);
    }

    const verdict = this._session.fail(failedId, reason, atSeconds ?? 0, part, isFromStart);

    this._playing.failed(failedId, verdict);
    this._session.release(source);
    this._current = undefined;
  }

  private _tellPlaying(source: OpenSource): void {
    const id = this._player._resolveBackend()?.playingVersion?.() ?? source.id;
    const { fileId, kind } = source;

    this._playing.tell({
      id,
      ...(fileId === undefined
        ? {}
        : { fileId }),
      kind,
      verdicts: this._session.verdicts()[id] ?? source.verdicts,
      atSeconds: this._session.wantedSeconds,
    });
  }
}

function refusedCodec(
  offer: SourceOffer | undefined,
  verdicts: Record<string, Verdicts>,
  reason: ReasonCode | undefined,
): string | undefined {
  if (!offer || !reason)
    return undefined;

  for (const source of [...offer.versions, ...offer.targets]) {
    const parts = verdicts[source.id];

    if (parts?.video_decoder?.reason === reason)
      return source.video?.codec;

    if (parts?.sound_decoder?.reason === reason && source.sound.length === 1)
      return source.sound[0]?.codec;
  }

  return undefined;
}

function nothingLeftError({ id, offer }: BasePlaylistItem, session: OfferSession): MediaFormatError {
  const verdicts = session.verdicts();
  const codec = refusedCodec(offer, verdicts, session.because);

  return new MediaFormatError({
    code: 'core:media/nothing-left',
    scope: { kind: 'core' },
    message: 'Nothing in the offer of this item plays here.',
    reason: 'nothing_left',
    context: {
      id,
      because: session.because,
      verdicts,
      ...(codec
        ? { codec }
        : {}),
    },
  });
}

/** Ends the offer of the item before, and starts the one of `item`. */
export function takeOffer(player: Internals, item: BasePlaylistItem): OfferedItem | undefined {
  const released = player._offered?.leave();

  player._offered = item.offer && new OfferedItem(player, item, item.offer, released);

  return player._offered;
}
