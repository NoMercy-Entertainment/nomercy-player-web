import type { PlaybackHost } from '../adapters/quality/playback-host';
import type { VideoVariant } from '../adapters/quality/variant-capabilities';
import { afterEach, expect, it, vi } from 'vitest';
import { playbackCapabilities } from '../adapters/quality/playback-capabilities';
import { browserPlaybackHost } from '../adapters/quality/playback-host';
import { panePixels, sizeAbrCeiling } from '../adapters/quality/size-policy';
import { failureRefusal, HDCP_REFUSAL } from '../adapters/quality/source-failure';
import { SourceJudge } from '../adapters/quality/source-judge';
import { VariantCapabilities } from '../adapters/quality/variant-capabilities';
import { rankVariants } from '../adapters/quality/variant-ranking';

const hd = {
  label: 'HD',
  index: 0,
  width: 1920,
  height: 1080,
  bitrate: 4000000,
  frameRate: 30,
  transferFunction: 'srgb',
  videoCodec: 'avc1.640028',
  soundCodecs: ['mp4a.40.2'],
  soundChannels: 2,
} as const satisfies VideoVariant;

const software = {
  ...hd,
  label: 'AV1',
  index: 1,
  videoCodec: 'av01.0.08M.08',
  bitrate: 2000000,
} as const satisfies VideoVariant;

const output = {
  widthPx: 1920,
  heightPx: 1080,
  hdr: false,
};

function host(overrides: Partial<PlaybackHost> = {}) {
  return {
    ...browserPlaybackHost(),
    decodingInfo: async ({ video }) => ({
      supported: true,
      smooth: true,
      powerEfficient: !video?.contentType.includes('av01'),
    }),
    ...overrides,
  } as const satisfies PlaybackHost;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// picture/software-decode-last
it('Hardware H.264 wins over smooth software AV1', async () => {
  const capabilities = new VariantCapabilities({ probe: host(), needsChip: true });
  const answered = await Promise.all([software, hd].map(async (variant) => ({
    ...variant,
    answer: await capabilities.ask(variant),
  })));
  const ranked = rankVariants(answered, output);

  expect(ranked[0]?.videoCodec).toBe(hd.videoCodec);
});

// picture/ceiling-true-output
it('A 1080p layout on a double density output leaves 4K available', () => {
  const ultra = {
    ...hd,
    label: '4K',
    index: 1,
    width: 3840,
    height: 2160,
  };
  const bounds = { width: 0, height: 0 };
  const pane = { getBoundingClientRect: () => bounds };

  const ceiling = () => {
    const { widthPx, heightPx } = panePixels(pane);

    return sizeAbrCeiling([hd, ultra], widthPx, heightPx);
  };

  vi.stubGlobal('devicePixelRatio', 2);
  expect(ceiling()).toBeNull();
  bounds.width = 960;
  bounds.height = 540;
  expect(ceiling()?.index).toBe(0);
  bounds.width = 1920;
  bounds.height = 1080;
  expect(ceiling()).toBeNull();
});

// picture/same-reason-name
it('Decode and output protection failures use the shared reason codes', () => {
  const failure = failureRefusal(
    { reason: 'measured_decode_error', atSeconds: 14 },
    { container: 'mp4', sound: [{ codec: 'Aac' }] },
    {},
  );

  expect(failure.verdict.reason).toBe('measured_decode_error');
  expect(HDCP_REFUSAL.verdict.reason).toBe('screen_hdcp_missing');
});

// picture/hdr-claim-proven
it('Only demonstrated HDR formats are advertised as shown', async () => {
  const screen = host({ screen: () => ({ ranges: ['hdr10'], mapsRange: false }) });
  const judge = new SourceJudge({ host: () => screen, needsChip: false });
  const { ranges } = await playbackCapabilities(judge);
  const proven = Object.entries(ranges)
    .filter(([, verdict]) => verdict.reason === 'screen_shows_range')
    .map(([name]) => name);

  expect(proven.sort()).toEqual(['hdr10', 'sdr']);
});

// picture/mp4-direct-play
it('Direct MP4 playback checks the container with its H.264 and AAC codecs', async () => {
  const probes: string[] = [];

  vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockImplementation((type) => {
    probes.push(type);

    return type.startsWith('video/mp4;') && type.includes('avc1')
      ? 'probably'
      : '';
  });

  const playback = host();
  const judge = new SourceJudge({ host: () => playback, needsChip: false });
  const { verdicts } = await judge.judge({
    id: 'episode',
    url: 'https://example.com/episode.mp4',
    container: 'mp4',
    sound: [{ codec: 'Aac', channels: 2 }],
    video: {
      codec: 'H264',
      width: hd.width,
      height: hd.height,
      frameRate: hd.frameRate,
      range: 'sdr',
    },
  });

  expect(probes).toContainEqual(expect.stringMatching(/^video\/mp4;.*avc1.*mp4a/));
  expect(verdicts.container?.reason).toBe('system_says_yes');
  expect(verdicts.sound_decoder?.answer).toBe('plays_well');
});

// picture/probe-answer-honest
it('A muxed stream gets separate probes and an unnamed container gets a trial', async () => {
  const questions: string[] = [];
  const playback = host({
    decodingInfo: async ({ video, audio }) => {
      questions.push([video?.contentType, audio?.contentType].filter(Boolean).join(','));

      return {
        supported: true,
        smooth: true,
        powerEfficient: true,
      };
    },
  });

  const capabilities = new VariantCapabilities({ probe: playback, needsChip: false });

  await capabilities.ask(hd);
  expect(questions).toContain('video/mp4; codecs="avc1.640028"');
  expect(questions).toContain('audio/mp4; codecs="mp4a.40.2"');
  expect(questions.some((type) => type.includes(','))).toBe(false);

  const judge = new SourceJudge({ host: () => playback, needsChip: false });
  const { verdicts } = await judge.judge({
    id: 'unknown',
    url: 'https://example.com/episode',
    container: 'other',
    sound: [{ codec: 'Aac' }],
  });

  expect(verdicts.container?.answer).toBe('not_known');
});
