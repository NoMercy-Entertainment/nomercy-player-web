// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Feedback mixin — loading/buffering spinner, toast messages, error lines.
 *
 * Owns: wireFeedback, wireAudioNotice, showFeedback, showMessage, hideMessage, renderMessage.
 *
 * The `messageEl` and `messageTimer` fields live on the plugin class
 * (DesktopUiPlugin). This mixin reads and writes them via DesktopUiInternals.
 */

import type { BaseEventMap, PlayerErrorEvent } from '@nomercy-entertainment/nomercy-player-core';
import type { DesktopUiInternals } from '../internals';

import { audioTrackLabel, subtitleTrackLabel } from '../data/language-names';
import { resolveUiLanguage } from '../helpers/menus';

const NOTICE_MS = 1200;

/** Only legacy senders omit the origin of a sound change. */
const TRACK_SETTLE_MS = 3000;

export const feedbackMethods = {
  wireFeedback(this: DesktopUiInternals): void {
    // `busy` on the plugin's own center wrapper, never the container's
    // `buffering`: the container's playback-state classes are core's rules
    // table, and a phase swap there wipes anything this plugin writes into
    // the group. styles.css shows the spinner for either.
    const showBuffer = (textKey: string): void => {
      this.centerWrap.classList.add('busy');
      this.showFeedback(this.t(textKey));
    };

    const clearFeedback = (): void => {
      this.centerWrap.classList.remove('busy');
      this.showFeedback(null);
    };

    // Initial load — only true if the player actually has something queued.
    // A player can now legitimately mount with nothing queued (a disc-menu
    // idle state, playSegment's menu window) — assuming a load is always
    // underway at mount left "Loading…" stuck on screen forever for that
    // case, since no `item`/`canplay`/`waiting` event was ever coming to
    // clear it.
    if (this.player.queueLength() > 0) {
      showBuffer('message.loading');
    }

    this.on('waiting', () =>
      showBuffer('message.buffering'));

    this.on('stalled', () =>
      showBuffer('message.buffering'));

    this.on('item', () =>
      showBuffer('message.loading'));

    // A load ends at `canplay`, which arrives whether or not anybody pressed
    // play — `playing` and `time` do not. Same signal core drops `buffering`
    // on, so both layers end the load at the same instant.
    this.on('canplay', clearFeedback);
    this.on('pause', clearFeedback);
    this.on('ended', clearFeedback);
    this.on('stop', clearFeedback);
    this.on('playing', clearFeedback);
    this.on('time', clearFeedback);

    const showError = ({ error }: PlayerErrorEvent): void => {
      this.centerWrap.classList.remove('busy');

      // The source already told the viewer why (a Twitch channel that is
      // offline), and the generic line would replace that message.
      if (error.context?.['announced'] === true) return;

      this.hideMessage();
      this.showFeedback(this.player.errorText(error) || this.t('message.error'));
    };

    this.on('error', showError);

    this.on('display-message', (data) => {
      const payload = data as { text?: string; ms?: number } | undefined;

      if (payload?.text) {
        this.showMessage(payload.text, payload.ms);
      }
    });

    this.on('remove-message', () =>
      this.hideMessage());
  },

  /** Names the audio language on a viewer's switch, not on the player's own pick for a new item. */
  wireAudioNotice(this: DesktopUiInternals): void {
    const state = this.player.playState();
    let settledAt = state === 'playing' || state === 'paused'
      ? 0
      : Number.POSITIVE_INFINITY;

    this.on('item', () => {
      settledAt = Number.POSITIVE_INFINITY;
    });

    this.on('playing', () => {
      settledAt = Math.min(settledAt, Date.now() + TRACK_SETTLE_MS);
    });

    this.on('audioTrack', ({ id, origin }: BaseEventMap['audioTrack']) => {
      if (id === null || origin === 'automatic') return;

      if (!origin && Date.now() < settledAt) return;

      const track = this.player.audioTracks()[id];

      if (!track) return;

      const label = audioTrackLabel(track, id, resolveUiLanguage(this.player));

      this.showMessage(`${this.t('menu.audio')}: ${label}`, NOTICE_MS);
    });

    this.on('subtitle', ({ track, origin, itemChange }: BaseEventMap['subtitle']) => {
      if (itemChange || origin !== 'manual') return;

      const selected = track === null
        ? undefined
        : this.player.subtitles()[track];

      if (track !== null && !selected) return;

      const label = selected
        ? subtitleTrackLabel(selected, resolveUiLanguage(this.player), (key) =>
            this.player.t(key), selected.label)
        : this.t('menu.off');

      this.showMessage(`${this.t('menu.subtitles')}: ${label}`, NOTICE_MS);
    });
  },

  showFeedback(this: DesktopUiInternals, text: string | null): void {
    this.feedbackText = text;
    this.renderMessage();
  },

  showMessage(this: DesktopUiInternals, text: string, ms?: number): void {
    this.noticeText = text;
    this.renderMessage();

    if (this.messageTimer !== null) {
      clearTimeout(this.messageTimer);
      this.messageTimer = null;
    }

    if (typeof ms === 'number' && ms > 0) {
      /* this.timeout wraps the plugin scheduler; field typed as ReturnType<typeof setTimeout> for clearTimeout compatibility */
      this.messageTimer = this.timeout(() => {
        this.messageTimer = null;
        this.hideMessage();
      }, ms) as unknown as ReturnType<typeof setTimeout>;
    }
  },

  hideMessage(this: DesktopUiInternals): void {
    this.noticeText = null;
    this.renderMessage();
  },

  /** A notice stays on top of the player's own report, which shows again when the notice ends. */
  renderMessage(this: DesktopUiInternals): void {
    const text = this.noticeText ?? this.feedbackText;

    if (text === null) {
      this.messageEl?.classList.remove('visible');

      return;
    }

    if (!this.messageEl) {
      const el = document.createElement('div');

      el.className = 'player-message';
      this.player.container.appendChild(el);
      this.messageEl = el;
    }

    this.messageEl.textContent = text;
    this.messageEl.classList.toggle('notice', this.noticeText !== null);
    this.messageEl.classList.add('visible');
  },
} as const;
