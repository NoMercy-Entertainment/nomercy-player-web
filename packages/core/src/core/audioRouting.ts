import type { Internals } from './state';
import { browserPolicyError } from '../errors';
import { isOutputError, outputFailure, unsupportedOutput } from '../errors/audioOutput';

interface OutputBackend {
  mediaElement?: () => HTMLMediaElement;
  setSinkId?: (deviceId: string) => Promise<void>;
}

type Graph = AudioContext & {
  sinkId?: string | object;
  setSinkId?: (deviceId: string) => Promise<void>;
};

function activeBackend(player: Internals): OutputBackend | undefined {
  if (player._hasBackend?.() === false)
    return undefined;

  return player._peekBackendTyped<OutputBackend>();
}

function graphOutput(graph?: Graph): string | undefined {
  return typeof graph?.sinkId === 'string'
    ? graph.sinkId
    : undefined;
}

export function currentOutput(player: Internals): string | null {
  const sink = graphOutput(player._audioContext) ??
    activeBackend(player)?.mediaElement?.()?.sinkId ??
    player._selectedOutput;

  return sink || null;
}

function announce(player: Internals, deviceId: string): void {
  const selected = deviceId || null;

  if (player._currentAudioOutputId === selected) return;

  player._currentAudioOutputId = selected;
  player.emit('audioOutput:changed', { deviceId: selected });
}

const OUTPUT_TIMEOUT_MS = 10_000;

export async function waitForOutput<Result>(
  player: Internals,
  operation: Promise<Result>,
): Promise<Result> {
  const timeout = player.options?.audioOutputTimeoutMs ?? OUTPUT_TIMEOUT_MS;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(browserPolicyError(
        'core:policy/audioOutputTimeout',
        'The sound output did not respond in time.',
      ));
    }, timeout);
  });

  try {
    return await Promise.race([operation, limit]);
  } finally {
    clearTimeout(timer);
  }
}

async function routeBackend(backend: OutputBackend, deviceId: string): Promise<void> {
  if (backend.setSinkId)
    return backend.setSinkId(deviceId);

  const element = backend.mediaElement?.();

  if (!element?.setSinkId)
    throw unsupportedOutput();

  await element.setSinkId(deviceId);
}

async function switchOutput(player: Internals, deviceId: string): Promise<void> {
  if (player._disposeAsked) return;

  const backend = activeBackend(player);
  const graph: Graph | undefined = player._audioContext;
  const previous = graphOutput(graph) ?? '';

  const unsupportedGraph = graph && !graph.setSinkId && deviceId;

  if (backend && unsupportedGraph)
    throw unsupportedOutput();

  try {
    if (graph?.setSinkId && previous !== deviceId) {
      await waitForOutput(player, graph.setSinkId(deviceId));
    }

    if (backend) {
      await waitForOutput(player, routeBackend(backend, deviceId));
    }
  } catch (cause) {
    const graphChanged = graphOutput(graph) === deviceId && previous !== deviceId;

    if (graph?.setSinkId && graphChanged) {
      await waitForOutput(player, graph.setSinkId(previous));
    }

    if (!isOutputError(cause))
      throw cause;

    throw outputFailure(cause);
  }

  if (player._disposeAsked) return;

  player._selectedOutput = deviceId;

  if (backend || graph?.setSinkId) {
    announce(player, deviceId);
  }
}

export function applyOutput(player: Internals, deviceId: string): Promise<void> {
  const previous = player._audioOutputReady ?? Promise.resolve();
  const switching = previous.then(() => switchOutput(player, deviceId));

  // Return the rejection to the caller, but let the next request run.
  player._audioOutputReady = switching.then(() => {}, () => {});

  return switching;
}

function watchGraph(player: Internals): void {
  player._removeSinkListener?.();
  const graph = player._audioContext;

  if (!graph?.addEventListener) return;

  const changed = (): void => {
    const ready = player._audioOutputReady ?? Promise.resolve();

    void ready.then(() => {
      const current = graphOutput(graph);

      if (player._disposeAsked) return;

      if (graph === player._audioContext && current !== undefined) {
        announce(player, current);
      }
    });
  };

  graph.addEventListener('sinkchange', changed);
  player._removeSinkListener = () => graph.removeEventListener('sinkchange', changed);
}

export function restoreOutput(player: Internals, report: (cause: Error) => void): void {
  watchGraph(player);
  const previous = player._audioOutputReady;

  if (!previous && player._selectedOutput === undefined) return;

  const restore = async (): Promise<void> => {
    if (player._selectedOutput !== undefined) {
      await switchOutput(player, player._selectedOutput);
    }
  };

  player._audioOutputReady = (previous ?? Promise.resolve()).then(restore).catch(report);
}
