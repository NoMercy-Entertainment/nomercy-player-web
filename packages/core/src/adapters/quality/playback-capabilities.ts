// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

import type { SourceJudge } from './source-judge';
import type {
  Container,
  SourceVersion,
  VideoFacts,
  VideoRange,
} from './source-offer';
import type { Part, Verdict } from './verdicts';
import { SOUND_CODECS, VIDEO_CODECS } from './codec-strings';
import { CONTAINERS, VIDEO_RANGES } from './source-offer';
import { SMALL_PICTURE } from './video-verdict';

export type NamedVerdicts = Readonly<Record<string, Verdict>>;

/** What this device plays, one verdict per name. A name without an answer is left out. */
export interface PlaybackCapabilities {
  containers: NamedVerdicts;
  /** Per video codec, asked with a small plain picture. */
  video: NamedVerdicts;
  /** What the screen does with each dynamic range. */
  ranges: NamedVerdicts;
  /** Per sound codec: can it be decoded. */
  sound: NamedVerdicts;
  /** Per sound codec: does it come out of the current output. */
  output: NamedVerdicts;
}

type AskedFacts = Partial<Pick<SourceVersion, 'video' | 'sound'>>;

const STREAM = 'hls_fmp4';
const FILE = 'mp4';

async function verdictIn(
  judge: SourceJudge,
  container: Container,
  facts: AskedFacts,
  part: Part,
): Promise<Verdict | undefined> {
  const { verdicts } = await judge.judge({
    id: container,
    url: '',
    container,
    sound: [],
    ...facts,
  });

  return verdicts[part];
}

/** A browser plays FLAC as a file and refuses it in a stream, so a no is asked again as a file. */
async function verdictOf(
  judge: SourceJudge,
  facts: AskedFacts,
  part: Part,
): Promise<Verdict | undefined> {
  const verdict = await verdictIn(judge, STREAM, facts, part);

  return verdict?.answer === 'no'
    ? verdictIn(judge, FILE, facts, part)
    : verdict;
}

async function named<Name extends string>(
  names: ReadonlyArray<Name>,
  answer: (name: Name) => Promise<Verdict | undefined>,
): Promise<NamedVerdicts> {
  const entries = await Promise.all(names.map(async (name) => {
    const verdict = await answer(name);

    return verdict
      ? [[name, verdict] as const]
      : [];
  }));

  return Object.fromEntries(entries.flat());
}

function pictureIn(range: VideoRange): VideoFacts {
  return {
    ...SMALL_PICTURE,
    codec: 'H265',
    bitDepth: 10,
    range,
    ...(range === 'dolbyvision'
      ? { hdrVersion: '8.1' }
      : {}),
  };
}

export async function playbackCapabilities(judge: SourceJudge): Promise<PlaybackCapabilities> {
  const soundPart = (part: Part) => (codec: string): Promise<Verdict | undefined> =>
    verdictOf(judge, { sound: [{ codec }] }, part);
  const [containers, video, ranges, sound, output] = await Promise.all([
    named(CONTAINERS.filter((name) => name !== 'other'), (container) =>
      verdictIn(judge, container, {}, 'container')),
    named(VIDEO_CODECS, (codec) =>
      verdictOf(judge, {
        video: {
          ...SMALL_PICTURE,
          codec,
        },
      }, 'video_decoder')),
    named(VIDEO_RANGES, (range) =>
      verdictIn(judge, STREAM, { video: pictureIn(range) }, 'screen')),
    named(SOUND_CODECS, soundPart('sound_decoder')),
    named(SOUND_CODECS, soundPart('sound_output')),
  ]);

  return {
    containers,
    video,
    ranges,
    sound,
    output,
  };
}
