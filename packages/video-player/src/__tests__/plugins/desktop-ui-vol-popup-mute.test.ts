// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Tests for the in-popup mute button inside the vertical volume slider.
 *
 * Covers:
 *   - Button is present inside `.volume-slider-vertical` after plugin mounts.
 *   - Clicking the popup mute button calls `player.toggleMute`.
 *   - Click does NOT propagate to the document (popup stays open).
 *   - `'mute'` event updates the popup button icon (speaker ↔ muted).
 *   - In horizontal mode, no popup mute button is reachable from an open popup.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NMVideoPlayer } from '../../index';
import { desktopUiPlugin } from '../../plugins/desktop-ui';
import { KeyHandlerPlugin } from '../../plugins/key-handler';

// ── ResizeObserver stub ───────────────────────────────────────────────────────

type ResizeCallback = (entries: Array<{ contentRect: { width: number } }>) => void;

const MockResizeObserver = vi.fn(function (this: unknown, _cb: ResizeCallback) {
  return {
    observe: vi.fn(),
    disconnect: vi.fn(),
    unobserve: vi.fn(),
  };
});

// ── Helpers ───────────────────────────────────────────────────────────────────

const CONTAINER_ID = 'vol-popup-mute-test';

function setup(opts?: Record<string, unknown>): NMVideoPlayer {
  const player = new NMVideoPlayer(CONTAINER_ID).setup({});

  player.addPlugin(desktopUiPlugin, opts);

  return player;
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('DesktopUiPlugin — vertical popup mute button', () => {
  beforeEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();

    const div = document.createElement('div');

    div.id = CONTAINER_ID;
    div.className = 'nomercyplayer';
    document.body.appendChild(div);

    (globalThis as unknown as Record<string, unknown>)['ResizeObserver'] = MockResizeObserver;
  });

  afterEach(() => {
    (NMVideoPlayer as unknown as { _resetRegistry: () => void })._resetRegistry();
    document.body.innerHTML = '';
    delete (globalThis as unknown as Record<string, unknown>)['ResizeObserver'];
  });

  // ── Presence ──────────────────────────────────────────────────────────────

  describe('popup mute button presence', () => {
    it('renders a .vol-popup-mute button inside .volume-slider-vertical', async () => {
      const player = setup({ volumeSlider: 'vertical' });

      await player.ready();

      const popup = document.querySelector('.volume-slider-vertical');

      expect(popup).not.toBeNull();

      const muteBtn = popup!.querySelector('.vol-popup-mute');

      expect(muteBtn).not.toBeNull();
    });

    it('is present in auto mode (always constructed, shown when popup opens)', async () => {
      const player = setup({ volumeSlider: 'auto' });

      await player.ready();

      const popup = document.querySelector('.volume-slider-vertical');

      expect(popup).not.toBeNull();

      const muteBtn = popup!.querySelector('.vol-popup-mute');

      expect(muteBtn).not.toBeNull();
    });
  });

  // ── Click behaviour ───────────────────────────────────────────────────────

  describe('popup mute button click', () => {
    it('calls player.toggleMute when clicked', async () => {
      const player = setup({ volumeSlider: 'vertical' });

      await player.ready();

      const toggleMuteSpy = vi.spyOn(player, 'toggleMute');
      const muteBtn = document.querySelector<HTMLButtonElement>('.vol-popup-mute');

      expect(muteBtn).not.toBeNull();

      muteBtn!.click();

      expect(toggleMuteSpy).toHaveBeenCalledOnce();
    });

    it('stops click propagation so the popup does not close', async () => {
      const player = setup({ volumeSlider: 'vertical' });

      await player.ready();

      // Open the popup via the volume button.
      const volBtn = document.querySelector<HTMLButtonElement>('#volume');

      volBtn?.click();

      const popup = document.querySelector('.volume-slider-vertical')!;

      expect(popup.classList.contains('volume-slider-vertical-open')).toBe(true);

      // Simulate a click on the in-popup mute button.
      // If propagation is NOT stopped, the document listener closes the popup.
      const muteBtn = popup.querySelector<HTMLButtonElement>('.vol-popup-mute')!;

      muteBtn.click();

      // Popup must still be open — the click was contained.
      expect(popup.classList.contains('volume-slider-vertical-open')).toBe(true);
    });
  });

  // ── Icon sync via mute event ──────────────────────────────────────────────

  describe('icon sync on mute event', () => {
    it('names the action on both buttons and updates the open tooltip', async () => {
      const player = setup({ volumeSlider: 'vertical' });

      player.addPlugin(KeyHandlerPlugin);
      await player.ready();

      const button = document.querySelector('#volume');
      const popup = document.querySelector('.vol-popup-mute');
      const slider = document.querySelector<HTMLInputElement>('#volume-slider');

      const missingControls = !button || !popup || !slider;

      if (missingControls)
        throw new Error('Missing volume controls');

      const labels = () => [
        button.getAttribute('aria-label'),
        popup.getAttribute('aria-label'),
        popup.getAttribute('title'),
        button.querySelector('.tooltip-visible')?.textContent,
      ];

      button.dispatchEvent(new MouseEvent('mouseenter'));
      await vi.waitUntil(() => button.querySelector('.tooltip-visible'));
      const mute = ['Mute', 'Mute', 'Mute', 'Mute'];
      const unmute = ['Unmute', 'Unmute', 'Unmute', 'Unmute'];

      expect(labels()).toEqual(mute);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true }));
      await vi.waitFor(() => expect(labels()).toEqual(unmute));
      slider.value = '45';
      slider.dispatchEvent(new Event('input'));
      await vi.waitFor(() => expect(labels()).toEqual(mute));
      await player.mute();
      expect(labels()).toEqual(unmute);
    });

    it('keeps an app override of the mute key only for the mute action', async () => {
      const player = setup();

      await player.ready();
      player.addTranslations({ en: { 'plugin.desktop-ui.tooltip.mute': 'Silence' } });
      await player.mute();
      const button = document.querySelector('#volume');

      expect(button?.getAttribute('aria-label')).toBe('Unmute');
      await player.unmute();
      expect(button?.getAttribute('aria-label')).toBe('Silence');
    });

    it('icon SVG changes when mute event fires (muted → unmuted)', async () => {
      const player = setup({ volumeSlider: 'vertical' });

      await player.ready();

      const muteBtn = document.querySelector<HTMLButtonElement>('.vol-popup-mute')!;

      player.emit('mute', { muted: true });
      const mutedHtml = muteBtn.querySelector('.btn-icon')?.innerHTML ?? '';

      player.emit('mute', { muted: false });
      const unmutedHtml = muteBtn.querySelector('.btn-icon')?.innerHTML ?? '';

      expect(mutedHtml).not.toBe(unmutedHtml);
    });
  });
});
