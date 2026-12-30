import type { AudioGraphPlugin, MixerPlugin } from '@nomercy-entertainment/nomercy-player-core';
import type { Page, TestInfo } from '@playwright/test';
import type { NMMusicPlayer } from '../src/index';
import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { expect, test } from '@playwright/test';

interface Block {
  left: number;
  right: number;
  frequency: number;
  frames: number;
}

declare global {
  interface Window {
    playerWA: NMMusicPlayer;
    playerBasic: NMMusicPlayer;
    blocks: Block[];
    tap: AudioWorkletNode;
  }
}

// A silent output keeps the tap running without doubling what reaches the speakers.
const meter = `
class Meter extends AudioWorkletProcessor {
  process([input]) {
    const [left, right = left] = input;
    if (!left) return true;
    const peak = (channel) => Math.max(...channel.map(Math.abs));
    let crossings = 0;
    for (const sample of left) {
      if (sample > 0 && this.previous <= 0) crossings++;
      this.previous = sample;
    }
    this.port.postMessage({
      left: peak(left),
      right: peak(right),
      frequency: crossings * sampleRate / left.length,
      frames: left.length,
    });
    return true;
  }
}
registerProcessor('meter', Meter);`;

function tone(info: TestInfo, file: string, ...options: string[]): Buffer {
  const path = info.outputPath(file);

  execFileSync(process.env['NOMERCY_FFMPEG'] ?? 'ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'sine=frequency=440:sample_rate=48000:duration=2',
    ...options,
    path,
  ], { timeout: 10_000 });

  return readFileSync(path);
}

async function mount(page: Page, graph = false): Promise<void> {
  await page.goto('/e2e/fixture-audio.html');

  await page.evaluate(async ({ meter, graph }) => {
    const player = graph
      ? window.playerWA
      : window.playerBasic;

    await player.ready();

    const context = player.audioContext() ?? new AudioContext({ sampleRate: 48_000 });
    const output = graph
      ? player.getPluginById<AudioGraphPlugin>('audio-graph')?.outputNode()
      : context.createMediaElementSource(player.backend().mediaElement());

    if (!output)
      throw new Error('Missing audio output');

    const script = URL.createObjectURL(new Blob([meter], { type: 'text/javascript' }));

    await context.audioWorklet.addModule(script);
    URL.revokeObjectURL(script);
    window.blocks = [];
    window.tap = new AudioWorkletNode(context, 'meter');

    window.tap.port.onmessage = (event: MessageEvent<Block>) => {
      window.blocks.push(event.data);
    };

    output.connect(window.tap);

    if (!graph) {
      output.connect(context.destination);
    }

    window.tap.connect(context.destination);
    await context.resume();
  }, {
    meter,
    graph,
  });
}

async function play(page: Page, bytes: Buffer, type: string, graph = false): Promise<void> {
  await mount(page, graph);

  await page.evaluate(async ({ data, type, graph }) => {
    const player = graph
      ? window.playerWA
      : window.playerBasic;
    const binary = atob(data);
    const bytes = Uint8Array.from(binary, (character) =>
      character.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type }));

    await player.backend().load(url);
    await player.backend().play();
  }, {
    data: bytes.toString('base64'),
    type,
    graph,
  });
}

async function finish(page: Page): Promise<Block[]> {
  await page.waitForFunction(() => window.playerBasic.backend().mediaElement().ended);

  return page.evaluate(() => window.blocks);
}

function audible(blocks: Block[]): Block[] {
  return blocks.filter((block) => block.left > 0.01);
}

function seconds(blocks: Block[]): number {
  return blocks.reduce((total, block) => total + block.frames, 0) / 48_000;
}

async function checkSong(page: Page, bytes: Buffer, type: string): Promise<void> {
  await play(page, bytes, type);

  const blocks = await finish(page);
  const sound = audible(blocks);

  expect(seconds(sound)).toBeGreaterThan(1.95);
  expect(seconds(sound)).toBeLessThan(2.05);
  expect(audible(blocks.slice(-40)).length).toBeGreaterThan(5);
}

// sound/aac-rate
test('a 24 kHz AAC core plays at the intended speed after doubling', async ({ page }, info) => {
  const bytes = tone(info, 'tone.m4a', '-ar', '24000', '-ac', '2', '-c:a', 'aac', '-b:a', '32k');
  const config = bytes.indexOf(Buffer.from('131056e500', 'hex'), bytes.indexOf('esds'));

  // AudioSpecificConfig: signal SBR explicitly, with a 24 kHz stereo LC core and
  // 48 kHz output. No high band is needed to measure the doubling of the clock.
  expect(config).toBeGreaterThan(0);
  Buffer.from('2b11880000', 'hex').copy(bytes, config);

  await play(page, bytes, 'audio/mp4');

  const signal = audible(await finish(page));

  expect(Math.abs(seconds(signal) - 2)).toBeLessThan(0.1);
  expect(Math.abs(pitch(signal) - 440)).toBeLessThan(8);
});

// sound/flac
test('FLAC produces sound through the end', async ({ page }, info) => {
  await checkSong(page, tone(info, 'tone.flac'), 'audio/flac');
});

// sound/opus
test('Opus produces sound through the end', async ({ page }, info) => {
  await checkSong(page, tone(info, 'tone.opus', '-c:a', 'libopus'), 'audio/ogg');
});

// sound/container-audio
test('Opus stays audible inside a video container', async ({ page }, info) => {
  const video = tone(
    info,
    'tone.webm',
    '-f',
    'lavfi',
    '-i',
    'color=size=64x64:duration=2',
    '-c:v',
    'libvpx',
    '-c:a',
    'libopus',
  );

  await checkSong(page, video, 'video/webm');
});

function mp3(info: TestInfo): Buffer {
  return tone(info, 'tone.mp3', '-c:a', 'libmp3lame', '-b:a', '128k', '-id3v2_version', '0');
}

// sound/mp3-padding
test('MP3 duration excludes the delay and padding recorded in the index', async ({ page }, info) => {
  const bytes = mp3(info);

  expect(bytes.indexOf('Info')).toBe(21);
  await play(page, bytes, 'audio/mpeg');

  const duration = await page.evaluate(() => window.playerBasic.duration());

  expect(Math.abs(duration - 2)).toBeLessThan(0.001);
});

// sound/mp3-damaged-index
test('MP3 still plays after its seek table is cut short', async ({ page }, info) => {
  const bytes = mp3(info);

  // A 32 kb/s MPEG-1 frame holds 96 bytes, too few for the declared 100-byte table.
  expect(bytes.indexOf('Info')).toBe(21);
  expect(bytes.readUInt32BE(25) & 4).toBe(4);
  bytes[2] = 0x14;
  const damaged = Buffer.concat([bytes.subarray(0, 96), bytes.subarray(384)]);

  await checkSong(page, damaged, 'audio/mpeg');
});

// sound/trim
test('MP3 encoder priming and end padding do not extend the rendered signal', async ({
  page,
}, info) => {
  await play(page, mp3(info), 'audio/mpeg');

  const blocks = await finish(page);
  const first = blocks.findIndex((block) => block.left > 0.01);
  const tail = [...blocks].reverse().findIndex((block) => block.left > 0.01);
  const end = blocks.length - tail - 1;
  const span = seconds(blocks.slice(first, end + 1));

  expect(Math.abs(span - 2)).toBeLessThan(0.006);
});

// sound/wav-padding
test('odd WAV metadata and trailing bytes stay silent', async ({ page }, info) => {
  const wave = tone(info, 'tone.wav', '-bitexact');
  const junk = Buffer.from([74, 85, 78, 75, 3, 0, 0, 0, 255, 127, 255, 0]);
  const padded = Buffer.concat([wave.subarray(0, 12), junk, wave.subarray(12)]);

  padded.writeUInt32LE(padded.length - 8, 4);
  await play(page, Buffer.concat([padded, Buffer.alloc(9600, 0x70)]), 'audio/wav');

  const blocks = await finish(page);

  expect(Math.max(...blocks.map((block) => block.left))).toBeLessThan(0.14);
  expect(seconds(audible(blocks))).toBeCloseTo(2, 2);
});

function pageEnd(bytes: Buffer, start: number): number {
  const count = bytes.readUInt8(start + 26);
  const sizes = bytes.subarray(start + 27, start + 27 + count);

  return start + 27 + count + sizes.reduce((sum, size) => sum + size, 0);
}

// Ogg uses the non-reflected CRC polynomial, including the page header with a zero checksum.
function renumber(bytes: Buffer, sequence: number): Buffer {
  const page = Buffer.from(bytes);

  page.writeUInt32LE(sequence, 18);
  page.writeUInt32LE(0, 22);
  let checksum = 0;

  for (const byte of page) {
    checksum ^= byte << 24;

    for (let i = 0; i < 8; i++) {
      checksum = checksum < 0
        ? (checksum << 1) ^ 0x04C11DB7
        : checksum << 1;
    }
  }

  page.writeUInt32LE(checksum >>> 0, 22);

  return page;
}

// sound/ogg-header
test('a repeated Opus header does not interrupt the song', async ({ page }, info) => {
  const bytes = tone(info, 'repeat.ogg', '-c:a', 'libopus');
  const pages: Buffer[] = [];

  for (let start = 0; start < bytes.length;) {
    const end = pageEnd(bytes, start);

    pages.push(bytes.subarray(start, end));
    start = end;
  }

  const header = Buffer.from(pages[0]!);

  expect(header.indexOf('OpusHead')).toBe(28);
  expect(pages.length).toBeGreaterThan(3);
  header[5] = 0;
  pages[2]!.copy(header, 6, 6, 14);
  pages.splice(3, 0, header);

  await checkSong(page, Buffer.concat(pages.map(renumber)), 'audio/ogg');
});

async function rate(page: Page, value: number): Promise<void> {
  await page.evaluate(async (value) => {
    await window.playerBasic.playbackRate(value);
    window.blocks = [];
  }, value);
}

async function sample(page: Page): Promise<Block[]> {
  // The mixer ramps with a 20 ms time constant. Leave at least ten before measuring.
  await page.waitForFunction(() => window.blocks.length >= 180);

  return page.evaluate(() => window.blocks.slice(-90));
}

function pitch(blocks: Block[]): number {
  return blocks.reduce((sum, block) => sum + block.frequency, 0) / blocks.length;
}

// sound/pitch-audible
test('faster playback keeps the tone at its original pitch', async ({ page }, info) => {
  await play(page, tone(info, 'pitch.wav'), 'audio/wav');
  await rate(page, 1.5);

  const blocks = await sample(page);
  const speed = await page.evaluate(() => window.playerBasic.backend().mediaElement().playbackRate);

  expect(speed).toBe(1.5);
  expect(Math.abs(pitch(blocks) - 440)).toBeLessThan(8);
});

// sound/speed-reset
test('normal speed restores the original pitch and level', async ({ page }, info) => {
  await play(page, tone(info, 'reset.wav'), 'audio/wav');
  const before = await sample(page);

  await rate(page, 1.5);
  await sample(page);
  await rate(page, 1);

  const after = await sample(page);
  const speed = await page.evaluate(() => window.playerBasic.backend().mediaElement().playbackRate);

  expect(speed).toBe(1);
  expect(Math.abs(pitch(after) - pitch(before))).toBeLessThan(8);
  expect(after.every((block) => Math.abs(block.left - 0.125) < 0.002)).toBe(true);
});

// sound/rapid-speed
test('rapid speed changes leave audio playing through the end', async ({ page }, info) => {
  await play(page, tone(info, 'rapid.wav'), 'audio/wav');
  await sample(page);

  await page.evaluate(async () => {
    for (let i = 0; i < 30; i++) {
      await window.playerBasic.playbackRate(i % 2
        ? 1.25
        : 0.75);
    }

    window.blocks = [];
  });

  const blocks = await finish(page);

  expect(seconds(audible(blocks))).toBeGreaterThan(0.7);
  expect(await page.evaluate(() => window.playerBasic.playbackRate())).toBe(1.25);
});

async function balance(page: Page, position: number): Promise<number[]> {
  await page.evaluate((position) => {
    const mixer = window.playerWA.getPluginById<MixerPlugin>('mixer');

    if (!mixer)
      throw new Error('Missing mixer');

    mixer.pan(position);
    window.blocks = [];
  }, position);

  const blocks = await sample(page);

  return [
    Math.max(...blocks.map((block) => block.left)),
    Math.max(...blocks.map((block) => block.right)),
  ];
}

// sound/stereo
test('moving balance transfers sound between speakers', async ({ page }, info) => {
  await play(page, tone(info, 'pan.wav'), 'audio/wav', true);
  const left = await balance(page, -1);
  const right = await balance(page, 1);

  expect(left[0]).toBeGreaterThan(0.01);
  expect(left[1]).toBeLessThan(0.001);
  expect(right[0]).toBeLessThan(0.001);
  expect(right[1]).toBeGreaterThan(0.01);
});

// sound/processor-bypass
test('removing a silencing effect restores sound through the mixer', async ({ page }, info) => {
  await play(page, tone(info, 'effect.wav'), 'audio/wav', true);
  const muted = await page.evaluate(async () => {
    const graph = window.playerWA.getPluginById<AudioGraphPlugin>('audio-graph');

    if (!graph)
      throw new Error('Missing audio graph');

    const gain = graph.outputNode().context.createGain();

    gain.gain.value = 0;
    graph.pre(gain);
    graph.outputNode().connect(window.tap);
    window.blocks = [];

    while (window.blocks.length < 60 && !window.playerWA.backend().mediaElement().ended) {
      await new Promise(requestAnimationFrame);
    }

    const level = Math.max(...window.blocks.slice(-30).map((block) => block.left));

    graph.removeEffect(gain);
    graph.outputNode().connect(window.tap);

    return level;
  });

  expect(muted).toBe(0);
  expect((await balance(page, 0))[0]).toBeGreaterThan(0.01);
});

async function starve(page: Page, info: TestInfo, speed: number): Promise<number> {
  const bytes = tone(info, 'clusters.webm', '-c:a', 'libopus', '-cluster_time_limit', '700');
  const marker = Buffer.from([0x1F, 0x43, 0xB6, 0x75]);
  const second = bytes.indexOf(marker, bytes.indexOf(marker) + marker.length);

  expect(second).toBeGreaterThan(0);
  await mount(page);

  return page.evaluate(async ({ data, second, speed }) => {
    const player = window.playerBasic;
    const element = player.backend().mediaElement();
    const source = new MediaSource();
    const bytes = Uint8Array.from(atob(data), (character) =>
      character.charCodeAt(0));
    const opened = new Promise<void>((resolve) => {
      source.onsourceopen = () => resolve();
    });
    const loading = player.backend().load(URL.createObjectURL(source));

    await opened;
    const buffer = source.addSourceBuffer('audio/webm; codecs="opus"');

    buffer.appendBuffer(bytes.slice(0, second));
    await loading;
    await player.playbackRate(speed);
    await player.backend().play();

    await new Promise<void>((resolve) => {
      element.onwaiting = () => resolve();
    });

    window.resumeSong = (replacement) => {
      buffer.onupdateend = () => source.endOfStream();

      if (replacement) {
        buffer.mode = 'sequence';
        buffer.timestampOffset = element.buffered.end(0);

        buffer.appendBuffer(Uint8Array.from(atob(replacement), (character) =>
          character.charCodeAt(0)));

        return;
      }

      buffer.appendBuffer(bytes.slice(second));
    };

    return element.buffered.end(0);
  }, {
    data: bytes.toString('base64'),
    second,
    speed,
  });
}

declare global {
  interface Window {
    resumeSong: (replacement?: string) => void;
  }
}

// sound/clock-underrun
test('the clock stops at the last buffered sample when sound runs out', async ({ page }, info) => {
  const end = await starve(page, info, 1);
  const stopped = await page.evaluate(() => window.playerBasic.time());

  await page.evaluate(() => {
    window.blocks = [];
  });

  const silence = await sample(page);
  const later = await page.evaluate(() => window.playerBasic.time());

  expect(end).toBeGreaterThan(0.5);
  expect(Math.abs(stopped - end)).toBeLessThan(0.04);
  expect(audible(silence)).toHaveLength(0);
  expect(later).toBeCloseTo(stopped, 3);
});

// sound/buffer-rate
test('playback resumes at the chosen speed after buffering', async ({ page }, info) => {
  const end = await starve(page, info, 1.5);

  await page.evaluate(() => {
    window.blocks = [];
    window.resumeSong();
  });

  const resumed = await finish(page);
  const speed = await page.evaluate(() => window.playerBasic.backend().mediaElement().playbackRate);

  expect(speed).toBe(1.5);
  expect(Math.abs(seconds(audible(resumed)) * 1.5 - (2 - end))).toBeLessThan(0.1);
});

async function resetOutput(page: Page): Promise<void> {
  const routes = await page.evaluate(async () => {
    const context = window.tap.context;

    if (!(context instanceof AudioContext))
      throw new TypeError('Expected live output');

    if (!('setSinkId' in context) || typeof context.setSinkId !== 'function')
      throw new Error('Audio sink selection is unavailable');

    await context.setSinkId({ type: 'none' });
    await context.resume();
    const silent = 'sinkId' in context && typeof context.sinkId === 'object';

    return [silent, context.state === 'running'];
  });

  expect(routes).toEqual([true, true]);
}

// sound/clock-reset
test('resetting output keeps the displayed position continuous', async ({ page }, info) => {
  await play(page, tone(info, 'clock.wav'), 'audio/wav');
  await page.waitForFunction(() => window.playerBasic.time() >= 0.4);
  const before = await page.evaluate(() => window.playerBasic.time());

  await resetOutput(page);
  const after = await page.evaluate(() => window.playerBasic.time());

  expect(after).toBeGreaterThanOrEqual(before);
  expect(after - before).toBeLessThan(0.35);
  await page.waitForFunction((after) => window.playerBasic.time() > after + 0.2, after);
  expect(seconds(audible(await finish(page)))).toBeCloseTo(2, 1);
});

// sound/format-reset
test('playback survives an output reset with a new rate and channel count', async ({
  page,
}, info) => {
  const stereo = tone(info, 'stereo.webm', '-ac', '2', '-c:a', 'libopus');
  const end = await starve(page, info, 1);

  await resetOutput(page);
  await rate(page, 1.5);
  await page.evaluate((data) => window.resumeSong(data), stereo.toString('base64'));

  const blocks = await finish(page);
  const position = await page.evaluate(() => window.playerBasic.backend().mediaElement().currentTime);

  expect(Math.abs(position - end - 2)).toBeLessThan(0.05);
  expect(Math.abs(seconds(audible(blocks)) * 1.5 - 2)).toBeLessThan(0.1);
});
