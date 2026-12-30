import { MockAudioContext } from '@nomercy-entertainment/test-support/web-audio';
import { afterEach, expect, it, vi } from 'vitest';
import { nmplayer } from '../index';

class RoutingContext extends MockAudioContext {
  sinkId = '';
  readonly events = new EventTarget();
  readonly addEventListener = this.events.addEventListener.bind(this.events);
  readonly removeEventListener = this.events.removeEventListener.bind(this.events);

  async setSinkId(deviceId: string): Promise<void> {
    this.sinkId = deviceId;
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

it('reports a graph output change before the first explicit choice', async () => {
  vi.stubGlobal('AudioContext', RoutingContext);
  const container = document.body.appendChild(document.createElement('div'));

  container.id = 'external';
  const player = nmplayer(container.id);
  const changes: Array<string | null> = [];

  try {
    await player.backend('webaudio');
    const graph = MockAudioContext.lastInstance;

    if (!(graph instanceof RoutingContext)) {
      throw new TypeError('Expected the backend graph');
    }

    player.on('audioOutput:changed', ({ deviceId }) =>
      changes.push(deviceId));

    await graph.setSinkId('external');
    graph.events.dispatchEvent(new Event('sinkchange'));
    await vi.waitFor(() => expect(changes).toEqual(['external']));
    await expect(player.audioOutput()).resolves.toBe('external');
  } finally {
    await player.dispose();
  }
});

it('changes the live graph and the media element together', async () => {
  vi.stubGlobal('AudioContext', RoutingContext);
  const container = document.body.appendChild(document.createElement('div'));

  container.id = 'graph';
  const player = nmplayer(container.id);

  try {
    await player.backend('webaudio');
    await player.audioOutput('speakers');
    expect(player.audioContext()).toMatchObject({ sinkId: 'speakers' });
    expect(player.backend().getSinkId()).toBe('speakers');
  } finally {
    await player.dispose();
  }
});

it('applies the pending output to a lazy backend, its replacement and the graph', async () => {
  vi.stubGlobal('AudioContext', RoutingContext);
  const container = document.body.appendChild(document.createElement('div'));

  container.id = 'routing';
  const player = nmplayer(container.id);

  try {
    await player.audioOutput('headphones');
    expect(player._hasBackend()).toBe(false);
    const first = player.backend();

    await vi.waitFor(() => expect(first.getSinkId()).toBe('headphones'));
    await player.backend('webaudio');
    const context = player.audioContext();

    expect(context).toMatchObject({ sinkId: 'headphones' });
    expect(player.backend().getSinkId()).toBe('headphones');
    await player.audioOutput('speakers');
    expect(context).toMatchObject({ sinkId: 'speakers' });
    await player.backend('audio-element');
    expect(player.backend().getSinkId()).toBe('speakers');
  } finally {
    await player.dispose();
  }
});
