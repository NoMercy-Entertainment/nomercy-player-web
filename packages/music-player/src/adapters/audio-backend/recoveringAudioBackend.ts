// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type {
  FaultRecoveryOptions,
  HlsLoaderConfig,
  PlayerError,
  ReasonCode,
} from '@nomercy-entertainment/nomercy-player-core';
import type Hls from 'hls.js';
import type { AudioBackendKind, BackendEventPayload, BackendState } from './IAudioBackend';
import {
  appendAuthTokenParam,
  attachHlsOrFallback,
  createAuthorizationXhrSetup,
  DecodeRestart,
  destroyHlsInstance,
  hlsErrorCode,
  HlsFaultRecovery,
  isHls,
  MediaElementBackend,
  reasonOfStatus,
  StreamError,
  supportsNativeHls,
  untilAborted,
} from '@nomercy-entertainment/nomercy-player-core';

export abstract class RecoveringAudioBackend
  extends MediaElementBackend<HTMLAudioElement, BackendEventPayload> {
  abstract readonly kind: AudioBackendKind;
  protected currentState: BackendState = 'idle';
  private readonly restart = new DecodeRestart();
  private url = '';
  private pending: ((error: Error | MediaError) => void) | undefined;
  private active: Hls | undefined;
  private stopped = false;
  private restarting = false;
  private readonly faults = new HlsFaultRecovery({
    element: () => this.element,
    hls: () => this.active,
    url: () => this.url,
    isLoading: () => Boolean(this.pending) || this.restarting,
    backendId: () => this.kind,
    isGrowing: () => this.active?.latestLevelDetails?.live === true,
    openAgain: () => this.reopen(),
    hold: () => this.element.pause(),
    warn: (error) => this.emit('warning', { error }),
    escalate: (code, reason, message) => this.fail(code, reason, message),
  });

  setFaultRecovery(options: FaultRecoveryOptions): void {
    this.faults.configure(options);
  }

  protected releaseSource(): void {
    this.abortLoad();
    this.pending = undefined;
    this.active = undefined;
    this.stopped = false;
    this.restarting = false;
    this.faults.forget();
    this.restart.forget();
  }

  protected async loadPrimary(
    url: string,
    preload: HTMLMediaElement['preload'],
    config: HlsLoaderConfig,
    prepare?: () => void,
  ): Promise<void> {
    this.releaseSource();
    const signal = this.loadSignal();

    this.url = url;
    this.element.preload = preload;
    this.currentState = 'loading';

    this.emit('backend:loading', {
      url,
      kind: this.kind,
    });

    if (this.hlsInstance) {
      destroyHlsInstance(this.hlsInstance);
      this.hlsInstance = undefined;
    }

    prepare?.();
    const useLibrary = isHls(url) && !supportsNativeHls(this.element);
    const header = this._authHeaderProvider?.(url);
    const library = useLibrary
      ? await import('hls.js')
      : undefined;

    if (signal.aborted) return;

    const opening = this.open(library?.default, config, header, signal);

    await untilAborted(opening, signal);

    if (signal.aborted) return;

    this.announceReady();
  }

  private announceReady(): void {
    this.currentState = 'ready';

    this.emit('backend:loaded', {
      url: this.url,
      kind: this.kind,
      duration: Number.isFinite(this.element.duration)
        ? this.element.duration
        : 0,
    });
  }

  private open(
    library: typeof Hls | undefined,
    config: HlsLoaderConfig,
    header: string | undefined,
    signal: AbortSignal,
  ): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.pending = reject;
      this.watchElement(signal);

      this.element.addEventListener('loadedmetadata', () => {
        this.pending = undefined;
        resolve();
      }, {
        once: true,
        signal,
      });

      if (library) {
        this.hlsInstance = attachHlsOrFallback(library, this.element, this.url, header, {
          ...config,
          xhrSetup: this.requestSetup(),
        });

        this.watchStream(library);
      } else {
        this.element.src = appendAuthTokenParam(this.url, header);
        this.element.load();
      }

      if (!this.stopped && this.element.preload !== 'none') {
        this.faults.watch();
      }
    });
  }

  private requestSetup(): (request: XMLHttpRequest, url: string) => void {
    const authorize = createAuthorizationXhrSetup(this._authHeaderProvider);

    return (request, url) => {
      authorize(request, url);
      this.faults.track(request);
    };
  }

  protected adoptSource(url: string, library: typeof Hls | undefined): void {
    this.releaseSource();
    this.url = url;
    this.watchElement(this.loadSignal());

    if (library) {
      this.watchStream(library);
    }

    if (!this.element.paused) {
      this.playing();
    }
  }

  private watchElement(signal: AbortSignal): void {
    const element = this.element;

    element.addEventListener('play', this.playing, { signal });

    element.addEventListener('pause', () => {
      if (!element.error) {
        this.restart.wantPlay(false);
      }
    }, { signal });

    element.addEventListener('timeupdate', () => {
      this.restart.played(element.currentTime);
    }, { signal });

    element.addEventListener('error', this.elementFailed, { signal });
  }

  private readonly playing = (): void => {
    if (this.stopped) return;

    this.restart.wantPlay(true);
    this.faults.watch();
  };

  private readonly elementFailed = (): void => {
    if (this.stopped) return;

    const error = this.element.error;

    if (this.pending) {
      this.rejectLoad(error ?? new Error('audio element load error'));

      return;
    }

    if (!error) return;

    if (error.code === error.MEDIA_ERR_DECODE) {
      this.reopen();
    } else if (error.code === error.MEDIA_ERR_NETWORK) {
      this.fail('core:network/stalled', 'network_unreachable', error.message);
    }
  };

  private watchStream(library: typeof Hls): void {
    const stream = this.hlsInstance;

    if (!(stream instanceof library)) return;

    if (!library.Events || !stream.on) return;

    this.active = stream;
    const { Events } = library;

    stream.on(Events.ERROR, (_event, failure) => {
      if (this.active !== stream || this.stopped) return;

      const status = failure.response?.code ?? 0;

      if (status !== 403 && this.faults.takes(failure)) return;

      if (!failure.fatal) return;

      if (failure.type === library.ErrorTypes.MEDIA_ERROR && !this.pending) {
        this.reopen();

        return;
      }

      const reason = reasonOfStatus(status);

      this.fail(hlsErrorCode(failure.details, reason, status), reason, failure.details);
    });

    this.watchPieces(stream, Events);
  }

  private watchPieces(stream: Hls, events: typeof Hls.Events): void {
    stream.on(events.FRAG_LOADED, () => {
      if (this.active === stream && !this.stopped) {
        this.faults.loaded();
      }
    });

    stream.on(events.LEVEL_LOADED, (_event, data) => {
      if (this.active === stream) {
        this.faults.listed(data.details.fragments);
      }
    });

    stream.on(events.FRAG_BUFFERED, (_event, data) => {
      if (this.active === stream && !this.stopped) {
        this.faults.placed(data.frag);
      }
    });

    stream.on(events.FRAG_CHANGED, (_event, data) => {
      if (this.active === stream && !this.stopped) {
        this.faults.entered(data.frag);
      }
    });
  }

  private reopen(): void {
    const place = this.restart.placeOf(this.element.currentTime);

    if (this.restart.isSamePlace(place)) {
      this.fail('core:media/decode-fatal-all', 'measured_decode_error', 'Playback could not resume.');

      return;
    }

    this.restart.expect(place);
    const restart = this.restart.take();

    if (!restart) return;

    const signal = this.loadSignal();

    this.element.addEventListener('loadedmetadata', () => {
      if (this.stopped) return;

      this.restarting = false;
      this.element.currentTime = restart.seconds;

      if (restart.isPlayWanted && this.restart.isPlayWanted) {
        void this.play().catch((error: Error) => {
          if (!signal.aborted) {
            this.fail('core:media/decode-fatal-all', 'measured_decode_error', error.message);
          }
        });
      }
    }, {
      once: true,
      signal,
    });

    this.restarting = true;

    if (this.active) {
      this.active.recoverMediaError();
    } else {
      this.element.load();
    }

    this.faults.watch();
  }

  private fail(code: string, reason: ReasonCode, message: string): void {
    this.stopSource(new StreamError({
      code: hlsErrorCode(code, reason),
      reason,
      message,
      severity: 'error',
      scope: {
        kind: 'backend',
        id: this.kind,
      },
    }));
  }

  private rejectLoad(error: Error | MediaError): void {
    const reject = this.pending;

    this.pending = undefined;
    this.stopped = true;
    this.faults.forget();
    this.currentState = 'error';
    reject?.(error);
  }

  stopSource(cause: PlayerError): void {
    if (this.stopped) return;

    this.stopped = true;
    this.active?.stopLoad();

    if (this.pending) {
      this.rejectLoad(cause);

      return;
    }

    this.faults.forget();
    const wasPlaying = this.restart.isPlayWanted;

    this.currentState = 'error';
    this.element.pause();

    this.emit('source:stopped', {
      cause,
      atSeconds: this.element.currentTime,
      wasPlaying,
    });
  }
}
