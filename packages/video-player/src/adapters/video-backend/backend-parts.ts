// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { BackendHost } from './backend-host';
import { DecodeRestart } from '@nomercy-entertainment/nomercy-player-core';
import { CaptionTracks } from './caption-tracks';
import { DisplayRange } from './display-range';
import { createHlsFaultRecovery, createPlainFileFault } from './fault-hosts';
import { HlsConnection } from './hls-connection';
import { HlsErrors } from './hls-errors';
import { LiveEdge } from './hls-live-edge';
import { HlsSourceEvents } from './hls-source-events';
import { HlsVariants } from './hls-variants';
import { HlsWiring } from './hls-wiring';
import { LevelLimits } from './level-limits';
import { MediaRecovery } from './media-recovery';
import { OutageRecovery } from './outage-recovery';
import { PaneWatch } from './pane-watch';
import { PlaybackMeasure } from './playback-measure';
import { QualityPick } from './quality-pick';
import { SoundGraph } from './sound-graph';
import { AudioTracks } from './sound-tracks';
import { SourceOpening } from './source-opening';
import { SourceRecovery } from './source-recovery';
import { SourceReport } from './source-report';
import { SourceSession } from './source-session';
import { StandbySwap } from './standby-swap';
import { WarmAhead } from './warm-ahead';

/**
 * Every part of one backend, connected. A part names the others it uses in its own `Parts` type
 * and reads them when it needs them, never while it is being made.
 */
export class BackendParts {
  /** First, because every other part reads it. */
  readonly session = new SourceSession();
  readonly variants = new HlsVariants();
  readonly restart = new DecodeRestart();
  readonly sourceEvents = new HlsSourceEvents();
  readonly connection: HlsConnection = new HlsConnection(this);

  /** Owns the network-outage ladder: its retries, its escalation and its `online` watch. */
  readonly outage = new OutageRecovery({
    hls: () => this.host.hls(),
    isLoading: () => this.session.state === 'loading',
    escalate: (details, message, why, place) => this.errors.escalate(details, message, why, place),
    tell: (change) => this.host.backend.emit('stream:recovering', change),
  });

  readonly recovery = createHlsFaultRecovery(this);

  readonly sound = new SoundGraph({ element: () => this.host.element() });
  readonly audioTracks = new AudioTracks({
    element: () => this.host.element(),
    hls: () => this.host.hls(),
    context: () => this.sound.sourceContext,
    version: () => this.report.versionAt(this.host.backend.currentLevel()),
    onSameTrack: (change) => this.host.backend.emit('audio-track-switched', change),
    onSwitched: (change) => this.host.backend.emit('audio-track-switched', change),
    onTracks: (change) => this.host.backend.emit('audioTracks', change),
  });

  readonly captions = new CaptionTracks({
    element: () => this.host.element(),
    hls: () => this.host.hls(),
    ended: () => this.session.ended,
    onTracks: (change) => this.host.backend.emit('subtitleTracks', change),
    onCue: (change) => this.host.backend.emit('subtitleCue', change),
    onEmptyCue: () => this.host.backend.emit('subtitleCue', { cues: [] }),
  });

  readonly displayRange = new DisplayRange({
    onChange: (displayNowHdr) => this.levelLimits.applyAbrConstraints(displayNowHdr),
  });

  readonly paneWatch = new PaneWatch({
    element: () => this.host.element(),
    onReapply: () => this.levelLimits.applyAbrConstraints(this.displayRange.hdr),
  });

  readonly levelLimits = new LevelLimits({
    element: () => this.host.element(),
    hls: () => this.host.hls(),
    stopLoad: () => this.host.hls()?.stopLoad(),
    variants: () => this.variants,
    probeCodecCapabilities: () => this.host.probeCodecCapabilities(),
    displayHdr: () => this.displayRange.hdr,
    recordDisplayHdr: (displayHdr) => this.displayRange.record(displayHdr),
    markScreenRefused: () => {
      this.session.isScreenRefused = true;
    },
    bandwidth: () => this.connection.bandwidth(),
    qualityLevels: () => this.host.backend.qualityLevels(),
    playingLevel: () => this.host.backend.currentLevel(),
    emitLevels: () => this.quality.emitLevels(),
    escalate: (details, message, why) => this.errors.escalate(details, message, why),
  });

  readonly quality = new QualityPick({
    hls: () => this.host.hls(),
    variants: () => this.variants,
    emit: (event, payload) => this.host.backend.emit(event, payload),
  });

  readonly report = new SourceReport({
    element: () => this.host.element(),
    hls: () => this.host.hls(),
    variants: () => this.variants,
    hdr: () => this.displayRange.hdr,
    bandwidth: () => this.connection.bandwidth(),
    events: () => this.sourceEvents,
    offered: () => this.session.offered,
    playingVersion: () => this.host.backend.playingVersion(),
    tellChosen: (chosen) => this.host.backend.emit('source:chosen', chosen),
    tellSwitched: (change) => this.host.backend.emit('source:switched', change),
    tellMeasured: (change) => this.host.backend.emit('source:measured', change),
  });

  readonly liveEdge = new LiveEdge({
    element: () => this.host.element(),
    hls: () => this.host.hls(),
    session: this.session,
    isLive: () => this.host.backend.isLive(),
    reapplyRate: (rate) => this.host.backend.playbackRate(rate),
    tellLive: (change) => this.host.backend.emit('live', change),
  });

  readonly warmAhead = new WarmAhead({
    hls: () => this.host.hls(),
    currentLevel: () => this.host.backend.currentLevel(),
    useNativeHls: () => this.host.useNativeHls(),
    authHeader: () => this.host.authHeader(),
  });

  readonly standbySwap = new StandbySwap({
    element: () => this.host.element(),
    currentUrl: () => this.session.currentUrl,
    hls: () => this.host.hls(),
    hlsCtor: () => this.opening.hlsCtor,
    ownsElement: () => this.host.ownsElement(),
    live: () => this.session.live,
    customSource: () => this.opening.customSource,
    soundNode: () => this.sound.sourceNode,
    currentLevel: () => this.host.backend.currentLevel(),
    authHeader: () => this.host.authHeader(),
    hlsControllers: (Hls) => this.opening.hlsControllers(Hls),
    route: (element) => this.host.routeSecondary(element),
  });

  readonly plainFault = createPlainFileFault(this);
  readonly wiring: HlsWiring = new HlsWiring(this);
  readonly errors: HlsErrors = new HlsErrors(this);
  readonly media: MediaRecovery = new MediaRecovery(this);
  readonly source: SourceRecovery = new SourceRecovery(this);
  readonly measure: PlaybackMeasure = new PlaybackMeasure(this);
  readonly opening: SourceOpening = new SourceOpening(this);

  constructor(readonly host: BackendHost) {}
}
