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
    if (this.player.options?.disableControls)
      return false;

    return ['key-handler', 'tv-key-handler'].some((id) =>
      this.player.getPluginById<{ enabled: () => boolean }>(id)?.enabled() === true);
  },

  showShortcuts(this: DesktopUiInternals): void {
    if (!this.hasKeyHandler() || !this.shortcutsOverlay) return;

    const step = arrowStep(this.player);

    refreshSeekLabels(this.shortcutsOverlay, this.t.bind(this), step);
    this._shortcutsVisible = true;
    this.shortcutsOverlay.classList.add('keybinds-dialog-visible');
  },

  hideShortcuts(this: DesktopUiInternals): void {
    this._shortcutsVisible = false;
    this.shortcutsOverlay?.classList.remove('keybinds-dialog-visible');
  },
} as const;
