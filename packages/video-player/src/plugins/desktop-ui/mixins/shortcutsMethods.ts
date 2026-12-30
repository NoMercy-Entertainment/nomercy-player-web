// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Keyboard-shortcuts overlay mixin — show/hide/toggle the `?`-keybinds dialog.
 *
 * Owns: toggleShortcuts, showShortcuts, hideShortcuts, hasKeyHandler.
 *
 * The overlay DOM node (`shortcutsOverlay`) and visibility flag
 * (`_shortcutsVisible`) live on the plugin class.
 */

import type { KeyHandlerPlugin } from '../../key-handler';
import type { TvKeyHandlerOptions } from '../../tv-key-handler';
import type { DesktopUiInternals } from '../internals';

import { refreshSeekLabels } from '../helpers/dom';

export function arrowStep(player: DesktopUiInternals['player']): number {
  const handler = player.getPluginById<{
    enabled(): boolean;
    options(): TvKeyHandlerOptions;
  }>('tv-key-handler');

  if (handler?.enabled())
    return handler.options().arrowSeekSeconds ?? player.seekStep();

  return player.seekStep();
}

type KeyHandler = Pick<KeyHandlerPlugin, 'enabled' | 'bindings'>;

function handlers(player: DesktopUiInternals['player']): KeyHandler[] {
  if (player.options?.disableControls)
    return [];

  const active: KeyHandler[] = [];

  for (const id of ['key-handler', 'tv-key-handler']) {
    const handler = player.getPluginById<KeyHandler>(id);

    if (handler?.enabled()) {
      active.push(handler);
    }
  }

  return active;
}

export const shortcutsMethods = {
  toggleShortcuts(this: DesktopUiInternals): void {
    if (this._shortcutsVisible) {
      this.hideShortcuts();
    } else {
      this.showShortcuts();
    }
  },

  /** By id: the key handler imports this plugin, so its classes cannot come in here. */
  hasKeyHandler(this: DesktopUiInternals): boolean {
    return handlers(this.player).length > 0;
  },

  showShortcuts(this: DesktopUiInternals): void {
    if (this._shortcutsVisible) return;

    const active = handlers(this.player);

    if (!active.length || !this.shortcutsOverlay) return;

    const step = arrowStep(this.player);
    const keys = active.flatMap((handler) => Array.from(handler.bindings().keys()));

    const video = this.player.videoElement;

    if (video && !video.paused && this.opts.pauseOnHelp !== false) {
      this._interruptedVideo = video;
      void this.player.pause();
    }

    this.shortcutsOverlay.openHelp(new Set(keys));
    refreshSeekLabels(this.shortcutsOverlay, this.t.bind(this), step);
    this._shortcutsVisible = true;
  },

  hideShortcuts(this: DesktopUiInternals): void {
    this._shortcutsVisible = false;
    this.shortcutsOverlay?.closeHelp();

    const interrupted = this._interruptedVideo;

    delete this._interruptedVideo;

    if (interrupted?.paused && interrupted === this.player.videoElement) {
      void this.player.play();
    }
  },
} as const;
