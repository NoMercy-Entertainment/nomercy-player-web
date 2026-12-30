// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { BaseEventMap, IPlayer, RequireSpec } from '../../types';
import type {
  EqBand,
  EqBandFrequency,
  EqPreset,
  EqSliderValues,
  SliderRange,
} from './presets';
import { Plugin } from '../../core/plugin';
import { PluginError } from '../../errors';
import { AudioGraphPlugin } from '../audio-graph';
import {
  BUILTIN_PRESETS,
  DEFAULT_BANDS,
  DEFAULT_SLIDER_VALUES,

} from './presets';

export type {
  EqBand,
  EqBandFrequency,
  EqPreset,
  EqSliderValues,
  SliderRange,
} from './presets';

/** Sticky-zero snap window for the pre-gain slider — matches the reference plugin. */
const PRE_GAIN_SNAP_THRESHOLD = 0.05;
const DEFAULT_RESONANCE = 1;

type BandInput = EqBand | {
  frequency: EqBandFrequency;
  gainDb: number;
  bandwidth?: number;
};
type PresetInput = EqPreset | { name: string; bands: BandInput[] };

function normalizePreset(input: PresetInput): EqPreset {
  if ('values' in input)
    return input;

  return {
    name: input.name,
    values: input.bands.map(normalizeBand),
  };
}

function preampOffset(gainDb: number): number {
  return 10 ** (gainDb / 20) - 1;
}

function bandGain(input: BandInput): number {
  if ('gain' in input)
    return input.gain;

  return input.frequency === 'Pre'
    ? preampOffset(input.gainDb)
    : input.gainDb;
}

function normalizeBand(input: BandInput): EqBand {
  const gain = bandGain(input);
  const band = {
    ...input,
    gain,
  };

  if (input.bandwidth !== undefined && input.bandwidth > 0) {
    const ratio = 2 ** input.bandwidth;

    return {
      ...band,
      q: Math.sqrt(ratio) / (ratio - 1),
    };
  }

  return band;
}

function readBand(band: EqBand): EqBand {
  if (band.frequency === 'Pre') {
    return {
      ...band,
      gainDb: 20 * Math.log10(1 + band.gain),
    };
  }

  const resonance = band.q ?? DEFAULT_RESONANCE;
  const bandwidth = 2 * Math.asinh(1 / (2 * resonance)) / Math.LN2;

  return {
    ...band,
    gainDb: band.gain,
    bandwidth,
  };
}

/** Options for {@link EqualizerPlugin}. */
export interface EqualizerOptions {
  /**
   * Initial band layout. Element 0 must be `{ frequency: 'Pre', gain }` (the
   * pre-gain pseudo-band). Defaults to {@link DEFAULT_BANDS} (10 standard
   * frequencies + pre-gain).
   */
  bands?: ReadonlyArray<BandInput>;
  /**
   * Name of a built-in or custom preset to apply immediately on `use()`.
   * When omitted, the chain starts at the configured `bands` values (or
   * at whatever state was persisted under `persistKey`).
   */
  preset?: string;
  /**
   * Additional or replacement presets to merge into the catalogue returned
   * by `presets()`. Built-in presets remain available unless you supply a
   * preset with the same name to override it.
   */
  presets?: ReadonlyArray<PresetInput>;
  /**
   * Override the min/max/step ranges used by the slider helper methods
   * (`bandSliderMin`, `bandSliderMax`, etc.). Useful when a UI uses a
   * narrower dB range than the built-in ±12 dB band range.
   */
  sliderValues?: EqSliderValues;
  /**
   * Storage key for automatic persistence. When set, band state and custom
   * presets are saved on every change and restored on `use()`.
   * Uses the plugin's `this.storage` facade — never raw `localStorage`.
   */
  persistKey?: string;
  /**
   * Whether to read persisted state on `use()`. Default `true`.
   * Set to `false` to always start from `bands` / `preset` opts even when
   * previous state is stored.
   */
  autoLoad?: boolean;
  /**
   * Whether to persist state after every `band()` / `preGain()` / `preset()`
   * call. Default `true` when `persistKey` is set.
   */
  autoSave?: boolean;
  /**
   * Time constant (seconds) for `AudioParam.setTargetAtTime` gain ramps.
   * Smaller = snappier response; larger = silkier transitions.
   * Default `0.05` s.
   */
  smoothingTimeConstantSeconds?: number;
}

/** Events emitted by {@link EqualizerPlugin}. */
export interface EqualizerEvents {
  /** Fired at the end of `use()` once the filter chain is wired and any persisted state is restored. */
  ready: void;
  /** Fired when a single band's gain changes — carries the updated `EqBand`. */
  'band:changed': { band: EqBand };
  /** Fired when a preset is applied or cleared. `name` is `undefined` after `reset()`. */
  'preset:changed': { name: string | undefined };
  /** Aggregate change event — carries the full band snapshot and the active preset name. */
  change: { bands: EqBand[]; selectedPreset: string | undefined };
  /** Fired after state is successfully written to storage. */
  saved: void;
}

interface PersistedEqState {
  bands?: EqBand[];
  selectedPreset?: string | undefined;
  customPresets?: EqPreset[];
}

/**
 * 10-band parametric equalizer with pre-gain, built-in presets, and
 * persistence support. Requires {@link AudioGraphPlugin} to be registered first.
 *
 * **Audio chain position**
 *
 * Inserts a `GainNode` (pre-gain) followed by 10 peaking `BiquadFilterNode`s
 * as `'post'` effects in the audio graph:
 *
 * ```
 * source → [preGain → filter[0] → … → filter[9]] → [MixerPlugin] → destination
 * ```
 *
 * **Band model**
 *
 * The `bands` array always starts at index 0 with `{ frequency: 'Pre', gain }`
 * — the pre-gain pseudo-band. Consumer UIs render it alongside the frequency
 * bands using the same slider primitives.
 *
 * Pre-gain is offset by +1 internally: a slider at `0` sets the `GainNode` to
 * unity gain (`1.0`). The pre-gain also has a sticky-zero snap: any value
 * within ±0.05 is snapped to exactly `0`.
 *
 * Presets target bands by frequency, not positional index, so a preset can
 * update a subset of the chain without overwriting unrelated bands.
 *
 * **Events**
 *
 * - `ready` — chain wired and initial state applied.
 * - `band:changed` — single band updated.
 * - `preset:changed` — preset applied or cleared.
 * - `change` — full snapshot after any mutation.
 * - `saved` — state written to storage.
 *
 * **Usage**
 *
 * ```ts
 * player
 *   .addPlugin(audioGraphPlugin)
 *   .addPlugin(equalizerPlugin)
 *   .addPlugin(mixerPlugin);
 *
 * const eq = player.getPlugin(EqualizerPlugin);
 * eq.preset('Rock');
 * eq.band({ frequency: 32, gain: 3 });
 * ```
 */
export class EqualizerPlugin<P extends IPlayer<BaseEventMap> = IPlayer> extends Plugin<P, EqualizerOptions, EqualizerEvents> {
  static override readonly id: string = 'equalizer';
  static override readonly version: string = '2.0.0';
  static override readonly description: string = 'Web Audio biquad-filter graphic equalizer with pre-gain, hand-tuned presets, and slider helpers';

  static override readonly requires: ReadonlyArray<RequireSpec> = [AudioGraphPlugin];

  private graph: AudioGraphPlugin | null = null;
  private connected = false;

  equalizerEnabled(): boolean {
    return this.connected;
  }

  private readonly onGraphChange = ({ id, opts }: { id: string; opts: unknown }): void => {
    if (id !== AudioGraphPlugin.id || !opts || typeof opts !== 'object') return;

    if ('eqEnabled' in opts && typeof opts.eqEnabled === 'boolean') {
      this.connectFilters(opts.eqEnabled);
    }
  };

  private connectFilters(enabled: boolean): void {
    const graph = this.graph;

    if (!graph || !this.preGainNode || enabled === this.connected) return;

    this.connected = enabled;

    for (const node of [this.preGainNode, ...this.filterNodes]) {
      if (enabled) {
        graph.insertEffect(node, 'post');
      } else {
        graph.removeEffect(node);
      }
    }
  }

  private preGainNode: GainNode | null = null;
  private filterNodes: BiquadFilterNode[] = [];

  private _bands: EqBand[] = [];
  private _selectedPreset: string | undefined;
  private customPresets: Map<string, EqPreset> = new Map();
  private _sliderValues: EqSliderValues = DEFAULT_SLIDER_VALUES;

  /** Builds the biquad filter chain, inserts it into the audio graph, and restores persisted state. */
  override use(): void {
    const graph = this.player.getPlugin?.(AudioGraphPlugin);

    if (!graph) {
      throw new PluginError({
        code: 'core:plugin/missing-dep',
        severity: 'error',
        scope: {
          kind: 'plugin',
          id: EqualizerPlugin.id,
        },
        message: 'EqualizerPlugin requires AudioGraphPlugin to be registered first.',
        context: { dependency: AudioGraphPlugin.id },
      });
    }

    this.graph = graph;

    // Resolve initial band layout. `opts.bands` overrides the default; we
    // clone so consumers can't mutate our internal state.
    const initialBands = (this.opts?.bands && this.opts.bands.length > 0)
      ? this.opts.bands
      : DEFAULT_BANDS;

    this._bands = initialBands.map(normalizeBand);
    this._sliderValues = this.opts?.sliderValues ?? DEFAULT_SLIDER_VALUES;

    // Build the audio chain: preGain → filter[0..N-1] → (downstream).
    const ctx = graph.context();
    const preGain = ctx.createGain();

    preGain.gain.value = this.preGainBand().gain + 1;
    this.preGainNode = preGain;

    const filterBands = this._bands.filter((eqBand): eqBand is EqBand & { frequency: number } => eqBand.frequency !== 'Pre');

    this.filterNodes = filterBands.map((band) => {
      const node = ctx.createBiquadFilter();

      node.type = band.type ?? 'peaking';
      node.frequency.value = band.frequency;
      node.Q.value = band.q ?? DEFAULT_RESONANCE;
      node.gain.value = band.gain;

      return node;
    });

    // Insert as a 'post' effect so EQ output flows into MixerPlugin if present.
    // Insert preGain first; AudioGraphPlugin's rebuildChain reconnects the full
    // postEffects array in order — preGain → f0 → … → f9 — on every insert.
    // No separate relinkInternalChain call is needed: rebuildChain already wires
    // all postEffects sequentially and disconnects old edges before reconnecting,
    // so a secondary link pass would create duplicate fan-out edges and amplify
    // the signal at each filter stage.
    this.connectFilters(graph.eqEnabled?.() !== false);
    this.on('plugin:opts:changed', this.onGraphChange);

    // Restore persisted state if `persistKey` is set.
    const persistKey = this.opts?.persistKey;
    const restored = persistKey
      ? this.loadPersisted(persistKey)
      : undefined;

    if (restored?.customPresets) {
      for (const eqPreset of restored.customPresets) {
        this.customPresets.set(eqPreset.name, eqPreset);
      }
    }

    // Initial preset application: explicit option > restored state > nothing.
    if (this.opts?.preset) {
      this.preset(this.opts.preset);
    } else if (restored?.bands) {
      this._bands = restored.bands.map((eqBand) => ({ ...eqBand }));
      this._selectedPreset = restored.selectedPreset;
      this.applyAllToNodes();
    }

    this.emit('ready');
  }

  /** Persists current state, removes effect nodes from the audio graph, and clears internal state. */
  override dispose(): void {
    // Persist before tearing down so the next session can restore.
    this.autoSave();
    this.connectFilters(false);

    for (const biquadFilterNode of this.filterNodes) {
      try {
        biquadFilterNode.disconnect();
      } catch { /* swallow */ }
    }

    try {
      this.preGainNode?.disconnect();
    } catch { /* swallow */ }

    this.filterNodes = [];
    this.preGainNode = null;
    this.graph = null;
  }

  // ── Public reads / writes ──

  /**
   * Returns a snapshot of all bands as a new array.
   * Element 0 is always the `'Pre'` pseudo-band (pre-gain).
   * Mutating the returned array has no effect on the internal state.
   */
  bands(): EqBand[] {
    return this._bands.map(readBand);
  }

  /**
   * Deprecated. Use preGainDb for decibels.
   * This is the raw slider value; the underlying `GainNode` receives `value + 1`
   * so that `0` maps to unity gain.
   */
  preGain(): number;
  /**
   * Deprecated. Use preGainDb for decibels.
   * Clears the active preset and emits `band:changed` + `change`.
   */
  preGain(gain: number | string): void;
  preGain(gain?: number | string): number | void {
    if (gain === undefined) {
      return this.preGainBand().gain;
    }

    this.setPreamp(this.snapPreGain(this.toFloat(gain)));
  }

  preGainDb(): number;
  preGainDb(gainDb: number): void;
  preGainDb(gainDb?: number): number | void {
    if (gainDb === undefined)
      return 20 * Math.log10(1 + this.preGainBand().gain);

    this.setPreamp(preampOffset(gainDb));
  }

  private setPreamp(value: number): void {
    this.writeBand('Pre', value);

    if (this.preGainNode) {
      this.rampParam(this.preGainNode.gain, value + 1);
    }

    this._selectedPreset = undefined;

    this.emit('band:changed', {
      band: {
        frequency: 'Pre',
        gain: value,
      },
    });

    this.emitChange();
    this.autoSave();
  }

  /**
   * Returns the current gain (dB) of the band whose centre frequency matches
   * `freq`. Returns `0` when the frequency is not present in the band layout.
   */
  band(freq: EqBandFrequency): number;
  /**
   * Sets the gain for a single band using an `EqBand` object.
   * Passing `{ frequency: 'Pre', gain }` delegates to `preGain()`.
   * Clears the active preset and emits `band:changed` + `change`.
   */
  band(target: BandInput): void;
  /**
   * Sets the gain for the band at `freq` to `gain` dB.
   * Passing `'Pre'` as `freq` delegates to `preGain()`.
   * Clears the active preset and emits `band:changed` + `change`.
   */
  band(freq: EqBandFrequency, gain: number | string): void;
  band(targetOrFreq: BandInput | EqBandFrequency, gain?: number | string): number | void {
    if (gain === undefined && typeof targetOrFreq !== 'object') {
      return this.findBand(targetOrFreq as EqBandFrequency)?.gain ?? 0;
    }

    const target: EqBand = typeof targetOrFreq === 'object'
      ? normalizeBand(targetOrFreq)
      : {
          frequency: targetOrFreq as EqBandFrequency,
          gain: this.toFloat(gain ?? 0),
        };

    if (target.frequency === 'Pre') {
      const useDecibels = typeof targetOrFreq === 'object' && !('gain' in targetOrFreq);

      if (useDecibels) {
        this.setPreamp(target.gain);
      } else {
        this.preGain(target.gain);
      }

      return;
    }

    if (target.bandwidth !== undefined && target.q !== undefined) {
      this.q(target.frequency, target.q);
    }

    const value = this.toFloat(target.gain);

    if (!this.findBand(target.frequency)) {
      this.report({
        code: 'equalizer:band/unknown-frequency',
        message: `There is no equalizer band at ${target.frequency}.`,
        context: { frequency: target.frequency },
      });

      return;
    }

    this.writeBand(target.frequency, value);
    const node = this.findFilter(target.frequency);

    if (node) {
      this.rampParam(node.gain, value);
    }

    this._selectedPreset = undefined;

    this.emit('band:changed', {
      band: {
        frequency: target.frequency,
        gain: value,
      },
    });

    this.emitChange();
    this.autoSave();
  }

  /** Returns the Q factor of the band at `freq`, or `1` when the band is absent. */
  q(freq: number): number;
  /**
   * Sets the Q factor (resonance width) for the band at `freq`.
   * Values below `0.0001` are clamped upward. Affects the live `BiquadFilterNode`
   * immediately via `setTargetAtTime`.
   */
  q(freq: number, value: number): void;
  q(freq: number, value?: number): number | void {
    if (value === undefined) {
      return this.findBand(freq)?.q ?? DEFAULT_RESONANCE;
    }

    const safe = Math.max(0.0001, value);
    const band = this.findBand(freq);

    if (band) {
      band.q = safe;
    }

    const node = this.findFilter(freq);

    if (node) {
      this.rampParam(node.Q, safe);
    }
  }

  /** Returns the name of the currently active preset, or `undefined` when no preset is selected. */
  preset(): string | undefined;
  /**
   * Applies a preset by name, by `EqPreset` object, or by JSON string.
   *
   * Resolution order: built-in by name → custom by name → `opts.presets` by
   * name → JSON parse fallback. Unknown names return silently without error.
   *
   * Emits `preset:changed` and `change`. Persists when `autoSave` is enabled.
   */
  preset(target: PresetInput | string): void;
  preset(target?: PresetInput | string): string | undefined | void {
    if (target === undefined) {
      return this._selectedPreset;
    }

    const resolved = this.resolvePreset(target);

    if (!resolved) return;

    for (const entry of resolved.values) {
      const value = this.toFloat(entry.gain);

      if (entry.frequency === 'Pre') {
        this.writeBand('Pre', value);

        if (this.preGainNode) {
          this.rampParam(this.preGainNode.gain, value + 1);
        }
      } else {
        this.writeBand(entry.frequency, value);
        const node = this.findFilter(entry.frequency);

        if (node) {
          this.rampParam(node.gain, value);
        }
      }
    }

    this._selectedPreset = resolved.name;
    this.emit('preset:changed', { name: resolved.name });
    this.emitChange();
    this.autoSave();
  }

  /**
   * Returns all available presets as a cloned array: built-ins first, then
   * custom presets registered via `addCustomPreset`, then any additional
   * presets from `EqualizerOptions.presets`. A custom preset overrides an
   * `opts.presets` entry, which overrides a built-in, when the names match.
   */
  presets(): EqPreset[] {
    const byName = new Map<string, EqPreset>();

    for (const preset of BUILTIN_PRESETS) {
      byName.set(preset.name, preset);
    }

    for (const preset of this.customPresets.values()) {
      byName.set(preset.name, preset);
    }

    for (const preset of this.opts?.presets ?? []) {
      if (!this.customPresets.has(preset.name)) {
        byName.set(preset.name, normalizePreset(preset));
      }
    }

    return Array.from(byName.values(), (preset) =>
      this.clonePreset(preset));
  }

  /**
   * Returns the active slider range configuration for both pre-gain and
   * frequency bands. Use this to drive `<input type="range">` min/max/step
   * attributes without hardcoding values in the UI.
   */
  sliderValues(): EqSliderValues {
    return {
      pre: { ...this._sliderValues.pre },
      band: { ...this._sliderValues.band },
    };
  }

  /**
   * Resets every band gain to the values from `EqualizerOptions.bands` (or the
   * built-in defaults when none were provided) and clears the active preset.
   * Emits `preset:changed` (with `name: undefined`) and `change`.
   */
  reset(): void {
    const fresh = (this.opts?.bands && this.opts.bands.length > 0)
      ? this.opts.bands
      : DEFAULT_BANDS;

    this._bands = fresh.map(normalizeBand);
    this._selectedPreset = undefined;
    this.applyAllToNodes();
    this.emit('preset:changed', { name: undefined });
    this.emitChange();
    this.autoSave();
  }

  /**
   * Adds or replaces a custom preset in the runtime catalogue.
   * The preset becomes immediately available from `presets()` and can be
   * applied by name via `preset(name)`. Persists the updated catalogue when
   * `autoSave` is enabled.
   */
  addCustomPreset(preset: PresetInput): void {
    this.customPresets.set(preset.name, this.clonePreset(normalizePreset(preset)));
    this.autoSave();
  }

  /**
   * Removes a custom preset by name. Built-in presets cannot be removed.
   * No-op when the name is not in the custom catalogue.
   * Persists the updated catalogue when `autoSave` is enabled.
   */
  removePreset(name: string): void {
    if (this.customPresets.delete(name)) {
      this.autoSave();
    }
  }

  // ── Slider helpers ──

  /**
   * Minimum raw gain value for an `<input type="range">` bound to `freq`.
   * Derived from `EqualizerOptions.sliderValues` or the built-in defaults.
   */
  bandSliderMin(freq: EqBandFrequency): number {
    return this.sliderRangeFor(freq).min;
  }

  /**
   * Maximum raw gain value for an `<input type="range">` bound to `freq`.
   * Derived from `EqualizerOptions.sliderValues` or the built-in defaults.
   */
  bandSliderMax(freq: EqBandFrequency): number {
    return this.sliderRangeFor(freq).max;
  }

  /**
   * Step increment for an `<input type="range">` bound to `freq`.
   * Derived from `EqualizerOptions.sliderValues` or the built-in defaults.
   */
  bandSliderStep(freq: EqBandFrequency): number {
    return this.sliderRangeFor(freq).step;
  }

  /**
   * Current band gain mapped to a 0–100 percentage, suitable for feeding
   * a slider's `value` attribute. The centre position (0 gain) maps to 50%.
   */
  bandSliderValue(freq: EqBandFrequency): number {
    const band = this.findBand(freq);

    if (!band)
      return 0;

    const range = this.sliderRangeFor(freq);
    const offset = freq === 'Pre'
      ? Math.floor(range.max / 2)
      : range.max;

    return ((band.gain + offset) / range.totalSteps) * 100;
  }

  // ── Persistence ──

  /**
   * Explicitly writes the current band state and custom presets to storage.
   * No-op when `persistKey` is not set. Use when `autoSave` is disabled but
   * you want manual control over when state is committed.
   * Emits `saved` on success.
   */
  save(): void {
    const persistKey = this.opts?.persistKey;

    if (!persistKey) return;

    const state: PersistedEqState = {
      bands: this._bands.map((eqBand) => ({ ...eqBand })),
      selectedPreset: this._selectedPreset,
      customPresets: Array.from(this.customPresets.values()).map((eqPreset) => this.clonePreset(eqPreset)),
    };

    try {
      const raw = JSON.stringify(state);

      void this.storage?.set?.(persistKey, raw);
    } catch {
      /* swallow */
    }

    this.emit('saved');
  }

  /**
   * Reads persisted band state and custom presets from storage and applies
   * them immediately to the live audio nodes. No-op when `persistKey` is not
   * set or when storage contains nothing for the key.
   *
   * Unlike the automatic load that runs during `use()`, this method bypasses
   * the `autoLoad` option — it is the explicit manual trigger.
   */
  restore(): void {
    const persistKey = this.opts?.persistKey;

    if (!persistKey) return;

    // Skip autoLoad flag — restore() is always an explicit manual call.
    const restored = this.loadPersisted(persistKey, true);

    if (!restored) return;

    if (restored.customPresets) {
      this.customPresets.clear();

      for (const eqPreset of restored.customPresets) {
        this.customPresets.set(eqPreset.name, eqPreset);
      }
    }

    if (restored.bands) {
      this._bands = restored.bands.map((eqBand) => ({ ...eqBand }));
      this.applyAllToNodes();
    }

    this._selectedPreset = restored.selectedPreset;
    this.emitChange();
  }

  // ── Internals ──

  private preGainBand(): EqBand {
    const pre = this._bands[0];

    if (pre && pre.frequency === 'Pre')
      return pre;

    return {
      frequency: 'Pre',
      gain: 0,
    };
  }

  private findBand(freq: EqBandFrequency): EqBand | undefined {
    return this._bands.find((eqBand) => eqBand.frequency === freq);
  }

  private findFilter(freq: number): BiquadFilterNode | undefined {
    // Filter nodes correspond to the non-Pre bands in order.
    // `_bands` index 0 is Pre, so filter index = band index - 1.
    const idx = this._bands.findIndex((eqBand) => eqBand.frequency === freq);

    if (idx < 1)
      return undefined;

    return this.filterNodes[idx - 1];
  }

  private writeBand(freq: EqBandFrequency, gain: number): void {
    const band = this.findBand(freq);

    if (band) {
      band.gain = gain;
    }
  }

  private resolvePreset(target: PresetInput | string): EqPreset | undefined {
    if (typeof target === 'string') {
      // Same order as presets(): custom, then option presets, then built-ins.
      const custom = this.customPresets.get(target);

      if (custom)
        return custom;

      const fromOpts = this.opts?.presets?.find((preset) => preset.name === target);

      if (fromOpts)
        return normalizePreset(fromOpts);

      const builtin = BUILTIN_PRESETS.find((preset) => preset.name === target);

      if (builtin)
        return builtin;

      // JSON-string fallback (reference parity).
      try {
        const raw: unknown = JSON.parse(target);

        if (raw !== null && typeof raw === 'object' && 'name' in raw && Array.isArray((raw as EqPreset).values))
          return raw as EqPreset;
      } catch {
        return undefined;
      }

      return undefined;
    }

    if (target?.name && ('bands' in target || Array.isArray(target.values)))
      return normalizePreset(target);

    return undefined;
  }

  private clonePreset(eqPreset: EqPreset): EqPreset {
    return {
      name: eqPreset.name,
      values: eqPreset.values.map(readBand),
      get bands() {
        return this.values;
      },
    };
  }

  private toFloat(value: number | string): number {
    const numeric = typeof value === 'number'
      ? value
      : Number.parseFloat(`${value}`);

    return Number.isFinite(numeric)
      ? numeric
      : 0;
  }

  private snapPreGain(value: number): number {
    return Math.abs(value) <= PRE_GAIN_SNAP_THRESHOLD
      ? 0
      : value;
  }

  private smoothingTau(): number {
    return this.opts?.smoothingTimeConstantSeconds ?? 0.05;
  }

  private rampParam(param: AudioParam, target: number): void {
    const ctx = this.graph?.context();

    if (ctx && typeof param.setTargetAtTime === 'function') {
      try {
        param.setTargetAtTime(target, ctx.currentTime, this.smoothingTau());

        return;
      } catch { /* fall through to direct set */ }
    }

    param.value = target;
  }

  private applyAllToNodes(): void {
    if (this.preGainNode) {
      this.preGainNode.gain.value = this.preGainBand().gain + 1;
    }

    for (const band of this._bands) {
      if (band.frequency === 'Pre') continue;

      const node = this.findFilter(band.frequency);

      if (!node) continue;

      node.gain.value = band.gain;
      node.Q.value = band.q ?? DEFAULT_RESONANCE;
      node.type = band.type ?? 'peaking';
    }
  }

  private autoSave(): void {
    const enabled = this.opts?.autoSave ?? !!this.opts?.persistKey;

    if (enabled && this.opts?.persistKey) {
      this.save();
    }
  }

  private loadPersisted(key: string, force: boolean = false): PersistedEqState | undefined {
    const autoLoad = this.opts?.autoLoad !== false;

    if (!autoLoad && !force)
      return undefined;

    try {
      const raw = this.storage?.get?.(key);

      if (typeof raw === 'string') {
        const parsed: unknown = JSON.parse(raw);

        if (parsed !== null && typeof parsed === 'object')
          return parsed as PersistedEqState;
      }
    } catch { /* swallow */ }

    return undefined;
  }

  private sliderRangeFor(freq: EqBandFrequency): SliderRange {
    return freq === 'Pre'
      ? this._sliderValues.pre
      : this._sliderValues.band;
  }

  private emitChange(): void {
    this.emit('change', {
      bands: this.bands(),
      selectedPreset: this._selectedPreset,
    });
  }
}

/** Plugin alias for {@link EqualizerPlugin}. Pass to `addPlugin(equalizerPlugin)`. */
export const equalizerPlugin = EqualizerPlugin;
