// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { Internals } from '../state';
import { browserPolicyError, makePlayerErrorEvent } from '../../errors';
import { isOutputError, outputFailure } from '../../errors/audioOutput';
import {
  applyOutput,
  currentOutput,
  restoreOutput,
  waitForOutput,
} from '../audioRouting';

export interface AudioOutputState {
  /** Last output announced to listeners, or null for the system default. */
  _currentAudioOutputId: string | null;
  /** Settles after queued switches and restores, even if a request fails. */
  _audioOutputReady?: Promise<void>;
  /** Choice to restore when playback starts. An empty string selects the system default. */
  _selectedOutput?: string;
  /** Detaches the current audio context’s output listener. */
  _removeSinkListener?: () => void;
}

type Picker = MediaDevices & { selectAudioOutput?: () => Promise<MediaDeviceInfo> };

function reportOutputFailure(player: Internals, cause: Error): void {
  if (player._disposeAsked) return;

  const error = outputFailure(cause);

  player.emit('warning', makePlayerErrorEvent(error, 'warning', { kind: 'core' }));
}

async function listOutputs(this: Internals): Promise<MediaDeviceInfo[]> {
  const devices = globalThis.navigator?.mediaDevices;

  if (!devices?.enumerateDevices)
    return [];

  try {
    const list = await waitForOutput(this, devices.enumerateDevices());

    return list.filter((device) => device.kind === 'audiooutput');
  } catch (cause) {
    if (!isOutputError(cause))
      throw cause;

    throw outputFailure(cause);
  }
}

/** On output loss, audioOutputLoss decides whether to pause before using the system default. */
export function watchAudioOutputs(player: Internals): void {
  const devices = globalThis.navigator?.mediaDevices;

  if (!devices?.addEventListener || !devices.enumerateDevices) return;

  let revision = 0;

  const refresh = async (turn: number): Promise<void> => {
    const outputs = await listOutputs.call(player);

    if (turn !== revision) return;

    player.emit('audioOutputs:changed', { outputs });
    const selected = player._selectedOutput;

    if (!selected || outputs.some((output) => output.deviceId === selected)) return;

    if ((player.options.audioOutputLoss ?? 'default') === 'pause') {
      await player.pause();
    }

    if (turn === revision && player._selectedOutput === selected) {
      await player.audioOutput('');
    }
  };

  const changed = (): void => {
    revision += 1;
    void refresh(revision).catch((cause) => reportOutputFailure(player, cause));
  };

  devices.addEventListener('devicechange', changed);

  player._policyCleanup.push(() => {
    revision += 1;
    devices.removeEventListener('devicechange', changed);
  });
}

export const audioOutputMethods = {
  /** List outputs visible with current permissions, or an empty list if unsupported. */
  audioOutputs: listOutputs,

  /** Pick a device or return null on cancel or denial. Denial also emits a typed warning. */
  async selectAudioOutput(this: Internals): Promise<MediaDeviceInfo | null> {
    const devices: Picker | undefined = globalThis.navigator?.mediaDevices;

    if (!devices?.selectAudioOutput) {
      throw browserPolicyError(
        'core:policy/audioOutputPickerUnsupported',
        'The sound output cannot be changed on this device.',
      );
    }

    try {
      return await devices.selectAudioOutput();
    } catch (cause) {
      if (!isOutputError(cause))
        throw cause;

      if (cause.name === 'AbortError')
        return null;

      if (cause.name === 'NotAllowedError') {
        reportOutputFailure(this, cause);

        return null;
      }

      if (cause.name === 'UnknownError')
        throw cause;

      throw outputFailure(cause);
    }
  },

  /** Read or set the output ID, even before playback. Refusals reject with BrowserPolicyError. */
  async audioOutput(this: Internals, deviceId?: string): Promise<string | null | void> {
    if (deviceId === undefined) {
      await this._audioOutputReady;

      return currentOutput(this);
    }

    return applyOutput(this, deviceId);
  },

  _restoreAudioOutput(this: Internals): void {
    restoreOutput(this, (cause) =>
      reportOutputFailure(this, cause));
  },
} as const;
