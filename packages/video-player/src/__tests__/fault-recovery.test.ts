/**
 * A broken server, line or file ends with its true reason, or plays on.
 */

import type { PlayerError } from '@nomercy-entertainment/nomercy-player-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HlsFaultRecovery } from '../adapters/video-backend/hls-fault-recovery';
import { mp4FactsOf, PlainFileFault } from '../adapters/video-backend/plain-file-fault';
import { DEFAULT_RECOVERY_LIMITS } from '../adapters/video-backend/recovery-limits';

interface Escalation {
  code: string;
  reason: string;
}

function setup(isLoading = false) {
  const hls = { loadSource: vi.fn(), startLoad: vi.fn() };
  const element = {
    paused: false,
    ended: false,
    currentTime: 4,
    duration: 60,
  };
  const ends: Escalation[] = [];
  const warnings: PlayerError[] = [];
  const renewSignIn = vi.fn(async () => {});
  const openAgain = vi.fn();
  const recovery = new HlsFaultRecovery({
    openAgain,
    element: () => element,
    hls: () => hls,
    url: () => 'https://example.invalid/master.m3u8',
    isLoading: () => isLoading,
    escalate: (code, reason) => { ends.push({ code, reason }); },
    hold: () => { element.paused = true; },
    warn: (error) => { warnings.push(error); },
  });

  recovery.configure({
    renewSignIn,
    fetch: async () => { throw new Error('no line'); },
  });

  recovery.watch();

  return {
    recovery,
    hls,
    element,
    ends,
    warnings,
    renewSignIn,
    openAgain,
  };
}

/** A two second piece as hls.js holds it once it has read its timestamps. */
function readPiece(sn: number, endDTS: number) {
  return {
    sn,
    startDTS: 4,
    endDTS,
    tagList: [['INF', '2']],
  };
}

function playlistFailure(status: number, details = 'manifestLoadError') {
  return {
    fatal: true,
    type: 'networkError',
    details,
    response: { code: status },
  };
}

function pieceFailure(status: number, sn: number | string) {
  return {
    fatal: true,
    type: 'networkError',
    details: 'fragLoadError',
    response: { code: status },
    frag: {
      sn,
      type: 'main',
      gap: false,
      tagList: [] as string[][],
    },
  };
}

describe('faults of a stream', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it.each([
    ['nudges a frozen picture', undefined, 4.1],
    ['adds no nudge where hls.js already made one', 'bufferNudgeOnStall', 4],
  ])('%s', (_name, details, seconds) => {
    const { recovery, element } = setup();

    Object.assign(element, { buffered: {
      length: 1,
      start: () => 0,
      end: () => 20,
    } });

    if (details) {
      recovery.takes({
        fatal: false,
        type: 'mediaError',
        details,
      });
    }

    vi.advanceTimersByTime(5000);

    expect(element.currentTime).toBeCloseTo(seconds);
  });

  it('opens again, once, with a break at the piece where the timestamps jump', () => {
    const { recovery, openAgain } = setup();
    const listed = [1, 2, 3].map((sn) => ({ sn, cc: 0 }));

    recovery.entered(readPiece(2, 106));
    recovery.entered(readPiece(2, 106));
    recovery.listed(listed);

    expect(openAgain).toHaveBeenCalledTimes(1);
    expect(listed.map((piece) => piece.cc)).toEqual([0, 1, 1]);
  });

  it('leaves a piece of the listed length alone', () => {
    const { recovery, openAgain } = setup();

    recovery.entered(readPiece(2, 6.04));

    expect(openAgain).not.toHaveBeenCalled();
  });

  it('opens again where a piece lands far before its place in the playlist', () => {
    const { recovery, openAgain } = setup();
    const listed = [9, 10, 11].map((sn) => ({ sn, cc: 0 }));

    recovery.placed({
      sn: 9,
      playlistOffset: 18,
      startDTS: 18.02,
    });

    recovery.placed({
      sn: 10,
      playlistOffset: 20,
      startDTS: 8,
    });

    recovery.listed(listed);

    expect(openAgain).toHaveBeenCalledTimes(1);
    expect(listed.map((piece) => piece.cc)).toEqual([0, 1, 1]);
  });

  it('loads the main playlist again, and ends with a reason after the last try', async () => {
    const { recovery, hls, ends } = setup(true);

    for (let attempt = 0; attempt < 8; attempt++) {
      expect(recovery.takes(playlistFailure(0))).toBe(true);
      await vi.advanceTimersByTimeAsync(20_000);
    }

    expect(hls.loadSource).toHaveBeenCalledTimes(5);
    expect(hls.startLoad).not.toHaveBeenCalled();
    expect(ends[0]).toEqual({ code: 'manifestLoadError', reason: 'network_unreachable' });
  });

  // errors/obsolete-error
  it('reloading the same URL cancels an outstanding failure report', async () => {
    const { recovery, ends } = setup(true);
    const requests: string[] = [];

    recovery.configure({
      retryPolicy: { 'core:network/timeout': { attempts: 0 } },
      fetch: async (_url, options) => {
        requests.push(String(options?.method));
        await new Promise<void>((resolve) => setTimeout(resolve, 100));

        return new Response(null, { status: 404 });
      },
    });

    recovery.takes(playlistFailure(0));
    expect(requests).toEqual(['HEAD']);
    recovery.forget();
    recovery.watch();
    recovery.loaded();
    await vi.advanceTimersByTimeAsync(101);
    expect(ends).toEqual([]);
  });

  it('loads a media playlist again with startLoad', async () => {
    const { recovery, hls } = setup(true);

    recovery.takes(playlistFailure(0, 'levelLoadError'));
    await vi.advanceTimersByTimeAsync(1_000);

    expect(hls.startLoad).toHaveBeenCalledOnce();
  });

  it('ends a 403 playlist at once with access_denied', () => {
    const { recovery, ends } = setup(true);

    expect(recovery.takes(playlistFailure(403))).toBe(true);
    expect(ends).toEqual([{ code: 'manifestLoadError', reason: 'access_denied' }]);
  });

  it('ends an empty playlist', () => {
    const { recovery, ends } = setup();

    expect(recovery.takes({
      fatal: false,
      type: 'networkError',
      details: 'levelEmptyError',
    })).toBe(true);

    expect(ends[0]!.reason).toBe('source_corrupt');
  });

  it('skips one missing piece with a warning, and ends after three', () => {
    const { recovery, ends, warnings } = setup();
    const first = pieceFailure(404, 2);

    expect(recovery.takes(first)).toBe(true);
    expect(first.frag.gap).toBe(true);
    // Without the tag hls.js takes the mark back and asks for the piece again.
    expect(first.frag.tagList).toEqual([['GAP']]);
    expect(warnings[0]!.reason).toBe('source_missing');
    expect(ends).toHaveLength(0);

    recovery.takes(pieceFailure(404, 3));
    recovery.takes(pieceFailure(404, 4));

    expect(ends).toEqual([{ code: 'core:stream/media-absent', reason: 'source_missing' }]);
  });

  it('ends when a piece that is missing is the last one of a finished list', () => {
    const { recovery, ends, hls } = setup();

    const last = (sn: number) => {
      const failure = pieceFailure(404, sn);

      return {
        ...failure,
        frag: {
          ...failure.frag,
          level: 0,
        },
      };
    };

    Object.assign(hls, { levels: [{ details: { endSN: 3, live: false } }] });

    recovery.takes(last(3));

    expect(ends).toEqual([{ code: 'core:stream/media-absent', reason: 'source_missing' }]);
  });

  describe('a gap that ends the item, with good picture before it', () => {
    function ahead(gapStart: number) {
      const run = setup();

      Object.assign(run.element, {
        currentTime: 1,
        readyState: 4,
        buffered: {
          length: 1,
          start: () => 0,
          end: () => gapStart,
        },
      });

      Object.assign(run.hls, { levels: [{ details: { endSN: 3, live: false } }] });

      const piece = (sn: number, start: number) => {
        const failure = pieceFailure(404, sn);

        return {
          ...failure,
          frag: {
            ...failure.frag,
            level: 0,
            start,
            duration: 2,
          },
        };
      };

      return {
        ...run,
        piece,
      };
    }

    it.each([6, 24])('warns at once and ends when the playhead is at %i s', async (gapStart) => {
      const { recovery, element, ends, warnings, piece } = ahead(gapStart);

      recovery.takes(piece(3, gapStart));
      await vi.advanceTimersByTimeAsync(3_000);

      expect(warnings.map(({ code }) => code)).toEqual(['core:stream/media-absent']);
      expect(ends).toHaveLength(0);

      Object.assign(element, {
        currentTime: gapStart - 0.03,
        readyState: 2,
      });

      await vi.advanceTimersByTimeAsync(1_000);

      expect(ends).toEqual([{ code: 'core:stream/media-absent', reason: 'source_missing' }]);
    });

    it('ends the same way each time the playhead gets to the gap again', async () => {
      const { recovery, element, ends, piece } = ahead(6);

      recovery.takes(piece(3, 6));
      Object.assign(element, { currentTime: 6 });
      await vi.advanceTimersByTimeAsync(2_000);

      expect(ends).toHaveLength(1);

      Object.assign(element, { paused: false, currentTime: 1 });
      await vi.advanceTimersByTimeAsync(2_000);

      expect(ends).toHaveLength(1);

      Object.assign(element, { currentTime: 6 });
      await vi.advanceTimersByTimeAsync(2_000);

      expect(ends).toHaveLength(2);

      recovery.forget();
      Object.assign(element, { paused: false });
      await vi.advanceTimersByTimeAsync(2_000);

      expect(ends).toHaveLength(2);
    });

    it('lets the viewer go past a gap that has good pieces behind it', async () => {
      const { recovery, element, hls, ends, piece } = ahead(4);

      Object.assign(hls, { levels: [{ details: { endSN: 20, live: false } }] });
      recovery.takes(piece(3, 4));
      recovery.takes(piece(4, 6));
      recovery.takes(piece(5, 8));
      Object.assign(element, { currentTime: 30 });
      await vi.advanceTimersByTimeAsync(2_000);

      expect(ends).toHaveLength(0);

      Object.assign(element, { currentTime: 5 });
      await vi.advanceTimersByTimeAsync(1_000);

      expect(ends).toHaveLength(1);
    });

    it('counts a piece after a gap at its first refusal, which hls.js never asks again', async () => {
      const { recovery, element, hls, ends, piece } = ahead(4);
      const asked = (sn: number) => ({
        ...piece(sn, 4 + (sn - 3) * 2),
        fatal: false,
      });

      Object.assign(hls, { levels: [{ details: { endSN: 20, live: false } }] });
      recovery.takes(asked(3));
      recovery.takes(asked(3));
      recovery.takes(asked(4));
      recovery.takes(asked(5));
      Object.assign(element, { currentTime: 4 });
      await vi.advanceTimersByTimeAsync(1_000);

      expect(ends).toEqual([{ code: 'core:stream/media-absent', reason: 'source_missing' }]);
    });

    it('ends where the first of the missing last pieces starts', async () => {
      const { recovery, element, ends, piece } = ahead(4);

      recovery.takes(piece(2, 4));
      recovery.takes(piece(3, 6));
      await vi.advanceTimersByTimeAsync(1_000);

      expect(ends).toHaveLength(0);

      Object.assign(element, { currentTime: 4 });
      await vi.advanceTimersByTimeAsync(1_000);

      expect(ends).toHaveLength(1);
    });
  });

  it('gives a piece hls.js can still try elsewhere one more try, then skips it', () => {
    const { recovery, warnings, ends } = setup();
    const piece = () => ({ ...pieceFailure(404, 2), fatal: false });

    expect(recovery.takes(piece())).toBe(false);
    expect(recovery.takes(piece())).toBe(true);
    expect(warnings[0]!.reason).toBe('source_missing');

    const init = () => ({ ...pieceFailure(404, 'initSegment'), fatal: false });

    recovery.takes(init());
    expect(recovery.takes(init())).toBe(true);
    expect(ends[0]!.reason).toBe('source_missing');
  });

  it('ends when a piece it left out is asked for again', () => {
    const { recovery, ends } = setup();

    // A missing init piece reaches the app under the number of the piece that needs it.
    recovery.takes(pieceFailure(404, 0));
    recovery.takes(pieceFailure(404, 0));

    expect(ends[0]!.reason).toBe('source_missing');
  });

  it('starts after a missing first piece, where nothing is loaded yet', () => {
    const { recovery, hls } = setup(true);
    const first = pieceFailure(404, 0);

    recovery.takes({
      ...first,
      frag: {
        ...first.frag,
        start: 0,
        duration: 4,
      },
    });

    expect(hls.startLoad).toHaveBeenCalledWith(4);
  });

  it('does not count a new request as bytes from the line', async () => {
    const { recovery, ends, warnings } = setup();

    for (let second = 0; second < 150; second++) {
      const request = new EventTarget();

      recovery.track(request);
      request.dispatchEvent(new Event('progress'));
      request.dispatchEvent(new Event('loadend'));
      await vi.advanceTimersByTimeAsync(1_000);
    }

    expect(warnings).toHaveLength(0);
    expect(ends[0]!.reason).toBe('network_unreachable');
  });

  describe('a piece of a source that is being made now', () => {
    function made() {
      const run = setup();

      run.recovery.configure({ isMadeNow: () => true });

      return run;
    }

    it('is asked for again and not skipped', async () => {
      const { recovery, hls, warnings, ends } = made();
      const failure = pieceFailure(404, 7);

      expect(recovery.takes(failure)).toBe(true);
      await vi.advanceTimersByTimeAsync(2_000);

      expect(hls.startLoad).toHaveBeenCalledTimes(1);
      expect(failure.frag.gap).toBe(false);
      expect([warnings, ends]).toEqual([[], []]);
    });

    it('is left to hls.js while hls.js still asks', () => {
      const { recovery } = made();

      expect(recovery.takes({ ...pieceFailure(404, 7), fatal: false })).toBe(false);
    });

    it('is a lost piece after noLineSeconds', async () => {
      const { recovery, warnings } = made();
      const failure = pieceFailure(404, 7);

      recovery.takes(failure);
      await vi.advanceTimersByTimeAsync(DEFAULT_RECOVERY_LIMITS.noLineSeconds * 1_000);
      recovery.takes(failure);

      expect(failure.frag.gap).toBe(true);
      expect(warnings.map((warning) => warning.reason)).toEqual(['source_missing']);
    });

    it('that is gone for good (410) is lost at once', () => {
      const { recovery } = made();
      const failure = pieceFailure(410, 7);

      recovery.takes(failure);

      expect(failure.frag.gap).toBe(true);
    });
  });

  it('ends a missing init piece at once', () => {
    const { recovery, ends } = setup();

    recovery.takes(pieceFailure(404, 'initSegment'));

    expect(ends[0]!.reason).toBe('source_missing');
  });

  it('asks for a new sign-in on a 401 halfway, and ends within 45 s', async () => {
    const { recovery, ends, renewSignIn } = setup();

    expect(recovery.takes(pieceFailure(401, 2))).toBe(true);
    await vi.advanceTimersByTimeAsync(46_000);

    expect(renewSignIn).toHaveBeenCalledOnce();
    expect(ends).toEqual([{ code: 'core:auth/unauthenticated', reason: 'access_denied' }]);
  });

  it('ends a piece that never answers within 60 s', async () => {
    const { recovery, ends } = setup();

    recovery.track(new EventTarget());
    await vi.advanceTimersByTimeAsync(50_000);

    expect(ends[0]!.reason).toBe('network_unreachable');
  });

  // line/live-no-progress
  it('live playlist updates cannot keep a stalled media request alive', async () => {
    const { recovery, element, ends } = setup();

    element.duration = Number.POSITIVE_INFINITY;
    recovery.track(new EventTarget());

    for (let sequence = 1; sequence <= 30; sequence++) {
      const request = Object.assign(new EventTarget(), {
        status: 200,
        responseURL: 'https://example.com/live.m3u8',
      });

      recovery.track(request);
      request.dispatchEvent(new ProgressEvent('progress', { loaded: 200 }));
      request.dispatchEvent(new Event('load'));
      request.dispatchEvent(new Event('loadend'));
      recovery.listed([{ sn: sequence, cc: 0 }]);
      await vi.advanceTimersByTimeAsync(2_000);
    }

    expect(ends.map(({ reason }) => reason)).toEqual(['network_unreachable']);
  });

  it('waits more than two minutes for a line that is away', async () => {
    const { ends } = setup();

    await vi.advanceTimersByTimeAsync(130_000);
    expect(ends).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(20_000);
    expect(ends[0]!.reason).toBe('network_unreachable');
  });

  it('gives a line that is away its full time, also with a new try under way', async () => {
    const { recovery, ends } = setup();
    const lost = new EventTarget();

    recovery.track(lost);
    lost.dispatchEvent(new Event('error'));
    lost.dispatchEvent(new Event('loadend'));
    recovery.track(new EventTarget());

    await vi.advanceTimersByTimeAsync(130_000);
    expect(ends).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(20_000);
    expect(ends[0]!.reason).toBe('network_unreachable');
  });

  it('says once that a slow line is too slow, and keeps going', async () => {
    const { recovery, ends, warnings } = setup();
    const request = new EventTarget();

    recovery.track(request);

    for (let second = 0; second < 90; second++) {
      request.dispatchEvent(Object.assign(new Event('progress'), { loaded: second + 1 }));
      await vi.advanceTimersByTimeAsync(1_000);
    }

    expect(warnings.map(({ reason }) => reason)).toEqual(['line_too_slow']);
    expect(ends).toHaveLength(0);
  });

  describe('a picture that stands while nothing more is asked', () => {
    /** One request that brought bytes and ended with `status`. */
    function answered(recovery: HlsFaultRecovery, status = 200): void {
      const request = Object.assign(new EventTarget(), { status });

      recovery.track(request);
      request.dispatchEvent(Object.assign(new Event('progress'), { loaded: 1 }));
      request.dispatchEvent(new Event('load'));
      request.dispatchEvent(new Event('loadend'));
    }

    it.each([
      ['in the middle', { currentTime: 4.98, duration: 8.1 }],
      ['at the end of the title, still waiting', {
        currentTime: 8.02,
        duration: 8.1,
        readyState: 2,
      }],
    ])('is told and then ends, %s', async (_place, state) => {
      const { recovery, element, ends, warnings } = setup();

      Object.assign(element, state);
      answered(recovery);
      await vi.advanceTimersByTimeAsync(8_000);

      expect(warnings.map(({ code, reason }) => [code, reason])).toEqual([['core:media/stalled', 'source_corrupt']]);
      expect(ends).toHaveLength(0);

      await vi.advanceTimersByTimeAsync(40_000);

      expect(ends).toEqual([{ code: 'core:media/stalled', reason: 'source_corrupt' }]);
    });

    it.each([404, 410])('is told and ends after a %i that nothing follows', async (status) => {
      const { recovery, ends, warnings } = setup();

      answered(recovery, status);
      await vi.advanceTimersByTimeAsync(8_000);

      expect(warnings.map(({ code }) => code)).toEqual(['core:media/stalled']);

      await vi.advanceTimersByTimeAsync(40_000);

      expect(ends).toEqual([{ code: 'core:media/stalled', reason: 'source_corrupt' }]);
    });

    it('waits while a refused piece is still being asked for', async () => {
      const { recovery, ends } = setup();

      for (let round = 0; round < 8; round++) {
        answered(recovery, 404);
        await vi.advanceTimersByTimeAsync(15_000);
      }

      expect(ends).toHaveLength(0);
    });

    it('keeps the time of a line after a refused request', async () => {
      const { recovery, ends, warnings } = setup();

      answered(recovery, 503);
      await vi.advanceTimersByTimeAsync(130_000);

      expect([warnings, ends]).toEqual([[], []]);
    });

    // line/paused-stall line/paused
    it('a viewer can leave the movie paused past every stall deadline', async () => {
      const { recovery, element, ends, warnings } = setup();

      answered(recovery);
      element.paused = true;
      await vi.advanceTimersByTimeAsync(150_000);
      expect([warnings, ends]).toEqual([[], []]);
    });

    // line/pause-cancels
    it('pausing after a stall warning cancels the pending failure', async () => {
      const { recovery, element, ends, warnings } = setup();

      answered(recovery);
      await vi.advanceTimersByTimeAsync(8_000);
      expect(warnings.map(({ code }) => code)).toEqual(['core:media/stalled']);
      element.paused = true;
      await vi.advanceTimersByTimeAsync(150_000);
      expect(ends).toEqual([]);
    });

    // line/progress-resets-stall
    it('playback progress gives the next stall its full timeout', async () => {
      const { recovery, element, ends } = setup();

      answered(recovery);
      await vi.advanceTimersByTimeAsync(40_000);
      element.currentTime += 1;
      await vi.advanceTimersByTimeAsync(44_000);
      expect(ends).toEqual([]);
      await vi.advanceTimersByTimeAsync(3_000);
      expect(ends).toEqual([{ code: 'core:media/stalled', reason: 'source_corrupt' }]);
    });

    // errors/overrun
    it('a clock running past the film duration eventually ends or reports a failure', async () => {
      const { recovery, element, ends } = setup();

      answered(recovery);

      for (let second = 1; second <= 150; second++) {
        element.currentTime = element.duration + second;
        await vi.advanceTimersByTimeAsync(1_000);
      }

      expect(element.ended || ends.length === 1).toBe(true);
    });

    it('says nothing of a picture that stands at its real end', async () => {
      const { recovery, element, ends, warnings } = setup();

      Object.assign(element, {
        currentTime: 8,
        duration: 8.1,
        readyState: 4,
      });

      answered(recovery);
      await vi.advanceTimersByTimeAsync(150_000);

      expect([warnings, ends]).toEqual([[], []]);
    });
  });

  describe('a piece that adds nothing to what is buffered', () => {
    function empty(start: number) {
      return {
        fatal: false,
        type: 'mediaError',
        details: 'bufferAppendNoProgress',
        frag: {
          sn: 3,
          type: 'main',
          start,
          duration: 2,
        },
      };
    }

    it('opens the stream again, once, when it still has to be played', () => {
      const { recovery, openAgain } = setup();

      recovery.takes(empty(6));
      recovery.reset();
      recovery.takes(empty(6));

      expect(openAgain).toHaveBeenCalledTimes(1);
    });

    it('is left alone when the viewer is past it', () => {
      const { recovery, openAgain } = setup();

      recovery.takes(empty(0));

      expect(openAgain).not.toHaveBeenCalled();
    });

    // hls.js also says this for a full piece that was buffered before, on a slow line or a quality switch.
    it.each([
      ['all of it', 8],
      ['all but its last frames', 7.9],
    ])('is left alone when the buffer holds %s', (_name, end) => {
      const { recovery, openAgain, element } = setup();

      Object.assign(element, {
        buffered: {
          length: 1,
          start: () => 0,
          end: () => end,
        },
      });

      recovery.takes(empty(6));

      expect(openAgain).not.toHaveBeenCalled();
    });

    it('opens the stream again when the buffer stops before it', () => {
      const { recovery, openAgain, element } = setup();

      Object.assign(element, {
        buffered: {
          length: 1,
          start: () => 0,
          end: () => 6,
        },
      });

      recovery.takes(empty(6));

      expect(openAgain).toHaveBeenCalledTimes(1);
    });
  });
});

function box(type: string, size: number, length = size): Uint8Array {
  const bytes = new Uint8Array(length);

  new DataView(bytes.buffer).setUint32(0, size);
  bytes.set([...type].map((char) => char.charCodeAt(0)), 4);

  return bytes;
}

describe('a plain file', () => {
  const file = (bytes: Uint8Array) => async (_url: string, init?: RequestInit) => {
    const from = Number(/bytes=(\d+)-/.exec(new Headers(init?.headers).get('range') ?? '')![1]);
    const part = bytes.slice(from, from + 262_144);

    return new Response(part, {
      status: 206,
      headers: { 'Content-Range': `bytes ${from}-${from + part.length - 1}/${bytes.length}` },
    });
  };

  const factsOf = (...boxes: Uint8Array[]) => mp4FactsOf(
    'https://example.invalid/a.mp4',
    file(new Uint8Array(boxes.flatMap((one) => [...one]))),
  );

  it('is cut off when a box runs past the end of the file', async () => {
    await expect(factsOf(box('ftyp', 16), box('mdat', 5_000, 16))).resolves
      .toEqual({ isCutOff: true, isProtected: false });

    await expect(factsOf(box('ftyp', 16), box('mdat', 16))).resolves
      .toEqual({ isCutOff: false, isProtected: false });
  });

  it('is protected when its index names an encrypted track, also behind the media', async () => {
    const index = box('moov', 24);

    index.set([...'encv'].map((char) => char.charCodeAt(0)), 16);

    await expect(factsOf(box('ftyp', 16), box('mdat', 300_000), index)).resolves
      .toEqual({ isCutOff: false, isProtected: true });
  });

  // The order Chromium gives for a file with one key frame: every place decodes the damage again.
  it('ends before the end of the file when each jump breaks again', async () => {
    const element = {
      currentTime: 2.92,
      duration: 8,
      mediaKeys: null,
      load: () => {},
      play: async () => {},
    };
    const places: number[] = [];
    const ended: unknown[] = [];
    const fault = new PlainFileFault({
      element: () => element,
      url: () => 'https://example.invalid/a.mp4',
      limits: () => DEFAULT_RECOVERY_LIMITS,
      fetch: () => async () => new Response(null, { status: 200 }),
      isOffered: () => false,
      isPlayWanted: () => true,
      end: (reason, part) => ended.push([reason, part]),
      warn: () => places.push(element.currentTime),
    });

    for (let failure = 0; failure < 3; failure++) {
      await fault.decodeFailed('Failed to send audio packet for decoding');
    }

    expect([element.currentTime, ended]).toEqual([5.92, [['measured_decode_error', 'sound_decoder']]]);
    expect(places).toHaveLength(2);
  });
});
