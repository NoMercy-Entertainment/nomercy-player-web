// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlaybackCapabilities } from '../adapters/quality/playback-capabilities';
import type { SourceChosen, SourceRefused, SourceSwitched } from '../adapters/quality/source-events';
import type {
  Part,
  ReasonCode,
  Verdict,
  Verdicts,
} from '../adapters/quality/verdicts';
import type { PlayerErrorEvent } from '../errors/player';
import type { PlaybackMetrics } from '../types';

import { makePlayerErrorEvent, PlayerError } from '../errors/player';

/** The system said a source would play, and then it did not. */
export interface PlatformLie {
  sourceId: string;
  /** What was seen while it played. */
  happened: ReasonCode;
  /** What the system had answered about that part before. Left out when it was not asked. */
  answered?: Verdict;
  atSeconds?: number;
}

/** One record of a playback: what the device can, what was offered and chosen, and what failed. */
export interface PlayerReport {
  /** The browser, the system and their versions. Left out when the player cannot ask. */
  device?: string;
  capabilities: PlaybackCapabilities;
  /** One verdict per part of every offered source, by its id. Empty without an offer. */
  offered: Record<string, Verdicts>;
  chosen?: SourceChosen;
  refused: SourceRefused[];
  switched: SourceSwitched[];
  lies: PlatformLie[];
  /** Addresses and secrets are taken out of every message and value. */
  failed: PlayerErrorEvent[];
  /** The last events of the player, oldest first. */
  events: string[];
  metrics: PlaybackMetrics;
  /** The same as text, to copy into a bug report. */
  asText: () => string;
}

const KEPT_FAILURES = 20;
const KEPT_EVENTS = 60;

/** Events that come many times a second and say nothing about a fault. */
const NOISE = ['time', 'progress', 'buffer', 'cue', 'frame', 'spectrum', 'beat', 'listeners'];

const MEASURED = new Set<ReasonCode>([
  'measured_decode_error',
  'measured_black_picture',
  'measured_no_sound',
  'measured_dropped_frames',
]);

/** The parts whose answer a measured reason disproves; a decode error alone names none. */
const DISPROVED: Partial<Record<ReasonCode, readonly Part[]>> = {
  measured_black_picture: ['video_decoder'],
  measured_dropped_frames: ['video_decoder'],
  measured_no_sound: ['sound_output', 'sound_decoder'],
};

const ADDRESS = /\b(?:https?|wss?|blob|file|data):[^\s'"()]+/gi;
const QUERY = /\?[^\s'"()]+/g;
const SECRET_KEY = /token|secret|auth|password|cookie|key/i;

function scrub(text: string): string {
  return text.replace(ADDRESS, '(address)').replace(QUERY, '');
}

/** Only plain values stay: a URL, a header or a token never leaves in a report. */
function safeContext(context: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(context)
    .filter(([key, value]) => !SECRET_KEY.test(key) && ['string', 'number', 'boolean'].includes(typeof value))
    .map(([key, value]) => [key, typeof value === 'string'
      ? scrub(value)
      : value]));
}

function safeFailure(event: PlayerErrorEvent): PlayerErrorEvent {
  const {
    error,
    severity,
    scope,
    timestamp,
  } = event;
  const {
    code,
    id,
    reason,
    part,
    context,
  } = error;
  const safe = new PlayerError({
    code,
    scope,
    severity,
    message: scrub(error.message),
    ...(error.cause instanceof Error
      ? { cause: new Error(scrub(error.cause.message)) }
      : {}),
    ...(id === undefined
      ? {}
      : { id }),
    ...(reason === undefined
      ? {}
      : { reason }),
    ...(part === undefined
      ? {}
      : { part }),
    ...(context === undefined
      ? {}
      : { context: safeContext(context) }),
  });

  return makePlayerErrorEvent(safe, severity, scope, timestamp);
}

function keep<T>(list: T[], value: T, most: number): void {
  list.push(value);

  if (list.length > most) {
    list.shift();
  }
}

/** What a report needs from the events that passed, kept short. */
export class ReportLog {
  readonly failed: PlayerErrorEvent[] = [];
  readonly events: string[] = [];
  readonly refused: SourceRefused[] = [];
  readonly switched: SourceSwitched[] = [];
  readonly lies: PlatformLie[] = [];
  chosen: SourceChosen | undefined;
  private _playing: Pick<SourceChosen, 'id' | 'verdicts'> | undefined;
  private _lastFailure: PlayerError | undefined;

  /** The failures for a report; counting starts again after it. */
  takeFailed(): PlayerErrorEvent[] {
    const told = this.failed.map((event) => ({ ...event }));

    for (const event of this.failed) {
      event.count = 0;
    }

    return told;
  }

  note(name: string, data: unknown): void {
    const lower = name.toLowerCase();

    if (!NOISE.some((word) => lower.includes(word)) && this.events.at(-1) !== name) {
      keep(this.events, name, KEPT_EVENTS);
    }

    if (typeof data !== 'object' || data === null) return;

    if ('error' in data && data.error instanceof PlayerError) {
      this._failed(data.error, data);
    }

    if (name === 'source:chosen') {
      this.chosen = data as SourceChosen;
      this._playing = this.chosen;
    } else if (name === 'source:refused') {
      this._refused(data as SourceRefused);
    } else if (name === 'source:switched') {
      this._switched(data as SourceSwitched);
    }
  }

  /** A failed item and its error are one failure, told two times. */
  private _failed(error: PlayerError, data: object): void {
    if (error === this._lastFailure) return;

    this._lastFailure = error;
    const event = 'severity' in data
      ? data as PlayerErrorEvent
      : makePlayerErrorEvent(error, error.severity, error.scope);
    const last = this.failed.at(-1);

    if (last?.error.code === error.code && last.error.message === scrub(error.message)) {
      last.count = (last.count ?? 0) + 1;

      return;
    }

    keep(this.failed, {
      ...safeFailure(event),
      count: 1,
    }, KEPT_FAILURES);
  }

  /** Refused while it played: the system had said it would play. */
  private _refused(refusal: SourceRefused): void {
    keep(this.refused, refusal, KEPT_FAILURES);
    const {
      atSeconds,
      id,
      part,
      verdict,
    } = refusal;

    if (atSeconds === undefined || !MEASURED.has(verdict.reason)) return;

    const answered = this._playing?.id === id && part
      ? this._playing.verdicts[part]
      : undefined;

    this._lie(id, verdict.reason, atSeconds, answered);
  }

  private _switched(move: SourceSwitched): void {
    const {
      from,
      to,
      because,
      atSeconds,
    } = move;
    const playing = this._playing;

    keep(this.switched, move, KEPT_FAILURES);

    this._playing = {
      id: to,
      verdicts: move.verdicts ?? {},
    };

    if (!MEASURED.has(because.reason)) return;

    if (this.lies.some((lie) => lie.sourceId === from && lie.happened === because.reason)) return;

    const part = DISPROVED[because.reason]?.find((name) => playing?.verdicts[name]);
    const answered = playing?.id === from && part
      ? playing.verdicts[part]
      : undefined;

    this._lie(from, because.reason, atSeconds, answered);
  }

  private _lie(sourceId: string, happened: ReasonCode, atSeconds: number, answered: Verdict | undefined): void {
    keep(this.lies, {
      sourceId,
      happened,
      atSeconds,
      ...(answered === undefined
        ? {}
        : { answered }),
    }, KEPT_FAILURES);
  }
}

function at(seconds: number | undefined): string {
  return seconds === undefined
    ? ''
    : ` at ${seconds} s`;
}

function described(verdicts: Verdicts): string {
  return Object.entries(verdicts)
    .map(([part, verdict]) => `${part}=${verdict.reason}`)
    .join(', ');
}

function section(title: string, lines: string[]): string[] {
  return lines.length === 0
    ? []
    : [`${title}:`, ...lines.map((line) => `  ${line}`)];
}

function capabilityLine(title: string, verdicts: Record<string, Verdict>): string {
  const told = Object.entries(verdicts)
    .map(([name, verdict]) => `${name} ${verdict.reason}`)
    .join(', ');

  return `${title}: ${told}`;
}

function capabilityLines(capabilities: PlaybackCapabilities): string[] {
  return [
    capabilityLine('containers', capabilities.containers),
    capabilityLine('video', capabilities.video),
    capabilityLine('ranges', capabilities.ranges),
    capabilityLine('sound', capabilities.sound),
    capabilityLine('output', capabilities.output),
  ];
}

function failureLine({ error, count }: PlayerErrorEvent): string {
  const facts = Object.entries(error.context ?? {})
    .map(([key, value]) => `${key}=${String(value)}`)
    .join(', ');

  const often = count !== undefined && count > 1
    ? `${count} times`
    : '';

  return [error.code, error.reason, error.message, facts, often].filter(Boolean).join(' | ');
}

function offeredLines(offered: PlayerReport['offered']): string[] {
  return Object.entries(offered).map(([id, verdicts]) => `${id} ${described(verdicts)}`);
}

function sourceLines(report: Omit<PlayerReport, 'asText'>): string[] {
  const {
    chosen,
    refused,
    switched,
    lies,
  } = report;

  return [
    ...section('offered', offeredLines(report.offered)),
    ...section('chosen', chosen
      ? [`${chosen.id} at ${chosen.atSeconds} s ${described(chosen.verdicts)}`]
      : []),
    ...section('refused', refused.map((no) =>
      `${[no.id, no.part].filter(Boolean).join(' ')}: ${no.verdict.reason}${at(no.atSeconds)}`)),
    ...section('switched', switched.map((move) =>
      `${move.from} to ${move.to}: ${move.because.reason}${at(move.atSeconds)}`)),
    ...section('the system said yes, and then', lies.map((lie) =>
      `${lie.sourceId}: ${lie.happened}${at(lie.atSeconds)}, it had answered ${lie.answered?.reason ?? 'nothing'}`)),
  ];
}

export function reportText(report: Omit<PlayerReport, 'asText'>): string {
  const { metrics } = report;

  return [
    `device: ${report.device ?? 'not known'}`,
    ...section('can', capabilityLines(report.capabilities)),
    ...sourceLines(report),
    ...section('failed', report.failed.map(failureLine)),
    ...section('last events', report.events),
    `frames dropped: ${metrics.droppedFrames ?? 'not known'} of ${metrics.presentedFrames ?? 'not known'}`,
    `stalled: ${metrics.rebufferRatio} of the time`,
  ].join('\n');
}
