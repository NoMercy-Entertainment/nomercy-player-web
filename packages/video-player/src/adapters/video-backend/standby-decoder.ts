// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/** How far from the prerolled position a seek may land and still use the standby frame. */
export const STANDBY_TOLERANCE_SECONDS = 1;

/** The part of an hls.js instance the standby drives. */
export interface StandbyHls {
  loadSource(url: string): void;
  attachMedia(el: HTMLVideoElement): void;
  on(event: string, fn: (event: string, data: any) => void): void;
  destroy(): void;
}

export interface StandbyDecoderOptions<H extends StandbyHls> {
  /** The hls.js event name that carries a fatal or non-fatal error. */
  errorEvent: string;
  createElement(): HTMLVideoElement;
  route?(element: HTMLVideoElement): Promise<void>;
  createHls(startPosition: number): H;
}

export interface StandbyHandOver<H extends StandbyHls> {
  element: HTMLVideoElement;
  hls: H;
}

/**
 * A hidden second `<video>` with its own hls.js, started at the target so its
 * first frame is decoded before the viewer seeks there (KMP `prerollAt`).
 */
export class StandbyDecoder<H extends StandbyHls> {
  private _element: HTMLVideoElement | undefined;
  private _hls: H | undefined;
  private _target = 0;
  private _url: string | undefined;
  private _ready = false;
  private _abandon: (() => void) | undefined;

  constructor(private readonly _options: StandbyDecoderOptions<H>) {}

  get element(): HTMLVideoElement | undefined {
    return this._element;
  }

  /** Resolves once the first frame at `at` is decoded, or when the standby gave up. */
  async prepare(url: string, at: number): Promise<void> {
    if (this._url === url && Math.abs(this._target - at) <= STANDBY_TOLERANCE_SECONDS && this._element) {
      return;
    }

    this.dispose();

    const element = this._options.createElement();
    const hls = this._options.createHls(at);

    this._element = element;
    this._hls = hls;
    this._url = url;
    this._target = at;

    try {
      if (this._options.route) {
        await this._options.route(element);
      }
    } catch (cause) {
      if (this._element === element) {
        this.dispose();
      }

      throw cause;
    }

    if (this._element !== element) return;

    const decoded = new Promise<void>((resolve) => {
      this._abandon = resolve;

      element.addEventListener('loadeddata', () => {
        this._ready = this._element === element;
        resolve();
      }, { once: true });

      hls.on(this._options.errorEvent, (_event, data) => {
        if (!data?.fatal) return;

        if (this._element === element) {
          this.dispose();
        }

        resolve();
      });
    });

    hls.loadSource(url);
    hls.attachMedia(element);
    await decoded;
  }

  /** `true` when the standby holds the first frame within the tolerance of `at` for `url`. */
  isReady(url: string | undefined, at: number): boolean {
    return this._ready &&
      this._url === url &&
      Math.abs(this._target - at) <= STANDBY_TOLERANCE_SECONDS;
  }

  /** Hand the decoder over to the caller, which then owns and destroys both. */
  take(): StandbyHandOver<H> | undefined {
    if (!this._ready || !this._element || !this._hls)
      return undefined;

    const handOver = {
      element: this._element,
      hls: this._hls,
    };

    this._element = undefined;
    this._hls = undefined;
    this._url = undefined;
    this._ready = false;

    return handOver;
  }

  dispose(): void {
    const element = this._element;

    this._abandon?.();
    this._abandon = undefined;
    this._element = undefined;
    this._ready = false;
    this._url = undefined;

    try { this._hls?.destroy(); } catch { /* the standby is being dropped anyway */ }

    this._hls = undefined;

    if (element) {
      element.pause();
      element.removeAttribute('src');
      element.remove();
    }
  }
}
