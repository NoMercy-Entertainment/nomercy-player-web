// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * DOM-construction and event-wiring mixin — builds the overlay DOM tree,
 * wires all button click/input/keyboard/pointer listeners, and applies the
 * initial player state to the freshly built UI.
 *
 * Owns: buildDom, wireTooltips, applyInitialState, wireKeybindHint,
 *       wireSliderBar, wireEvents.
 */

import type { BaseEventMap } from '@nomercy-entertainment/nomercy-player-core';
import type { VideoPlayerConfig } from '../../../types';
import type { BottomBarRefs, BottomRowRefs, CenterRefs } from '../helpers/dom';
import type { MenuControlRefs } from '../helpers/menuControl';
import type { TooltipButtonRefs } from '../helpers/tooltips';
import type { DesktopUiOptions } from '../index';

import type { DesktopUiInternals } from '../internals';

import { addClasses, browserPlatform } from '@nomercy-entertainment/nomercy-player-core';
import { canFloat } from '../../../player/display';
import { TheaterState, VolumeState } from '../../../types';

import { setActivity } from '../helpers/activity';
import {
  buildBottomBar,
  buildCenter,
  buildShortcutsOverlay,
  refreshSeekLabels,
} from '../helpers/dom';
import { makeMenuControlState } from '../helpers/menuControl';
import { buildMenuFrame, renderMainMenuActions } from '../helpers/menus';
import { formatSeconds } from '../helpers/progressBar';
import { wireVolumeSlider } from '../helpers/responsive';
import { wireTooltips } from '../helpers/tooltips';
import { buildTitleBar } from '../helpers/topBar';
import { wireScreenControls } from '../screenControls';
import { arrowStep } from './shortcutsMethods';
import { updateSlider } from './transportStateMethods';

const MAX_CARRY_MS = 750;
const SEEK_THRESHOLD_SECONDS = 1;
const MS_PER_SECOND = 1000;

function updatePicture(ui: DesktopUiInternals, started: boolean): void {
  const { container, videoElement: video } = ui.player;

  ui.pipBtn.disabled = ui.player.platform() === browserPlatform && !canFloat(video);

  if (video?.videoWidth && video.videoHeight) {
    container.style.setProperty('--video-ratio', `${video.videoWidth} / ${video.videoHeight}`);
  } else {
    container.style.removeProperty('--video-ratio');
  }

  const showPoster = !started && video?.poster && ui.player.live();

  container.classList.toggle('live-poster', Boolean(showPoster));

  if (showPoster) {
    container.style.setProperty('--live-poster', `url("${video.poster}")`);
  } else {
    container.style.removeProperty('--live-poster');
  }
}

function watchPicture(ui: DesktopUiInternals, container: HTMLElement): void {
  let started = ui.player.playState() === 'playing';
  const refresh = () => updatePicture(ui, started);

  function reset(): void {
    started = false;
    refresh();
  }

  function playing(): void {
    started = true;
    refresh();
  }

  const observer = new MutationObserver(refresh);

  observer.observe(container, {
    subtree: true,
    attributes: true,
    attributeFilter: ['disablepictureinpicture', 'poster'],
  });

  ui.lifecycle.addCleanup(() => {
    observer.disconnect();
    container.classList.remove('live-poster');
    container.style.removeProperty('--live-poster');
    container.style.removeProperty('--video-ratio');
  });

  ui.listen(container, 'loadedmetadata', refresh, { capture: true });
  ui.listen(container, 'emptied', refresh, { capture: true });
  ui.listen(container, 'resize', refresh, { capture: true });
  ui.listen(container, 'playing', playing, { capture: true });
  ui.on('beforeLoad', reset);
  ui.on('live', refresh);
  ui.on('mediaReady', refresh);
  refresh();
}

class Playhead {
  private shown = 0;
  private sample: { time: number; stamp: number } | undefined;
  private cancelFrame: (() => void) | undefined;

  constructor(private readonly ui: DesktopUiInternals) {}

  listen(): void {
    for (const event of ['item', 'pause', 'stop', 'ended', 'waiting', 'stalled']) {
      this.ui.on(event, this.reset);
    }

    this.ui.on('seek', this.seek);
    this.ui.on('time', this.report);
  }

  private readonly advance = (): void => {
    if (!this.sample || this.ui.player.playState() !== 'playing')
      return this.reset();

    const elapsed = performance.now() - this.sample.stamp;

    if (elapsed > MAX_CARRY_MS)
      return this.reset();

    const seconds = this.sample.time + elapsed * this.ui.player.playbackRate() / MS_PER_SECOND;
    const duration = this.ui.resolveDuration();

    if (duration > 0 && seconds > duration)
      return this.reset();

    this.shown = Math.max(this.shown, seconds);
    this.ui.applyTime(this.shown, true);
  };

  private readonly reset = (): void => {
    this.cancelFrame?.();
    this.cancelFrame = undefined;
    this.sample = undefined;
  };

  private readonly seek = ({ time, source }: BaseEventMap['seek']): void => {
    this.reset();
    this.ui.applyTime(time);

    if (source === 'user' || source === 'scrubber') {
      this.ui.bumpActivity();
    }
  };

  private readonly report = ({ time }: BaseEventMap['time']): void => {
    const drift = this.shown - time;
    const late = this.sample && drift > 0 && drift < SEEK_THRESHOLD_SECONDS;

    if (!late) {
      this.shown = time;
    }

    this.ui.applyTime(this.shown);

    if (this.ui.player.playState() !== 'playing')
      return this.reset();

    this.sample = {
      time,
      stamp: performance.now(),
    };

    this.cancelFrame ??= this.ui.frame(this.advance);
  };
}

export const domMethods = {
  buildDom(this: DesktopUiInternals): void {
    const root = this.mount('overlay');

    this.overlayRoot = root;
    addClasses(root, ['overlay']);

    this.topBarRefs = buildTitleBar(this.player, root, this.opts);
    this.topBarRefs.right.hidden = !!this.opts?.hideTitle;

    const centerRefs: CenterRefs = buildCenter(this.player, root);

    this.centerWrap = centerRefs.centerWrap;
    this.centerBtn = centerRefs.centerBtn;

    const bottomRefs: BottomBarRefs & BottomRowRefs = buildBottomBar(
      this.player,
      root,
      this.opts,
      this.listen.bind(this),
      this.t.bind(this),
    );

    this.bottomBar = bottomRefs.bottomBar;
    this.sliderRefs = bottomRefs.sliderRefs;
    this.playBtn = bottomRefs.playBtn;
    this.prevBtn = bottomRefs.prevBtn;
    this.nextBtn = bottomRefs.nextBtn;
    this.rewindBtn = bottomRefs.rewindBtn;
    this.forwardBtn = bottomRefs.forwardBtn;
    this.chapBackBtn = bottomRefs.chapBackBtn;
    this.chapFwdBtn = bottomRefs.chapFwdBtn;
    this.volBtn = bottomRefs.volBtn;
    this.volSlider = bottomRefs.volSlider;
    this.volSliderVertical = bottomRefs.volSliderVertical;
    this.volPopupMuteBtn = bottomRefs.volPopupMuteBtn;
    this.currentTimeEl = bottomRefs.currentTimeEl;
    this.remainingTimeEl = bottomRefs.remainingTimeEl;
    this.aspectRatioBtn = bottomRefs.aspectRatioBtn;
    this.theaterBtn = bottomRefs.theaterBtn;
    this.theaterConfigHidden = bottomRefs.theaterConfigHidden;
    this.pipBtn = bottomRefs.pipBtn;
    this.speedBtn = bottomRefs.speedBtn;
    this.subsBtn = bottomRefs.subsBtn;
    this.audioBtn = bottomRefs.audioBtn;
    this.qualityBtn = bottomRefs.qualityBtn;
    this.playlistBtn = bottomRefs.playlistBtn;
    this.settingsBtn = bottomRefs.settingsBtn;
    this.fsBtn = bottomRefs.fsBtn;

    wireVolumeSlider(
      this._responsiveState,
      this.opts,
      this.player.container,
      bottomRefs.volContainer,
      bottomRefs.volSliderVertical,
      bottomRefs.volVertInput,
      this.volBtn,
      this.volPopupMuteBtn,
      this.listen.bind(this),
      () => this.volSlider.valueAsNumber,
      (level: number) => { this.player.volume?.(level); },
      () => { this.player.toggleMute?.(); },
      (fn) => this.lifecycle.addCleanup(fn),
    );

    this.menus = buildMenuFrame(this.player, root, this.listen.bind(this), {
      closeMenu: () => this.closeAllMenus(),
      openSubMenu: (id) => this.openSubMenu(id),
      backToMain: () => this.openMainMenu(),
    }, this.opts?.settingsItems, this.opts?.settingsMenuActions);

    this._menuControlState = makeMenuControlState();

    this._menuControlRefs = {
      settingsBtn: this.settingsBtn,
      speedBtn: this.speedBtn,
      qualityBtn: this.qualityBtn,
      subsBtn: this.subsBtn,
      audioBtn: this.audioBtn,
      playlistBtn: this.playlistBtn,
      aspectRatioBtn: this.aspectRatioBtn,
    } satisfies MenuControlRefs;

    this.shortcutsOverlay = buildShortcutsOverlay(
      root,
      this.listen.bind(this),
      this.t.bind(this),
      () => this.hideShortcuts(),
      arrowStep(this.player),
    );
  },

  wireTooltips(this: DesktopUiInternals): void {
    const refs: TooltipButtonRefs = {
      playBtn: this.playBtn,
      rewindBtn: this.rewindBtn,
      forwardBtn: this.forwardBtn,
      volBtn: this.volBtn,
      aspectRatioBtn: this.aspectRatioBtn,
      theaterBtn: this.theaterBtn,
      pipBtn: this.pipBtn,
      speedBtn: this.speedBtn,
      subsBtn: this.subsBtn,
      audioBtn: this.audioBtn,
      qualityBtn: this.qualityBtn,
      playlistBtn: this.playlistBtn,
      settingsBtn: this.settingsBtn,
      fsBtn: this.fsBtn,
      prevBtn: this.prevBtn,
      nextBtn: this.nextBtn,
      chapBackBtn: this.chapBackBtn,
      chapFwdBtn: this.chapFwdBtn,
    };

    const refreshTooltips = wireTooltips(
      this.player,
      refs,
      this.sliderRefs,
      this.listen.bind(this),
      () => this._tooltipHoverToken,
      (token) => { this._tooltipHoverToken = token; },
      (fn, ms) => this.timeout(() => fn(), ms),
      this.t.bind(this),
      () => this.safeCurrentIndex(),
    );

    const refresh = (): void => {
      if (this.shortcutsOverlay) {
        refreshSeekLabels(this.shortcutsOverlay, this.t.bind(this), arrowStep(this.player));
      }

      refreshTooltips();
    };

    this.on('seekStep', refresh);
  },

  applyInitialState(this: DesktopUiInternals): void {
    this.setPlayingState(this.player.playState() === 'playing');
    this.applyMuted(this.player.volumeState() === VolumeState.MUTED);
    this.applyRate();
    this.applySubsIcon();
    this.applyAudioIcon();
    this.applyQualityIcon();
    this.applyAspectRatioIcon();
    this.applyPipIcon(this.player.pip() === 'on');
    const theaterActive = this.player.theater() === TheaterState.ON;

    this.applyTheaterIcon(theaterActive);
    const cur = this.player.item?.();

    if (cur) {
      this.handleCurrentChange(cur);
    }

    const dur = this.player.duration?.();

    this.applyDuration(dur);

    this.refreshCapabilityVisibility();
    this.applyStateVisibility();
  },

  wireKeybindHint(this: DesktopUiInternals): void {
    if (typeof sessionStorage === 'undefined') return;

    if (sessionStorage.getItem('nmplayer-keybinds-hint-shown')) return;

    this.once('play', () => {
      if (!this.hasKeyHandler()) return;

      this.player.emit('display-message', {
        text: this.t('shortcuts.hintToast'),
        ms: 12000,
      });

      sessionStorage.setItem('nmplayer-keybinds-hint-shown', '1');
    });
  },

  wireSliderBar(this: DesktopUiInternals): void {
    this.sliderRefs.sliderBar.style.touchAction = 'none';

    const startScrub = (): void => {
      if (this.isMouseDown) return;

      this.isMouseDown = true;

      const video = this.player.videoElement;

      if (video && !video.muted) {
        video.muted = true;

        this.restoreScrubAudio = () => {
          video.muted = false;
          this.restoreScrubAudio = undefined;
        };
      }

      this.isScrubbing = true;
      this._activityState.isScrubbing = true;
      this.sliderRefs.sliderBar.classList.add('slider-scrubbing');
    };

    this.listen(this.sliderRefs.sliderBar, 'mousedown', startScrub);
    this.listen(this.sliderRefs.sliderBar, 'touchstart', startScrub);

    const cancelScrub = (): void => {
      this.restoreScrubAudio?.();

      this.isMouseDown = false;
      this.isScrubbing = false;
      this._activityState.isScrubbing = false;
      this.sliderRefs.sliderBar.classList.remove('slider-scrubbing');
      this.sliderRefs.sliderBar.removeAttribute('aria-valuetext');
      this.sliderRefs.sliderPop.style.setProperty('--visibility', '0');
      this.sliderRefs.sliderHover.style.width = '0';
      this.updateChapterHover(0);
    };

    this.on('item', cancelScrub);
    this.listen(this.sliderRefs.sliderBar, 'touchcancel', cancelScrub);
    this.listen(window, 'blur', cancelScrub);

    const finalizeScrub = (event: Event): void => {
      if (!this.isMouseDown) return;

      cancelScrub();

      const liveWindow = this._isLive()
        ? this._liveWindow()
        : null;
      const duration = liveWindow
        ? liveWindow.end - liveWindow.start
        : this.resolveDuration();

      if (!Number.isFinite(duration) || duration <= 0) return;

      const scrub = this.getScrubTime(event);

      if (!Number.isFinite(scrub.scrubTimePlayer)) return;

      this.sliderRefs.sliderNipple.style.left = `${scrub.scrubTime}%`;
      void this.player.time?.(scrub.scrubTimePlayer);
      this.bumpActivity();
    };

    this.listen(document, 'mouseup', finalizeScrub);
    this.listen(this.bottomBar, 'click', finalizeScrub);
    this.listen(this.sliderRefs.sliderBar, 'touchend', finalizeScrub);

    const onMove = (event: Event): void => {
      const scrub = this.getScrubTime(event);

      this.sliderRefs.sliderPopText.textContent = formatSeconds(scrub.scrubTimePlayer);
      this.paintSpriteAt(scrub.scrubTimePlayer);

      const popOffsetPct = this.clampPopOffset(scrub.scrubTime);

      this.sliderRefs.sliderPop.style.left = `${popOffsetPct}%`;

      this.sliderRefs.sliderPop.style.setProperty('--visibility', '1');

      const chapters = this.player.chapters();

      if (chapters.length === 0) {
        this.sliderRefs.sliderHover.style.width = `${scrub.scrubTime}%`;
      } else {
        this.updateChapterHover(scrub.scrubTime);
      }

      this.sliderRefs.chapterText.textContent = this.findChapterTitle(scrub.scrubTimePlayer) ?? '';

      if (!this.isMouseDown) return;

      updateSlider(this.sliderRefs.sliderBar, scrub.scrubTime, scrub.scrubTimePlayer);
      this.sliderRefs.sliderNipple.style.left = `${scrub.scrubTime}%`;
    };

    this.listen(this.sliderRefs.sliderBar, 'mousemove', onMove);
    this.listen(this.sliderRefs.sliderBar, 'touchmove', onMove);

    this.listen(this.sliderRefs.sliderBar, 'mouseover', (event: Event) => {
      const scrub = this.getScrubTime(event);

      this.sliderRefs.sliderPopText.textContent = formatSeconds(scrub.scrubTimePlayer);
      this.paintSpriteAt(scrub.scrubTimePlayer);
      this.sliderRefs.chapterText.textContent = this.findChapterTitle(scrub.scrubTimePlayer) ?? '';
      this.sliderRefs.sliderPop.style.setProperty('--visibility', '1');
      this.sliderRefs.sliderPop.style.left = `${this.clampPopOffset(scrub.scrubTime)}%`;
    });

    this.listen(this.sliderRefs.sliderBar, 'mouseleave', () => {
      this.sliderRefs.sliderPop.style.setProperty('--visibility', '0');
      this.sliderRefs.sliderHover.style.width = '0';

      for (const ch of this.chapterRefs) {
        ch.hover.style.transform = 'scaleX(0)';
      }
    });
  },

  wireEvents(this: DesktopUiInternals): void {
    wireScreenControls(this);

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      // Comma-joined so one listener catches a change in either signal —
      // the CSS media-query-list comma is OR. `renderQualityPane` re-asks
      // `detectDisplayHdr` for the actual value on repaint; this listener
      // only needs to know THAT something changed.
      const hdrMql = window.matchMedia('(video-dynamic-range: high), (dynamic-range: high)');

      this.listen(hdrMql, 'change', () =>
        this.repaintQualityIfOpen());
    }

    const container = this.player.container;

    if (container) {
      const onVideoProgress = (event: Event): void => {
        if (event.target === this.player.videoElement) {
          this.applyTime(this.player.time());
        }
      };

      this.listen(container, 'progress', onVideoProgress, { capture: true });

      this.listen(container, 'mousemove', (event: Event) => {
        const me = event as MouseEvent;
        const dx = me.clientX - this._lastMouseX;
        const dy = me.clientY - this._lastMouseY;

        if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return;

        this._lastMouseX = me.clientX;
        this._lastMouseY = me.clientY;
        this.bumpActivity();
      });

      this.listen(container, 'mousedown', () =>
        this.bumpActivity());

      this.listen(container, 'pointerdown', () =>
        this.bumpActivity());

      const renewActivity = (): void => this.bumpActivity();

      this.listen(container, 'touchstart', renewActivity);
      this.listen(container, 'focusin', renewActivity);

      this.listen(container, 'keydown', (event: Event) => {
        this.bumpActivity();
        const ke = event as KeyboardEvent;

        // This listener sits on the container; KeyHandlerPlugin listens on
        // document by default. A real press starts inside the container and
        // bubbles, so both saw it: `?` toggled the overlay open here and
        // closed it again there, and the overlay never appeared. Stop the
        // event once this handler has consumed it. Every previous test
        // dispatched straight at document, which skipped this listener.
        if (this.opts?.kind === 'share' && ke.key === '?') return;

        if (ke.key === '?' && !ke.ctrlKey && !ke.metaKey && !ke.altKey) {
          ke.preventDefault();
          ke.stopPropagation();
          this.toggleShortcuts();
        } else if (ke.key === 'Escape' && this._menuControlState.menuOpen) {
          ke.preventDefault();
          ke.stopPropagation();
          this.closeAllMenus();
        } else if (ke.key === 'Escape' && this._shortcutsVisible) {
          ke.preventDefault();
          ke.stopPropagation();
          this.hideShortcuts();
        }
      });

      this.listen(container, 'mouseleave', () =>
        this.maybeHide());

      this.listen(container, 'click', (event: Event) => {
        this.bumpActivity();
        const target = event.target as HTMLElement;

        const usesTouchZones = this.player.getPluginById('touch-zones') !== undefined;
        const clickToPauseDisabled = this.opts?.disableClickToPause ||
          (this.player as { options?: VideoPlayerConfig }).options?.disableClickToPause;

        if (target === this.player.videoElement && !usesTouchZones && !clickToPauseDisabled) {
          void this.player.togglePlayback();
        }
      });

      this.listen(this.overlayRoot, 'click', (event: Event) => {
        if ((event.target as Node) === this.overlayRoot) {
          this.dismissOverlay();
        }
      });
    }

    for (const zone of [this.bottomBar, this.menus.frame]) {
      this.listen(zone, 'pointerenter', (event: Event) => {
        if ((event as PointerEvent).pointerType === 'mouse') {
          this._activityState.isControlsHovered = true;
          this.bumpActivity();
        }
      });

      this.listen(zone, 'pointerleave', (event: Event) => {
        if ((event as PointerEvent).pointerType === 'mouse') {
          this._activityState.isControlsHovered = false;
          this.bumpActivity();
        }
      });
    }

    this.on('plugin:desktop-ui:shortcuts-toggle', () =>
      this.toggleShortcuts());

    const refreshActivity = (): void => this.bumpActivity();

    this.on('castState', refreshActivity);
    this.on('playPending', this.setPlayingState.bind(this));

    this.on('play', () => {
      this.centerWrap.classList.add('dismissed');
      this.setPlayingState(true);
      this.bumpActivity();
    });

    this.on('pause', () => {
      this.setPlayingState(false);

      if (this._activityState.inactivityToken !== null) {
        clearTimeout(this._activityState.inactivityToken);
        this._activityState.inactivityToken = null;
      }

      setActivity(this._activityState, this.player, true);
    });

    const finish = (): void => {
      this.setPlayingState(false);
      const duration = this.resolveDuration();

      if (Number.isFinite(duration) && duration > 0) {
        this.applyTime(duration);
      }
    };

    this.on('ended', finish);

    new Playhead(this).listen();

    this.on('item', (payload) => {
      delete this._interruptedVideo;
      this.handleCurrentChange(payload.item);
    });

    this.on('listeners-changed', (payload) => {
      if ((payload.name === 'back' || payload.name === 'close') && this.topBarRefs) {
        this.applyStateVisibility();
      }
    });

    this.on('mediaReady', () => {
      this.refreshChaptersAndDuration();
      this.syncActiveIndexes();
      this.applySubsIcon();
      this.applyQualityIcon();
      this.refreshCapabilityVisibility();
      this.repaintSubsIfOpen();
      this.repaintAudioIfOpen();
      this.repaintQualityIfOpen();
    });

    this.on('chapters', () => {
      this.renderChapterMarkers();
      this.refreshCapabilityVisibility();
    });

    this.on('previews', () =>
      void this.loadSpritesForItem(this.player.item()));

    this.on('duration', (payload) =>
      this.applyDuration(payload.duration));

    this.on('live', () =>
      this.applyLive());

    this.on('volume', (payload) => {
      const level = typeof payload?.level === 'number'
        ? payload.level
        : this.player.volume?.() ?? 100;

      this.applyVolume(level);
      this.showMessage(this.t('message.volume', { level: String(Math.round(level)) }), 1200);
    });

    this.on('mute', (payload) => {
      const muted = payload?.muted ?? this.player.volumeState?.() === 'muted';

      this.applyMuted(muted);

      this.showMessage(this.t(muted
        ? 'message.muted'
        : 'message.unmuted'), 1200);
    });

    this.on('backend:ratechange', () => {
      this.applyRate();
      this.repaintSpeedIfOpen();
    });

    this.on('subtitle', (payload) => {
      const idx = payload.track;

      this._menuControlState.activeSubtitleIdx = (typeof idx === 'number' && idx >= 0)
        ? idx
        : -1;

      this.applySubsIcon();
      this.repaintSubsIfOpen();
    });

    // Fired by `addSubtitleTrack()` / `removeSubtitleTrack()` — the track
    // list changed without a reload. Button visibility is content-gated
    // (hidden when `subtitles()` was empty at mediaReady), so a newly
    // injected track needs the same visibility recheck `levels` /
    // `audioTracks` already get, plus a repaint if the pane is open.
    this.on('subtitles', () => {
      const active = this.player.subtitle()?.index;

      this._menuControlState.activeSubtitleIdx = (typeof active === 'number' && active >= 0)
        ? active
        : -1;

      this.applySubsIcon();
      this.refreshCapabilityVisibility();
      this.repaintSubsIfOpen();
    });

    this.on('audioTrack', (payload) => {
      this._menuControlState.activeAudioIdx = typeof payload.id === 'number'
        ? payload.id
        : -1;

      this.applyAudioIcon();
      this.repaintAudioIfOpen();
    });

    this.on('quality:requested', (payload) => {
      this._menuControlState.activeQualityIdx = payload.level;
      this._menuControlState.userPickedQuality = payload.level !== 'auto';
      this.applyQualityIcon();
      this.repaintQualityIfOpen();
    });

    this.on('level-switched', (payload) => {
      if (typeof payload.level === 'number') {
        this._menuControlState.playingQualityIdx = payload.level;
      }

      if (!this._menuControlState.userPickedQuality) {
        this._menuControlState.activeQualityIdx = 'auto';
      } else {
        this._menuControlState.activeQualityIdx = typeof payload.level === 'number'
          ? payload.level
          : this._menuControlState.activeQualityIdx;
      }

      this.applyQualityIcon();
      this.repaintQualityIfOpen();
    });

    this.on('levels', () => { this.refreshCapabilityVisibility(); });
    this.on('audioTracks', () => { this.refreshCapabilityVisibility(); });

    this.on('fullscreen', ({ active }) => {
      this.fsActive = active;
      this.applyFullscreen(active);
      this.applyStateVisibility();
    });

    this.on('pip', ({ active }) => {
      this.pipActive = active;
      this.applyPipIcon(this.pipActive);
      this.applyStateVisibility();
    });

    this.on('theater', () => {
      this.applyTheaterIcon(this.player.theater() === TheaterState.ON);
    });

    this.on('aspectRatio', () => {
      this.applyAspectRatioIcon();
      this.repaintAspectRatioIfOpen();
    });

    this.on('language', () => {
      this.setPlayingState(this.centerWrap.classList.contains('playing'));
      this.applyMuted(this.player.volumeState() === VolumeState.MUTED);
      this.applyRate();
      this.repaintPlaylistIfOpen();
    });

    this.listen(this.centerBtn, 'click', () => {
      this.centerWrap.classList.add('dismissed');
      void this.player.togglePlayback();
      this.bumpActivity();
    });

    this.listen(this.playBtn, 'click', () => { void this.player.togglePlayback(); this.bumpActivity(); });

    this.listen(this.prevBtn, 'click', () => { void this.player.previous?.(); });
    this.listen(this.nextBtn, 'click', () => { void this.player.next?.(); });

    const rewind = (): void => {
      void this.player.rewind?.();
    };

    const forward = (): void => {
      void this.player.forward?.();
    };

    this.listen(this.rewindBtn, 'click', rewind);
    this.listen(this.forwardBtn, 'click', forward);

    this.listen(this.chapBackBtn, 'click', () =>
      this.previousChapter());

    this.listen(this.chapFwdBtn, 'click', () =>
      this.nextChapter());

    this.listen(this.volBtn, 'click', () => {
      const volContainer = this.volBtn.closest('.volume-container');

      if (volContainer?.classList.contains('volume-container-vertical')) {
        return;
      }

      this.player.toggleMute?.();
    });

    this.listen(this.volSlider, 'input', () => {
      const volume = Number(this.volSlider.value);

      this.player.volume?.(volume);
    });

    const selectTime = async () => {
      if (this._isLive()) {
        const win = this._liveWindow();

        if (!win) return;

        if (this.player.time() !== win.end) {
          await this.player.time(win.end);
        }

        if (this.player.videoElement?.paused) {
          await this.player.play();
        }

        return;
      }

      this._showRemaining = !this._showRemaining;
      void Promise.resolve(this.storage.setJSON('showRemaining', this._showRemaining));
      this.applyTime(this.player.time?.() ?? 0);
    };

    this.listen(this.remainingTimeEl, 'click', selectTime);

    this.wireSliderBar();

    this.listen(this.speedBtn, 'click', (event: Event) => { event.stopPropagation(); this.openSubMenu('speed'); });
    this.listen(this.qualityBtn, 'click', (event: Event) => { event.stopPropagation(); this.openSubMenu('quality'); });
    this.listen(this.subsBtn, 'click', (event: Event) => { event.stopPropagation(); this.openSubMenu('subtitles'); });
    this.listen(this.audioBtn, 'click', (event: Event) => { event.stopPropagation(); this.openSubMenu('language'); });
    this.listen(this.playlistBtn, 'click', (event: Event) => { event.stopPropagation(); this.openSubMenu('playlist'); });
    this.listen(this.settingsBtn, 'click', (event: Event) => { event.stopPropagation(); this.openMainMenu(); });

    this.listen(this.aspectRatioBtn, 'click', (event: Event) => { event.stopPropagation(); this.openSubMenu('aspectRatio'); });
    this.listen(this.theaterBtn, 'click', () => { this.player.toggleTheater(); });
    this.listen(this.pipBtn, 'click', () => { this.player.togglePip(); });
    this.listen(this.fsBtn, 'click', () => { this.player.toggleFullscreen(); });

    if (container) {
      watchPicture(this, container);
    }

    this.listen(document, 'click', (event: Event) => {
      if (!this._menuControlState.menuOpen) return;

      const target = event.target as Node;

      if (this.menus.frame.contains(target)) return;

      this.closeAllMenus();
    });

    if (!('pictureInPictureEnabled' in document)) {
      this.pipBtn.hidden = true;
    }

    this.on('plugin:desktop-ui:opts:changed', (opts) => {
      this.topBarRefs.right.hidden = !!(opts as DesktopUiOptions).hideTitle;
      // A live subtitleMenuActions (or other content-gated field) change
      // needs the same recheck `levels` / `audioTracks` get off their events.
      this.refreshCapabilityVisibility();

      // settingsMenuActions rows are the one main-menu row kind built for
      // repaint (unlike the static category buttons and settingsItems
      // toggles) — a consumer enabling e.g. "Cast to device…" after mount
      // (Cast SDK finishing its async probe) must see the row appear live.
      renderMainMenuActions(
        this.menus.mainMenuActionsContainer,
        (opts as DesktopUiOptions).settingsMenuActions,
        this.listen.bind(this),
        () => this.closeAllMenus(),
        this.player,
      );
    });
  },
} as const;
