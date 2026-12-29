// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { PlaybackHost } from '../adapters/quality/playback-host';
import type { SourceRefused } from '../adapters/quality/source-events';
import type {
  RequestableSource,
  RequestedSource,
  SourceOffer,
  SourceRequest,
  SourceRequester,
  SourceVersion,
} from '../adapters/quality/source-offer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HostState } from '../adapters/quality/host-state';
import { OfferSession } from '../adapters/quality/offer-session';
import { SourceJudge } from '../adapters/quality/source-judge';
import { answerOffer } from '../adapters/quality/source-ranking';
import { REQUEST_TIMEOUT_MS } from '../adapters/quality/target-requests';

const BOX = {
  widthPx: 1920,
  heightPx: 1080,
} as const;

const PLAYS_EVERYTHING: PlaybackHost = {
  isTypeSupported: () => true,
  isUnreliable: () => false,
  opens: () => true,
  screen: () => ({
    ranges: ['sdr'],
    mapsRange: true,
  }),
  output: () => ({}),
  decodingInfo: async () => ({
    supported: true,
    smooth: true,
    powerEfficient: true,
  }),
};

function version(id: string, codec: string, height = 1080): SourceVersion {
  return {
    id,
    url: `https://media.example.com/${id}.mp4`,
    container: 'mp4',
    bitrate: 4_000_000,
    video: {
      codec,
      width: height * 16 / 9,
      height,
      frameRate: 24,
      bitDepth: 8,
      range: 'sdr',
    },
    sound: [{
      codec: 'Aac',
      channels: 2,
    }],
  };
}

function target(id: string, height = 720): RequestableSource {
  const { url, ...source } = version(id, 'H264', height);

  return {
    ...source,
    container: 'hls_ts',
    videoAction: 'encode',
    soundAction: 'copy',
  };
}

const HEVC = version('v:hevc', 'H265');
const H264 = version('v:h264', 'H264');
const FIRST = target('t:720');
const SECOND = target('t:480', 480);

let host: HostState;
let refusals: SourceRefused[];
let requests: SourceRequest[];
let released: string[];
let seeks: number[];

function made(id: string): RequestedSource {
  return {
    url: `https://media.example.com/${id}.m3u8`,
    seek: async (seconds) => {
      seeks.push(seconds);
    },
    release: async () => {
      released.push(id);
    },
  };
}

function session(
  offer: SourceOffer,
  requester?: SourceRequester,
  soundLanguage: () => string | undefined = () => undefined,
): OfferSession {
  const judge = new SourceJudge({
    ...host.judgeOptions(),
    host: () => PLAYS_EVERYTHING,
  });

  return new OfferSession({
    offer,
    memory: host.memory,
    answer: (current, known) => answerOffer(judge, current, BOX, {}, known),
    onRefused: (refusal) => refusals.push(refusal),
    soundLanguage,
    ...(requester
      ? {
          requester: (request, signal) => {
            requests.push(request);

            return requester(request, signal);
          },
        }
      : {}),
  });
}

function offerOf(versions: SourceVersion[], targets: RequestableSource[] = []): SourceOffer {
  return {
    id: 'offer-1',
    versions,
    targets,
  };
}

describe('the walk through an offer', () => {
  beforeEach(() => {
    host = new HostState();
    refusals = [];
    requests = [];
    released = [];
    seeks = [];
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('goes to the next version and never back to one that failed', async () => {
    const walk = session(offerOf([HEVC, H264]));
    const first = await walk.next();

    walk.fail(first?.id ?? '', 'measured_black_picture', 12);
    const second = await walk.next();

    walk.fail(second?.id ?? '', 'measured_decode_error', 14);

    expect([first?.id, second?.id, await walk.next()]).toEqual(['v:hevc', 'v:h264', undefined]);
  });

  it('tells a failure one time, with the part, the values and the second', async () => {
    const walk = session(offerOf([HEVC, H264]));

    await walk.next();
    walk.fail('v:hevc', 'measured_decode_error', 312);
    await walk.next();

    expect(refusals.map(({ id, verdict, atSeconds }) => [id, verdict.reason, atSeconds]))
      .toEqual([['v:hevc', 'measured_decode_error', 312]]);
  });

  it('tells a decoder that stopped without a part, and blames no picture', async () => {
    const walk = session(offerOf([HEVC, H264]));

    await walk.next();
    walk.fail('v:hevc', 'measured_decode_error', 312);
    await walk.next();

    expect(refusals).toHaveLength(1);
    expect(refusals[0]).not.toHaveProperty('part');
    expect(walk.verdicts()['v:hevc']?.video_decoder?.reason).not.toBe('measured_decode_error');
  });

  it('tells no refusal for a damaged file, and still goes on', async () => {
    const walk = session(offerOf([HEVC, H264]));

    await walk.next();
    walk.fail('v:hevc', 'source_corrupt', 5);
    const next = await walk.next();

    expect([next?.id, refusals, walk.firstReason]).toEqual(['v:h264', [], 'source_corrupt']);
  });

  const busy: SourceRequester = async () => ({ refused: 'server_busy' });

  it('names a busy server when only a target could play', async () => {
    const walk = session(offerOf([], [FIRST]), busy);

    await walk.next();

    expect(walk.because).toBe('server_busy');
  });

  const silent: Array<[string, SourceRequester]> = [
    ['fails', async () => Promise.reject(new Error('offline'))],
    ['stays silent', () => new Promise<never>(() => {})],
  ];

  it.each(silent)('says that the request got no answer when it %s', async (_how, requester) => {
    vi.useFakeTimers();
    const walk = session(offerOf([HEVC], [FIRST]), requester);

    await walk.next();
    walk.fail(HEVC.id, 'measured_decode_error', 5);
    const next = walk.next();

    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);

    expect([await next, walk.because]).toEqual([undefined, 'system_no_answer']);
  });

  it('names a busy server over the original that the device refuses', async () => {
    const walk = session(offerOf([HEVC], [FIRST]), busy);

    await walk.next();
    walk.fail(HEVC.id, 'measured_decode_error', 5);
    await walk.next();

    expect(walk.because).toBe('server_busy');
  });

  it('keeps the reason of the device when a stale offer is followed by an empty one', async () => {
    const walk = session(offerOf([HEVC], [FIRST]), async () => ({ refused: 'offer_stale', offer: offerOf([]) }));

    await walk.next();
    walk.fail(HEVC.id, 'measured_decode_error', 5);
    await walk.next();

    expect(walk.because).toBe('measured_decode_error');
  });

  it('forgets the refusal of the server when the next target plays', async () => {
    let asked = 0;

    const walk = session(offerOf([], [FIRST, SECOND]), async (request, signal) => {
      asked += 1;

      return asked === 1
        ? busy(request, signal)
        : made(request.target.id);
    });

    const playing = await walk.next();

    walk.fail(playing?.id ?? '', 'measured_decode_error', 9);
    await walk.next();

    expect([playing?.id, walk.because]).toEqual([SECOND.id, 'measured_decode_error']);
  });

  it('names the first failure when the offer has no target', async () => {
    const walk = session(offerOf([HEVC]));

    await walk.next();
    walk.fail(HEVC.id, 'measured_decode_error', 5);
    await walk.next();

    expect(walk.because).toBe('measured_decode_error');
  });

  it('names the screen for a protected picture, and tries it again next time', async () => {
    const walk = session(offerOf([HEVC, H264]));

    await walk.next();
    walk.fail(HEVC.id, 'screen_hdcp_missing', 5);

    expect([refusals, (await session(offerOf([HEVC, H264])).next())?.id]).toEqual([[{
      id: HEVC.id,
      part: 'screen',
      atSeconds: 5,
      verdict: {
        answer: 'no',
        scope: 'property',
        reason: 'screen_hdcp_missing',
        lasts: 'now',
        property: 'hdcp',
        source: null,
        device: null,
        proof: {
          kind: 'asked',
          question: 'keyStatuses',
          reply: 'output-restricted',
        },
      },
    }], 'v:hevc']);
  });

  it('asks for a target with the failure of the version as the reason', async () => {
    const walk = session(offerOf([HEVC], [FIRST]), async () =>
      made('t:720'));

    await walk.next();
    walk.fail('v:hevc', 'measured_decode_error', 40);
    walk.wantedSeconds = 40;
    const next = await walk.next();

    expect([next?.kind, next?.url, requests]).toEqual([
      'target',
      'https://media.example.com/t:720.m3u8',
      [{
        offerId: 'offer-1',
        target: FIRST,
        startSeconds: 40,
        because: { reason: 'measured_decode_error' },
      }],
    ]);
  });

  it('ranks a fresh offer one time and asks for nothing after a second refusal', async () => {
    const walk = session(offerOf([], [FIRST, SECOND]), async () => ({
      refused: 'offer_stale',
      offer: {
        ...offerOf([], [FIRST, SECOND]),
        id: 'offer-2',
      },
    }));

    expect([await walk.next(), requests.map(({ offerId }) => offerId)])
      .toEqual([undefined, ['offer-1', 'offer-2']]);
  });

  it('counts only refusals in a row', async () => {
    let turn = 0;
    const walk = session(offerOf([], [FIRST, SECOND, target('t:360', 360)]), async ({ target: { id } }) => {
      turn += 1;

      return turn % 2 === 1
        ? { refused: 'server_busy' }
        : made(id);
    });
    const first = await walk.next();

    walk.fail(first?.id ?? '', 'measured_decode_error', 3);

    expect([first?.id, await walk.next(), requests.length]).toEqual(['t:480', undefined, 3]);
  });

  it('sends the last seek of the viewer to a target that already started', async () => {
    const walk = session(offerOf([], [FIRST]), async () => {
      walk.wantedSeconds = 90;

      return made('t:720');
    });

    await walk.next();

    expect(seeks).toEqual([90]);
  });

  it('ends a target that comes after the item is over', async () => {
    let finish: (requested: RequestedSource) => void = () => undefined;
    const walk = session(offerOf([], [FIRST]), () =>
      new Promise((resolve) => {
        finish = resolve;
      }));
    const next = walk.next();

    await vi.waitUntil(() => requests.length > 0);
    walk.leave();
    finish(made('t:720'));

    expect([await next, released]).toEqual([undefined, ['t:720']]);
  });

  it('ends a target when the item is over while it moves to the last seek', async () => {
    let arrive: () => void = () => undefined;
    const walk = session(offerOf([], [FIRST]), async () => {
      walk.wantedSeconds = 90;

      return {
        ...made('t:720'),
        seek: (seconds) =>
          new Promise((resolve) => {
            seeks.push(seconds);
            arrive = resolve;
          }),
      };
    });
    const next = walk.next();

    await vi.waitUntil(() => seeks.length > 0);
    walk.leave();
    arrive();

    expect([await next, released]).toEqual([undefined, ['t:720']]);
  });

  it('goes on when the app does not answer in time', async () => {
    vi.useFakeTimers();
    const signals: AbortSignal[] = [];
    const walk = session(offerOf([], [FIRST]), (_request, signal) => {
      signals.push(signal);

      return new Promise(() => undefined);
    });
    const next = walk.next();

    await vi.advanceTimersByTimeAsync(30_000);

    expect([await next, signals.map(({ aborted }) => aborted)]).toEqual([undefined, [true]]);
  });

  it('leaves a stuttering version for a target, and comes back when that fails', async () => {
    const walk = session(offerOf([HEVC], [FIRST]), async () =>
      made('t:720'));

    await walk.next();

    walk.stutter('v:hevc', {
      reason: 'measured_dropped_frames',
      atSeconds: 8,
    });

    const lighter = await walk.better('v:hevc');

    walk.fail('t:720', 'measured_decode_error', 9);
    const back = await walk.next();

    expect([lighter?.id, back?.id]).toEqual(['t:720', 'v:hevc']);
  });

  it('leaves a target that stutters for another target', async () => {
    const walk = session(offerOf([], [FIRST, SECOND]), async ({ target: { id } }) =>
      made(id));
    const first = await walk.next();

    walk.stutter(first?.id ?? '', {
      reason: 'measured_dropped_frames',
      atSeconds: 8,
    });

    const lighter = await walk.better(first?.id ?? '');

    expect([first?.id, lighter?.id].sort()).toEqual(['t:480', 't:720']);
  });

  it('keeps a stuttering source when nothing plays better', async () => {
    const walk = session(offerOf([HEVC]));

    await walk.next();

    walk.stutter('v:hevc', {
      reason: 'measured_dropped_frames',
      atSeconds: 8,
    });

    expect(await walk.better('v:hevc')).toBeUndefined();
  });

  it('remembers silence for the language that played, and not for the other one', async () => {
    const english = {
      codec: 'Aac',
      channels: 2,
      language: 'en',
    };
    const japanese = {
      codec: 'Dts',
      channels: 6,
      language: 'ja',
    };
    const film = {
      ...HEVC,
      sound: [english, japanese],
    };
    const walk = session(offerOf([film]), undefined, () => 'ja');

    await walk.next();
    walk.fail(film.id, 'measured_no_sound', 5);

    expect([english, japanese].map((track) => host.memory.find(film, track).sound?.reason))
      .toEqual([undefined, 'measured_no_sound']);
  });

  it('tells other files of a failure from the start, until one of that shape plays', async () => {
    for (const fileId of ['a', 'b']) {
      const film = {
        ...HEVC,
        fileId,
      };
      const walk = session(offerOf([film]));

      await walk.next();
      walk.fail(film.id, 'measured_black_picture', 6, undefined, true);
    }

    const fresh = {
      ...HEVC,
      fileId: 'fresh',
    };

    // The session keeps a failure without waiting for the storage.
    await new Promise((resolve) => setTimeout(resolve, 0));

    const before = host.memory.find(fresh).picture?.reason;
    const walk = session(offerOf([fresh]));

    await walk.next();

    await walk.played(fresh.id, {
      reason: 'measured_smooth',
      atSeconds: 15,
      parts: ['picture'],
    });

    expect([before, host.memory.find(fresh).picture]).toEqual(['measured_black_picture', undefined]);
  });

  it('gives the versions of one playlist that are still open', async () => {
    const url = 'https://media.example.com/master.m3u8';
    const walk = session(offerOf([HEVC, H264].map((source) => ({
      ...source,
      url,
      variantUri: `${source.id}.m3u8`,
    }))));

    await walk.next();
    walk.fail('v:hevc', 'measured_black_picture', 5);
    const next = await walk.next();

    expect(next?.versions.map(({ id }) => id)).toEqual(['v:h264']);
  });

  it('gives the new list of a playlist when a better level of it opens', async () => {
    const url = 'https://media.example.com/master.m3u8';
    const [hevc, h264] = [HEVC, H264].map((source) => ({
      ...source,
      url,
      variantUri: `${source.id}.m3u8`,
    }));
    const walk = session(offerOf([hevc!, h264!]));
    const move = await walk.review('v:h264', url, [h264!]);

    expect(move?.versions?.map(({ id }) => id)).toEqual(['v:hevc', 'v:h264']);
    expect(await walk.review('v:h264', url, [hevc!, h264!])).toBeUndefined();
  });
});
