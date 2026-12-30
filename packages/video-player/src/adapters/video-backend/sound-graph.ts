// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

export interface SoundGraphOptions {
  element: () => HTMLVideoElement;
}

/** The Web Audio chain of one element: source, analyser, output gain, destination. */
export class SoundGraph {
  private _sourceNode?: MediaElementAudioSourceNode | undefined;
  private _sourceCtx?: AudioContext | undefined;
  private _analyserNode?: AnalyserNode | undefined;
  private _outputGain?: GainNode | undefined;

  constructor(private readonly _options: SoundGraphOptions) {}

  /** The element's source node once a tap built it; `undefined` before that. */
  get sourceNode(): MediaElementAudioSourceNode | undefined {
    return this._sourceNode;
  }

  /** The context the graph was built in, or `undefined` before the first tap. */
  get sourceContext(): AudioContext | undefined {
    return this._sourceCtx;
  }

  /**
   * Returns the tail of the backend's Web Audio graph (a `GainNode` whose
   * output flows to `ctx.destination` by default). Mirrors
   * `AudioElementBackend.outputNode` exactly. The graph is built lazily on
   * first call so backends that are never tapped pay zero Web Audio cost and
   * the autoplay policy is never triggered ahead of user interaction.
   *
   * `AudioGraphPlugin` disconnects the baseline `outputGain → destination`
   * routing and rewires through its effect chain on `use()`.
   */
  outputNode(ctx: AudioContext): AudioNode {
    this._ensureAudioGraph(ctx);

    return this._outputGain!;
  }

  /**
   * Returns the raw `MediaElementAudioSourceNode` — the pre-volume source —
   * so that `AudioGraphPlugin` can tap the `AnalyserNode` upstream of the
   * volume fader and produce volume-independent spectrum/FFT magnitudes.
   */
  analysisNode(ctx: AudioContext): AudioNode {
    this._ensureAudioGraph(ctx);

    return this._sourceNode!;
  }

  teardown(): void {
    try { this._sourceNode?.disconnect(); } catch { /* defensive */ }

    try { this._analyserNode?.disconnect(); } catch { /* defensive */ }

    try { this._outputGain?.disconnect(); } catch { /* defensive */ }

    this._sourceNode = undefined;
    this._analyserNode = undefined;
    this._outputGain = undefined;
    this._sourceCtx = undefined;
  }

  /**
   * Build the minimal Web Audio signal chain lazily:
   * `MediaElementAudioSourceNode → AnalyserNode → GainNode → destination`.
   *
   * Idempotent for the same `ctx`. If called with a different context the old
   * graph is disconnected and rebuilt (the consumer swapped AudioContext).
   * The graph mirrors `AudioElementBackend.ensureSourceGraph` so `AudioGraphPlugin`
   * can treat both backends identically.
   */
  private _ensureAudioGraph(ctx: AudioContext): void {
    if (this._sourceNode && this._sourceCtx === ctx) return;

    if (this._sourceNode && this._sourceCtx !== ctx) {
      try { this._sourceNode.disconnect(); } catch { /* defensive */ }

      try { this._analyserNode?.disconnect(); } catch { /* defensive */ }

      try { this._outputGain?.disconnect(); } catch { /* defensive */ }
    }

    this._sourceCtx = ctx;
    this._sourceNode = ctx.createMediaElementSource(this._options.element());
    this._analyserNode = ctx.createAnalyser();
    this._outputGain = ctx.createGain();

    this._sourceNode.connect(this._analyserNode);
    this._analyserNode.connect(this._outputGain);

    // Baseline routing: outputGain → destination so audio is audible without
    // any plugin. AudioGraphPlugin disconnects this and re-routes through its
    // effect chain when it takes ownership via outputNode(ctx).
    this._outputGain.connect(ctx.destination);
  }
}
