// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

export interface PaneWatchOptions {
  element: () => HTMLVideoElement;
  /** Runs once per burst of size changes, after the burst has collapsed. */
  onReapply: () => void;
}

/** Watches the media element's box so the pane ceiling follows the layout. */
export class PaneWatch {
  /**
   * Observer on the media element, so the ceiling follows a window drag, a
   * fullscreen toggle and an orientation change. The facade's own observer
   * feeds the `videoRect` event on `NMVideoPlayer` and the backend holds no
   * reference to the facade, so the size signal is re-derived here.
   */
  private _paneObserver: ResizeObserver | undefined;
  /**
   * Pending coalesced re-apply. A drag fires the observer on every frame and
   * every `autoLevelCapping` write is a decision ABR has to react to, so the
   * burst collapses into one apply.
   */
  private _paneReapplyTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly _options: PaneWatchOptions) {}

  /**
   * Watch the media element's box so the pane ceiling follows the layout.
   *
   * The element rather than the container: `object-fit` letterboxing means the
   * container can be wider than the picture, and the picture is what a
   * rendition has to cover. A video without a size of its own fills the box
   * around it, so that one is watched too.
   */
  wire(): void {
    if (typeof ResizeObserver === 'undefined') return;

    const element = this._options.element();
    const observer = new ResizeObserver(() => {
      this._schedulePaneReapply();
    });

    observer.observe(element);

    if (element.parentElement) {
      observer.observe(element.parentElement);
    }

    this._paneObserver = observer;
  }

  /** Disconnect the pane observer and drop a pending re-apply. Called from `dispose()`. */
  teardown(): void {
    if (this._paneReapplyTimer !== undefined) {
      clearTimeout(this._paneReapplyTimer);
      this._paneReapplyTimer = undefined;
    }

    this._paneObserver?.disconnect();
    this._paneObserver = undefined;
  }

  private _schedulePaneReapply(): void {
    if (this._paneReapplyTimer !== undefined) return;

    this._paneReapplyTimer = setTimeout(() => {
      this._paneReapplyTimer = undefined;
      this._options.onReapply();
    }, 0);
  }
}
