// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { BackendParts } from './backend-parts';
import { damagedPartOf } from '@nomercy-entertainment/nomercy-player-core';

export type ElementEventsParts = Pick<
  BackendParts,
  'host' |
  'session' |
  'restart' |
  'variants' |
  'recovery' |
  'plainFault' |
  'liveEdge' |
  'measure' |
  'media' |
  'source'
>;

/**
 * Wire video-specific DOM events onto the element, tracking each handler
 * in `this.domHandlers` (inherited from `MediaElementBackend`) so
 * `detachDomBridges()` removes them cleanly on dispose.
 *
 * Video adds `resize`, `emptied`, `loadeddata`, and error-code mapping
 * on top of the standard 13 events handled by `attachDomBridgesTo`.
 * Rather than calling the base helper (which would add state-mutation
 * handlers appropriate for the audio path), video wires its own full
 * event set here to keep the custom `ended`/`error` side-effects intact.
 */
export function wireElementEvents(parts: ElementEventsParts): void {
  const { host, session } = parts;
  const { backend } = host;

  const track = (event: keyof HTMLVideoElementEventMap, handler: EventListener): void => {
    host.element().addEventListener(event, handler);

    host.domHandlers().push({
      event,
      handler,
    });
  };

  track('loadstart', (event) =>
    backend.emit('loadstart', event));

  track('loadeddata', (event) =>
    backend.emit('loadeddata', event));

  track('canplay', (event) =>
    backend.emit('canplay', event));

  track('emptied', (event) =>
    backend.emit('emptied', event));

  track('play', (event) => {
    parts.restart.wantPlay(true);
    backend.emit('play', event);
  });

  track('playing', (event) =>
    backend.emit('playing', event));

  track('pause', (event) => {
    // With an error on the element it is the browser that paused, not the viewer.
    if (!host.element().error) {
      parts.restart.wantPlay(false);
    }

    backend.emit('pause', event);
  });

  track('timeupdate', (event) => {
    // Until seeked, the element can still report the position before the latest seek.
    if (host.element().seeking) return;

    if (session.state === 'loading') {
      session.timeWhileLoading = event;

      return;
    }

    parts.restart.played(host.element().currentTime);
    backend.emit('timeupdate', event);
  });

  track('durationchange', (event) => {
    if (session.state !== 'loading') {
      backend.emit('durationchange', event);
    }
  });

  track('waiting', (event) => {
    const stream = host.hls();

    if (stream?.autoLevelEnabled && stream.mainForwardBufferInfo?.len === 0) {
      stream.nextAutoLevel = parts.variants.allowedLevel(0, stream.levels, 0);
    }

    backend.emit('waiting', event);
  });

  track('stalled', (event) =>
    backend.emit('stalled', event));

  track('ratechange', (event) =>
    backend.emit('ratechange', event));

  let size: { width: number; height: number } | undefined;

  track('resize', (event) => {
    const { videoWidth: width, videoHeight: height } = host.element();

    if (size && size.width === width && size.height === height) return;

    size = {
      width,
      height,
    };

    backend.emit('resize', event);
  });

  track('encrypted', (event) => {
    parts.plainFault.encrypted();
    // `MediaKeyMessageEvent` widens to `Event` for the channel —
    // EME consumers cast at the listener if they need the keys.
    backend.emit('encrypted', event);
  });

  track('ended', (event) => {
    session.ended = true;
    backend.emit('ended', event);
  });

  track('playing', () => {
    session.hasPlayed = true;
    parts.measure.sampler.start();
  });

  track('play', () => {
    parts.source.takeUpAgain();
    parts.recovery.watch();
  });

  track('pause', () =>
    parts.measure.sampler.stop());

  track('seeking', () => {
    if (parts.liveEdge.aligningStart) {
      parts.liveEdge.aligningStart = false;
      host.hls()?.resumeBuffering?.();
    }

    parts.measure.sampler.restart();

    if (parts.source.takeUpAgain() && !host.element().paused) {
      parts.recovery.watch();
    }
  });

  track('emptied', () =>
    parts.measure.sampler.restart());

  track('error', (event) => {
    const mediaErr = host.element().error;
    const isLoading = session.state === 'loading';

    // hls.js hears of a broken decoder only when it appends again, which may be never.
    if (host.hls() && !isLoading && mediaErr && mediaErr.code >= 3) {
      parts.media.onMediaError('mediaElementError');

      return;
    }

    // A plain file that stops decoding is looked at first: it says why, and it may well go on.
    if (!host.hls() && mediaErr?.code === 3 && session.isOpen) {
      session.decodeEvent = event;
      void parts.plainFault.decodeFailed(mediaErr.message ?? '');

      return;
    }

    // A decode error while loading ends the load; an open source was looked at above.
    if (!host.hls() && mediaErr?.code === 3) {
      const part = damagedPartOf(mediaErr.message ?? '');

      parts.source.fail({
        reason: 'measured_decode_error',
        atSeconds: host.element().currentTime,
        ...(part
          ? { part }
          : {}),
      });
    }

    if (!host.hls() && mediaErr && !isLoading) {
      parts.source.stop(mediaErr);
    }

    session.hadError = true;
    session.state = 'error';

    if (mediaErr !== null) {
      const code = mediaErr.code;
      // Map MediaError.code → v2 typed error code.
      //   1 MEDIA_ERR_ABORTED   → media/aborted
      //   2 MEDIA_ERR_NETWORK   → media/network
      //   3 MEDIA_ERR_DECODE    → media/decode-fatal-variant (try next rendition)
      //   4 MEDIA_ERR_SRC_NOT_SUPPORTED → media/decode-fatal-all
      let v2Code: string;

      switch (code) {
        case 1:
          v2Code = 'media/aborted';
          break;
        case 2:
          v2Code = 'media/network';
          break;
        case 3:
          v2Code = 'media/decode-fatal-variant';
          break;
        default:
          v2Code = 'media/decode-fatal-all';
          break;
      }

      (event as Event & { mediaErrorCode?: number; v2ErrorCode?: string }).mediaErrorCode = code;
      (event as Event & { mediaErrorCode?: number; v2ErrorCode?: string }).v2ErrorCode = v2Code;
    }

    backend.emit('error', event);
  });
}
