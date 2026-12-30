// Copyright (c) NoMercy Entertainment
// SPDX-License-Identifier: Apache-2.0

import { FakeCastSender } from '@nomercy-entertainment/test-support/cast-sender';
import { expect, it, vi } from 'vitest';
import { FIRST, mount, settle } from './helpers/cast-mount';

// line-start/connect-transfer-replayed
it('opens the video once when resync repeats a transfer', async ({ onTestFinished }) => {
  vi.useFakeTimers();
  const receiver = new FakeCastSender();

  receiver.install();

  onTestFinished(() => {
    receiver.uninstall();
    vi.useRealTimers();
  });

  receiver.loadAnswer = 'held';
  const { plugin, lifecycle } = await mount();

  onTestFinished(() => {
    plugin.dispose();
    lifecycle.dispose();
  });

  await plugin.connect();
  await settle();
  expect(receiver.heldLoads).toHaveLength(1);

  receiver.context('sessionstatechanged', { sessionState: 'SESSION_RESUMED' });
  await settle();
  receiver.heldLoads[0]?.resolve();
  await settle();
  receiver.context('sessionstatechanged', { sessionState: 'SESSION_STARTED' });
  await settle();

  expect(receiver.loads.map((load) => load.media.contentId)).toEqual([FIRST.url]);
  expect(receiver.heldLoads).toHaveLength(1);
});
