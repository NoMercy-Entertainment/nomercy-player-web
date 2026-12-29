// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlayerReport, SourceChosen, Verdict } from '../index';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  composeMixins,
  makePlayerErrorEvent,
  playerCoreMethods,
  PlayerError,
} from '../index';
import { MockPlayerBase } from './helpers/mock-player-base';

class MockPlayer extends MockPlayerBase {
  declare playbackReport: () => Promise<PlayerReport>;
}

composeMixins(MockPlayer.prototype, ...playerCoreMethods);

const YES: Verdict = {
  answer: 'plays',
  reason: 'system_says_yes',
  proof: {
    kind: 'asked',
    question: 'canPlayType',
    reply: 'probably',
  },
};
const BROKE: Verdict = {
  answer: 'no',
  scope: 'combination',
  reason: 'measured_decode_error',
  values: {},
  proof: {
    kind: 'measured',
    atSeconds: 12,
  },
};
const CHOSEN: SourceChosen = {
  id: 'v1',
  kind: 'version',
  verdicts: { video_decoder: YES },
  atSeconds: 0,
};

let made = 0;

function makePlayer(): MockPlayer {
  made += 1;
  const div = document.createElement('div');

  div.id = `report-${made}`;
  document.body.appendChild(div);

  return new MockPlayer(div.id);
}

function failure(): PlayerError {
  return new PlayerError({
    code: 'core:media/decode-error',
    scope: { kind: 'core' },
    message: 'Cannot read https://media.example.com/film.mp4?token=abc123 (blob:https://app.example.com/9f) at /film/index.m3u8?sig=zz9',
    reason: 'measured_decode_error',
    context: {
      url: 'https://media.example.com/film.mp4?token=abc123',
      status: 403,
      headers: { authorization: 'Bearer abc123' },
      token: 'abc123',
    },
  });
}

describe('playbackReport()', () => {
  beforeEach(() => {
    MockPlayer._resetRegistry();
  });

  afterEach(() => {
    MockPlayer._resetRegistry();
    document.body.innerHTML = '';
  });

  it('tells what was chosen, refused, switched and failed, and keeps it short', async () => {
    const player = makePlayer();

    player.emit('source:chosen', CHOSEN);
    player.emit('timeUpdate', { time: 1 });
    player.emit('waiting');
    player.emit('waiting');

    player.emit('source:refused', {
      id: 'v1',
      part: 'video_decoder',
      verdict: BROKE,
      atSeconds: 12,
    });

    player.emit('source:switched', {
      from: 'v1',
      to: 'v2',
      because: BROKE,
      atSeconds: 12,
    });

    const report = await player.playbackReport();

    expect(report.chosen).toEqual(CHOSEN);
    expect(report.refused).toHaveLength(1);
    expect(report.switched).toHaveLength(1);
    expect(report.offered).toEqual({});
    expect(report.device).toBe(navigator.userAgent);
    expect(report.capabilities).toHaveProperty('video');
    expect(report.metrics).toHaveProperty('sessionDurationMs');
    expect(report.events).not.toContain('timeUpdate');
    expect(report.events.filter((name) => name === 'waiting')).toHaveLength(1);

    expect(report.lies).toEqual([{
      sourceId: 'v1',
      happened: 'measured_decode_error',
      answered: YES,
      atSeconds: 12,
    }]);

    expect(report.asText()).toContain('refused:\n  v1 video_decoder: measured_decode_error at 12 s\n');
    expect(report.asText()).toContain('switched:\n  v1 to v2: measured_decode_error at 12 s\n');
    expect(report.asText()).toContain('v1: measured_decode_error at 12 s, it had answered system_says_yes');
  });

  it('gives a lie the verdict of the part that failed, not the first one', async () => {
    const player = makePlayer();

    player.emit('source:chosen', {
      ...CHOSEN,
      verdicts: {
        container: {
          ...YES,
          reason: 'system_says_rough',
        },
        video_decoder: YES,
      },
    });

    player.emit('source:switched', {
      from: 'v1',
      to: 'v2',
      because: {
        ...BROKE,
        reason: 'measured_dropped_frames',
      },
      atSeconds: 12,
    });

    const report = await player.playbackReport();

    expect(report.lies.map((lie) => lie.answered)).toEqual([YES]);
  });

  it('gives a lie the verdict of the source that played, after a switch too', async () => {
    const player = makePlayer();
    const second: Verdict = {
      ...YES,
      reason: 'system_says_smooth',
    };

    player.emit('source:chosen', CHOSEN);

    player.emit('source:switched', {
      from: 'v1',
      to: 'v2',
      because: BROKE,
      atSeconds: 12,
      verdicts: { video_decoder: second },
    });

    player.emit('source:switched', {
      from: 'v2',
      to: 'v3',
      because: {
        ...BROKE,
        reason: 'measured_black_picture',
      },
      atSeconds: 30,
    });

    const report = await player.playbackReport();

    expect(report.lies.at(-1)).toMatchObject({
      sourceId: 'v2',
      answered: second,
    });
  });

  it('counts one failure once and names no address or secret', async () => {
    const player = makePlayer();
    const error = failure();

    player.emit('error', makePlayerErrorEvent(error, 'error', error.scope));

    player.emit('itemFailed', {
      item: {
        id: 'a',
        url: 'https://media.example.com/a',
      },
      error,
    });

    const report = await player.playbackReport();
    const told = `${report.asText()}${JSON.stringify(report.failed.map((event) => [event.error.message, event.error.context]))}`;

    expect(report.failed).toHaveLength(1);

    expect(report.failed[0]?.error.context).toEqual({
      url: '(address)',
      status: 403,
    });

    expect(report.asText()).toContain('core:media/decode-error | measured_decode_error | Cannot read (address) ((address)) at /film/index.m3u8 | url=(address), status=403');
    expect(told).not.toMatch(/example\.com|abc123|zz9/);
  });

  it('says where a failure was, which server answer it was, and how often it came', async () => {
    const player = makePlayer();
    const again = () => new PlayerError({
      code: 'core:network/server-error',
      scope: { kind: 'network' },
      message: 'HTTP 500',
      context: { traceId: '00-abc-01' },
    });

    for (const error of [again(), again(), again()]) {
      player.emit('error', makePlayerErrorEvent(error, 'error', error.scope));
    }

    const first = await player.playbackReport();
    const second = await player.playbackReport();

    expect(first.failed).toHaveLength(1);

    expect(first.failed[0]).toMatchObject({
      where: { kind: 'network' },
      traceId: '00-abc-01',
      count: 3,
    });

    expect(first.asText()).toContain('3 times');
    expect(second.failed[0]?.count).toBe(0);
  });

  it('gives the verdicts of the offer by source id', async () => {
    const player = makePlayer();

    Object.assign(player, { _offered: { verdicts: () => ({ v1: { video_decoder: YES } }) } });

    const report = await player.playbackReport();

    expect(report.offered).toEqual({ v1: { video_decoder: YES } });
    expect(report.asText()).toContain('offered:\n  v1 video_decoder=system_says_yes\n');
    expect(report.asText()).toMatch(/frames dropped: .*\nstalled: /);
  });
});
