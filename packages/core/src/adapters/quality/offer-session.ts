// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { MeasuredMemory } from './measured-memory';
import type { SourceChosen, SourceRefused } from './source-events';
import type { MeasuredPart, MeasuredResult } from './source-judge';
import type {
  RequestableSource,
  RequestedSource,
  SoundFacts,
  SourceOffer,
  SourceRequester,
  SourceRequestReason,
  SourceVersion,
} from './source-offer';
import type { JudgedSource, OfferAnswer } from './source-ranking';
import type {
  Part,
  ReasonCode,
  Verdict,
  Verdicts,
} from './verdicts';
import { refusalOf } from './source-events';
import {
  explanationOf,
  failureRefusal,
  HDCP_REFUSAL,
  isFailureReason,
  measuredPartOf,
} from './source-failure';
import { measuredVerdict } from './source-judge';
import { isRequestable } from './source-offer';
import { groupOf, isSilent, isTooHeavyNow } from './source-ranking';
import { TargetRequests } from './target-requests';

/** A source of the offer that can be played now. */
export interface OpenSource {
  id: string;
  /** One url is one file, so it holds for all `versions`. */
  fileId?: string;
  kind: SourceChosen['kind'];
  url: string;
  /** Every version of `url` that may play, this one first; empty for a target. */
  versions: ReadonlyArray<SourceVersion>;
  verdicts: Verdicts;
  /** Only for a target: the calls of the app that made it. */
  requested?: RequestedSource;
}

export interface OfferSessionOptions {
  offer: SourceOffer;
  requester?: SourceRequester;
  memory: MeasuredMemory;
  /** The answer of this device now; `known` goes over what the device says. */
  answer: (offer: SourceOffer, known: ReadonlyMap<string, Verdicts>) => Promise<OfferAnswer>;
  onRefused: (refusal: SourceRefused) => void;
  /** The language of `tracks` that plays now; without it, the track of the last answer plays. */
  soundLanguage?: (tracks: ReadonlyArray<SoundFacts>) => string | undefined;
  /** The first request waits for it: the end of what was made for the item before. */
  released?: Promise<unknown>;
}

type SourceFilter = (judged: JudgedSource, all: ReadonlyArray<JudgedSource>) => boolean;

/** A better source after the device changed, or the only way on. */
export interface SourceMove {
  /** The source that plays is a no for this moment or this output. */
  isRefused: boolean;
  /** What keeps that source from playing; only set when it is refused. */
  refusal?: Pick<SourceRefused, 'part' | 'verdict'>;
  isWorthIt: SourceFilter;
  /** The versions of the same url that play now, the best first; set when no new load is needed. */
  versions?: ReadonlyArray<SourceVersion>;
}

function isSameList(
  held: ReadonlyArray<SourceVersion>,
  here: ReadonlyArray<SourceVersion>,
): boolean {
  const ids = new Set(held.map(({ id }) => id));

  return ids.size === here.length && here.every(({ id }) => ids.has(id));
}

function orderOf(judged: JudgedSource | undefined): number {
  return (judged && groupOf(judged)) ?? Infinity;
}

const UNHEARD_OR_HEAVY_PARTS = [
  'sound_output',
  'sound_decoder',
  'video_decoder',
] as const satisfies ReadonlyArray<keyof Verdicts>;

/** The reason for a source that shows a picture and still may not play on. */
function unheardOrHeavy(
  verdicts: Verdicts,
): Pick<SourceRefused, 'part' | 'verdict'> | undefined {
  const part = UNHEARD_OR_HEAVY_PARTS.find((name) => verdicts[name] &&
    (verdicts[name]?.answer === 'no' || name === 'video_decoder'));
  const verdict = part && verdicts[part];

  return part && verdict && {
    part,
    verdict,
  };
}

function identityOf(
  { id, fileId }: SourceVersion | RequestableSource,
): Pick<OpenSource, 'id' | 'fileId'> {
  return {
    id,
    ...(fileId === undefined
      ? {}
      : { fileId }),
  };
}

function sameFile(previous: SourceVersion, fresh: SourceVersion): boolean {
  if (previous.variantUri !== fresh.variantUri)
    return false;

  const sameId = Boolean(previous.fileId?.trim()) && previous.fileId === fresh.fileId;

  return previous.url === fresh.url || sameId;
}

/** Walks through the offer of one item: the best source, and the next one after a failure. */
export class OfferSession {
  /** Where the next source starts. A seek during a request moves it. */
  wantedSeconds = 0;
  /** Why the first source that was refused or failed did not play. */
  firstReason: ReasonCode | undefined;

  /** The server's "no" to the last target, until a target plays. */
  private _serverReason: ReasonCode | undefined;
  /** The last failure, when nothing proved its part, so no verdict carries it to a request. */
  private _unnamedFailure: SourceRequestReason | undefined;
  private _offer: SourceOffer;
  private _judged: ReadonlyArray<JudgedSource> = [];
  private readonly _requests: TargetRequests;
  private readonly _failed = new Set<string>();
  private readonly _stuttered = new Set<string>();
  private readonly _told = new Set<string>();
  /** What playback showed per id. It goes over the answer of the device. */
  private readonly _known = new Map<string, Verdicts>();

  constructor(private readonly _options: OfferSessionOptions) {
    this._offer = _options.offer;
    this._requests = new TargetRequests(_options.requester, _options.released);
  }

  /** Why nothing plays: while the server can make another version, its "no" is what stops the viewer. */
  get because(): ReasonCode | undefined {
    return this._serverReason ?? this.firstReason;
  }

  /** Settles when the app ended the last target that was released. */
  get released(): Promise<unknown> {
    return this._requests.released;
  }

  /** The last answer for every version and target. */
  verdicts(): Record<string, Verdicts> {
    return Object.fromEntries(this._judged.map(({ source, verdicts }) => [source.id, {
      ...verdicts,
      ...this._known.get(source.id),
    }]));
  }

  /** The best source that did not fail; `undefined` when none is left, or after `leave`. */
  next(): Promise<OpenSource | undefined> {
    return this._next(() => true);
  }

  /** A source that plays better than `id` does, and that did not stutter before. */
  better(id: string): Promise<OpenSource | undefined> {
    return this._next((judged, all) => {
      const current = all.find(({ source }) => source.id === id);

      return judged.source.id !== id &&
        !this._stuttered.has(judged.source.id) &&
        orderOf(judged) < orderOf(current);
    });
  }

  /** What the device says now about `id` and its `url`; `held` is empty when the engine is fixed. */
  async review(
    id: string,
    url: string,
    held: ReadonlyArray<SourceVersion> = [],
  ): Promise<SourceMove | undefined> {
    const { ranked, judged } = await this._options.answer(this._offer, this._known);
    const from = judged.find(({ source }) => source.id === id);

    if (!from || this._requests.isLeft)
      return undefined;

    const isRefused = groupOf(from) === undefined || isSilent(from.verdicts) ||
      isTooHeavyNow(from.verdicts);
    // The engine moves between the sizes of one url by itself.
    const isWorthIt: SourceFilter = (entry) =>
      entry.source.id !== id &&
      (isRequestable(entry.source) || entry.source.url !== url) &&
      (isRefused || !this._stuttered.has(entry.source.id)) &&
      orderOf(entry) < orderOf(from);
    const open = ranked.filter(({ source }) => this._isOpen(source));
    const better = open.find((entry) => isWorthIt(entry, judged));
    const here = held.length === 0
      ? []
      : open.flatMap(({ source }) =>
          !isRequestable(source) && source.url === url
            ? [source]
            : []);
    // A source that is refused and still listed for this url is left with a new load.
    const staysHere = here.length > 0 && !(isRefused && here.some((version) => version.id === id));
    const isBeatenHere = staysHere && better !== undefined &&
      open.findIndex(({ source }) => source.id === here[0]?.id) < open.indexOf(better);
    const refusal = isRefused
      ? refusalOf(from.verdicts) ?? unheardOrHeavy(from.verdicts)
      : undefined;
    const move: SourceMove = {
      isRefused,
      isWorthIt,
      ...(refusal
        ? { refusal }
        : {}),
    };

    if (better && !isBeatenHere)
      return move;

    if (here.length === 0 || isSameList(held, here))
      return undefined;

    this._judged = judged;

    return {
      ...move,
      versions: here,
    };
  }

  /** Tells why `id` is left, and gives the source to go on in. It is not remembered. */
  moveOn(id: string, move: SourceMove, atSeconds: number): Promise<OpenSource | undefined> {
    if (move.refusal) {
      this._tell({
        id,
        ...move.refusal,
        atSeconds,
      });
    }

    return this._next(move.isWorthIt);
  }

  /** `id` does not play here. Gives the verdict, unless the reason is a fault of the file. */
  fail(
    id: string,
    reason: ReasonCode,
    atSeconds: number,
    named?: Part,
    isFromStart?: boolean,
  ): Verdict | undefined {
    const source = this._playedSource(id);

    this._failed.add(id);
    this.firstReason ??= reason;

    const refusal = source && this._refusalOf(source, reason, atSeconds, named, isFromStart);

    if (!refusal)
      return undefined;

    const { part, verdict } = refusal;

    this._unnamedFailure = part
      ? undefined
      : { reason };

    if (part) {
      this._learn(id, {
        [part]: verdict,
        // The order looks at the output, whichever part of the sound was in doubt.
        ...(reason === 'measured_no_sound'
          ? { sound_output: verdict }
          : {}),
      });
    }

    this._tell({
      id,
      ...refusal,
      atSeconds,
    });

    return verdict;
  }

  /** `id` came out well, so what was held against its format does not hold. */
  async played(id: string, result: MeasuredResult): Promise<void> {
    const source = this._playedSource(id);

    if (source && !isRequestable(source)) {
      await this._options.memory.add(source, result);
    }
  }

  /** `id` stays open: a source that stutters is better than none. */
  stutter(id: string, result: MeasuredResult): Verdict | undefined {
    const source = this._playedSource(id);

    if (!source?.video)
      return undefined;

    const verdict = measuredVerdict(result, source.video);

    this._stuttered.add(id);
    this._learn(id, { video_decoder: verdict });
    this._remember(source, result);

    return verdict;
  }

  /** `id` plays on after all, because nothing better was left. */
  keep(id: string): void {
    this._failed.delete(id);
  }

  /** Takes every version of `url` away, for a player that cannot be kept from one of them. */
  close(url: string): void {
    this._offer.versions
      .filter((version) => version.url === url)
      .forEach(({ id }) => this._failed.add(id));
  }

  /** Ends what the app made for `source`; the next request waits for it. */
  release({ requested }: OpenSource): void {
    if (requested) {
      this._requests.release(requested);
    }
  }

  /** The item is over, so an open request is stopped. */
  leave(): void {
    this._requests.leave();
  }

  private async _next(filter: SourceFilter): Promise<OpenSource | undefined> {
    const { ranked, judged, because } = await this._options.answer(this._offer, this._known);

    if (this._requests.isLeft)
      return undefined;

    this._judged = judged;
    this._tellRefused();

    const open = ranked.filter(({ source }) => this._isOpen(source));
    const best = open.find((entry) => filter(entry, judged));

    if (!best)
      return undefined;

    if (!isRequestable(best.source))
      return this._version(best, best.source, open);

    const requested = await this._request(best.source, this._unnamedFailure ?? because);

    if (this._requests.isLeft) {
      if (requested) {
        this._requests.release(requested);
      }

      return undefined;
    }

    return requested
      ? {
          ...identityOf(best.source),
          kind: 'target',
          url: requested.url,
          versions: [],
          verdicts: best.verdicts,
          requested,
        }
      : this._next(filter);
  }

  private _version(
    { verdicts }: JudgedSource,
    version: SourceVersion,
    open: ReadonlyArray<JudgedSource>,
  ): OpenSource {
    const { id, url } = version;
    const others = open.flatMap(({ source }) =>
      !isRequestable(source) && source.url === url && source.id !== id
        ? [source]
        : []);

    return {
      ...identityOf(version),
      kind: 'version',
      url,
      versions: [version, ...others],
      verdicts,
    };
  }

  private _isOpen(source: SourceVersion | RequestableSource): boolean {
    return !this._failed.has(source.id) && (!isRequestable(source) || this._requests.canAsk);
  }

  private _refusalOf(
    source: SourceVersion | RequestableSource,
    reason: ReasonCode,
    atSeconds: number,
    part: Part | undefined,
    isFromStart?: boolean,
  ): Pick<SourceRefused, 'part' | 'verdict'> | undefined {
    if (reason === 'screen_hdcp_missing')
      return HDCP_REFUSAL;

    const verdicts = this.verdicts()[source.id] ?? {};

    if (!isFailureReason(reason))
      return explanationOf(verdicts);

    const refusal = failureRefusal({
      reason,
      atSeconds,
      ...(part === undefined
        ? {}
        : { part }),
    }, source, verdicts);

    // A verdict that was there already is asked again next time, so it is not remembered.
    // Without a part nothing says what to keep away from, so that is not remembered either.
    if (refusal.part && reason !== 'container_codec_pair_unsupported' && refusal.verdict.reason === reason) {
      this._remember(source, {
        reason,
        atSeconds,
        ...(isFromStart === undefined
          ? {}
          : { isFromStart }),
      }, measuredPartOf(refusal.part));
    }

    return refusal;
  }

  /** The source with only the sound that plays: the viewer may have picked another language. */
  private _playedSource(id: string): SourceVersion | RequestableSource | undefined {
    const judged = this._judged.find(({ source }) => source.id === id);

    if (!judged)
      return undefined;

    const { source, track } = judged;
    const language = this._options.soundLanguage?.(source.sound);
    const played = language === undefined || track?.language === language
      ? track
      : source.sound.find((sound) => sound.language === language);

    return {
      ...source,
      sound: played
        ? [played]
        : [],
    };
  }

  private _learn(id: string, verdicts: Verdicts): void {
    this._known.set(id, {
      ...this._known.get(id),
      ...verdicts,
    });
  }

  /** A target is another encode, so what it showed says nothing about a version. */
  private _remember(
    source: SourceVersion | RequestableSource,
    result: MeasuredResult,
    part?: MeasuredPart,
  ): void {
    if (!isRequestable(source)) {
      void this._options.memory.add(source, result, part);
    }
  }

  private _tellRefused(): void {
    this._judged.forEach(({ source, verdicts }) => {
      const refusal = refusalOf(verdicts);

      if (refusal && !this._told.has(source.id)) {
        this._tell({
          id: source.id,
          ...refusal,
        });
      }
    });
  }

  private _tell(refusal: SourceRefused): void {
    this._told.add(refusal.id);
    this.firstReason ??= refusal.verdict.reason;
    this._options.onRefused(refusal);
  }

  private async _request(
    target: RequestableSource,
    because: SourceRequestReason | undefined,
  ): Promise<RequestedSource | undefined> {
    let startSeconds = this.wantedSeconds;

    const answer = await this._requests.ask(() => {
      startSeconds = this.wantedSeconds;

      return {
        offerId: this._offer.id,
        target,
        startSeconds,
        ...(because
          ? { because }
          : {}),
      };
    });

    if (!answer || 'refused' in answer) {
      this._onRequestRefused(target.id, answer);

      return undefined;
    }

    this._serverReason = undefined;

    if (this.wantedSeconds !== startSeconds) {
      // A target that cannot jump still plays; the player seeks in it.
      await answer.seek(this.wantedSeconds).catch(() => undefined);
    }

    return answer;
  }

  private _onRequestRefused(
    id: string,
    refusal: { refused: ReasonCode; offer?: SourceOffer } | undefined,
  ): void {
    const reason = refusal
      ? refusal.refused
      : 'system_no_answer';

    // A stale offer is asked for again, so it is no "no".
    if (reason !== 'offer_stale') {
      this._serverReason = reason;
    }

    const offer = refusal?.offer;

    if (!offer) {
      this._failed.add(id);

      return;
    }

    const failed = this._offer.versions.filter(({ id }) => this._failed.has(id));

    // An id only has a meaning inside its own offer.
    if (offer.id !== this._offer.id) {
      [this._failed, this._stuttered, this._told, this._known].forEach((ids) => ids.clear());
    }

    for (const version of offer.versions) {
      if (failed.some((previous) => sameFile(previous, version))) {
        this._failed.add(version.id);
      }
    }

    this._offer = offer;
  }
}
