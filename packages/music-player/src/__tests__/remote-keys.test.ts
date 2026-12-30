import { mount } from '@nomercy-entertainment/test-support/scenarios/player';
import { MockAudioContext } from '@nomercy-entertainment/test-support/web-audio';
import { afterEach, expect, it, vi } from 'vitest';

import { NMMusicPlayer } from '../index';

afterEach(() => {
  NMMusicPlayer._resetRegistry();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

// system-setup/backend-and-ui-state
it('music opens on Web Audio with its paused state visible before the first press', async () => {
  vi.stubGlobal('AudioContext', MockAudioContext);

  const container = mount('music');
  const player = new NMMusicPlayer(container.id).setup({ backend: 'webaudio' });

  await player.ready();

  expect(player.backend().kind).toBe('webaudio');
  expect(container.classList.contains('paused')).toBe(true);
  expect(container.classList.contains('playing')).toBe(false);
});
