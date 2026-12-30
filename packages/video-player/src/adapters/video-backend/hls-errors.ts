// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { FragLoadedData } from 'hls.js';
import type { BackendParts } from './backend-parts';
import type {
  HlsConstructor,
  HlsErrorData,
  HlsInstance,
  HlsManifestData,
} from './hls-instance';
import type { BackendEventPayload } from './IVideoBackend';
import type { StoppedPlace } from './source-session';
import { explanationOf } from '@nomercy-entertainment/nomercy-player-core';
import { refusedLevels } from './hls-source-events';
import { hlsFatalError, humanCodec } from './stream-failure';

export type HlsErrorsParts = Pick<
  BackendParts,
  'host' |
  'session' |
  'wiring' |
  'recovery' |
  'restart' |
  'outage' |
  'variants' |
  'media' |
  'source'
>;

/** Hears every hls.js error, sends each to the part that can solve it, and tells what stays. */
export class HlsErrors {
  constructor(private readonly _parts: HlsErrorsParts) {}

  /**
   * Escalate a fatal HLS error to a player-level error event.
   *
   * @param details - `HlsErrorData.details` string from hls.js
   * @param message - Human-readable summary for the error payload
   */
  escalate(
    details: string,
    message: string,
    why: Pick<BackendEventPayload['stream:error'], 'status' | 'reason' | 'part' | 'rawCodec'>,
    place?: StoppedPlace,
  ): void {
    const { host, session } = this._parts;
    const failure = {
      details,
      fatal: true,
      ...why,
    };

    session.hadError = true;
    session.state = 'error';
    host.backend.emit('stream:error', failure);
    const error = hlsFatalError(failure);

    // A refusal while the source opens has no one to stop; its load() tells it.
    if (!session.isOpen && session.isScreenRefused) {
      session.stoppedWhileLoading = error;
    }

    this._parts.source.stop(error, place);

    // Construct a synthetic error event so the `error` channel stays
    // typed as `Event` (BackendEventPayload contract). Consumers that
    // want the typed PlayerError should listen on `stream:error`.
    const syntheticError = new ErrorEvent('error', { message });

    (syntheticError as ErrorEvent & { hlsDetails?: string }).hlsDetails = details;
    host.backend.emit('error', syntheticError as unknown as Event /* BackendEventPayload['error'] requires Event; ErrorEvent extends Event but emitter overloads narrow to Event */);
  }

  /**
   * Subscribe to `Hls.Events.ERROR` on the current `this.hls` instance.
   * Must be called after every HLS instance creation (including the CEA
   * fallback reload) because hls.js event listeners are per-instance.
   *
   * Decision tree per hls.js error semantics:
   * - Non-fatal → emit `stream:error` with `fatal: false`, no escalation.
   * - Fatal NETWORK → ride the outage out on `SOURCE_OUTAGE_BACKOFF_MS`,
   *   for as many rungs as the failure earns. If exhausted, escalate.
   * - Fatal MEDIA → call `hls.recoverMediaError()`. If a second media
   *   error fires within 5 s, escalate.
   * - Fatal MUX / other → open again, one time per place. If that fails, escalate.
   *
   * @param Hls   - The hls.js constructor (carries static `Events` + `ErrorTypes`)
   * @param url   - The manifest URL, needed for MUX destroy-reload.
   */
  attach(Hls: HlsConstructor, url: string): void {
    const { host, session } = this._parts;
    const hls = host.hls();

    if (!hls) return;

    const on = this._parts.wiring.activeEvents(hls);

    on(Hls.Events.ERROR, (_event, data: HlsErrorData) => {
      if (this._parts.recovery.takes(data)) return;

      if (!data.fatal) {
        // hls.js resets the MediaSource by itself for this one, and does not play on.
        if (data.details === 'mediaSourceRequiresReset') {
          this._parts.restart.expect(this._parts.restart.placeOf(host.element().currentTime));
        }

        if (data.details === 'bufferIncompatibleCodecsError') {
          // Keep the engine details for diagnostics only.
          const raw = data.error?.message ?? '';
          const codecMatch = /codecs=([^,;"]+(?:,[^,;"]+)*)/i.exec(raw);
          const rawCodec = codecMatch?.[1] ?? raw;
          const humanLabel = rawCodec
            ? humanCodec(rawCodec)
            : 'unknown codec';

          host.backend.emit('stream:error', {
            details: 'media/codec-not-supported',
            fatal: false,
            reason: 'container_codec_pair_unsupported',
            message: `${data.details} (${humanLabel})`,
            rawCodec,
          });

          return;
        }

        host.backend.emit('stream:error', {
          details: data.details,
          fatal: false,
        });

        return;
      }

      if (data.type === Hls.ErrorTypes['NETWORK_ERROR']) {
        this._parts.outage.rideOut(data);
      } else if (data.type === Hls.ErrorTypes['MEDIA_ERROR']) {
        this._parts.media.onMediaError(data.details, data.sourceBufferName);
      } else {
        this._parts.source.reopen(url, data.details, data.type === Hls.ErrorTypes['KEY_SYSTEM_ERROR']
          ? 'source_protected'
          : 'source_corrupt');
      }
    });

    on(Hls.Events.MEDIA_ATTACHED, () =>
      this._parts.media.restartAfterReset());

    on(Hls.Events.MANIFEST_LOADED, (_event, data: HlsManifestData) => {
      session.parsedLevels = data?.levels ?? [];
    });

    // Reset net-retry counter on any successful fragment load — the stream
    // is healthy again, so prior retry attempts shouldn't count toward the cap.
    on(Hls.Events.FRAG_LOADED, (_event, data: FragLoadedData) => {
      if (data?.frag?.url && data.frag.stats?.loading) {
        const { start, end } = data.frag.stats.loading;

        const piece = {
          url: data.frag.url,
          durationMs: end - start,
        };

        if (session.state === 'loading') {
          session.openingPieces.push(piece);
        } else {
          host.backend.emit('stream:fragment-loaded', piece);
        }
      }

      this._parts.recovery.loaded();
      this._parts.outage.clearRecovering();
      this._parts.outage.resetRetries();

      if (this._parts.outage.isEscalated) {
        this._parts.outage.isEscalated = false;
        session.isStopped = false;
        session.hadError = false;
        session.state = 'ready';

        // The switch that was open gave up with the network, and nothing else ends it.
        if (session.switching) {
          this._parts.source.finishSwitch(session.switching);
        }
      }
    });
  }

  /** hls.js drops every level it has no decoder for, so the levels it read are asked about. */
  async refusePlaylist(hls: HlsInstance): Promise<void> {
    const { host, session, variants } = this._parts;

    await variants.ask(session.parsedLevels);

    if (host.hls() !== hls) return;

    const levels = variants.answered(session.parsedLevels);

    if (!session.offered) {
      refusedLevels(levels).forEach((refused) => {
        host.backend.emit('source:refused', refused);
      });
    }

    const missing = levels.some(({ videoCodec }) => videoCodec)
      ? 'video_codec_missing'
      : 'sound_codec_missing';

    const first = levels[0];
    const reason = explanationOf(first?.answer.verdicts ?? {})?.verdict.reason ?? missing;
    const rawCodec = reason.startsWith('sound_')
      ? first?.soundCodecs.join(',')
      : first?.videoCodec;

    this.escalate('core:media/codec-unsupported', 'No level has a codec that plays here.', {
      reason,
      ...(rawCodec
        ? { rawCodec }
        : {}),
    });
  }
}
