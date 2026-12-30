import type { WorkerRequest } from '@nomercy-entertainment/nomercy-libass/worker/protocol.js';
import type { AssSubtitlesOptions } from '../plugins/ass-subtitles';
import { memoryStorage } from '@nomercy-entertainment/nomercy-libass';
import { authFetch } from '@nomercy-entertainment/nomercy-player-core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Html5VideoBackend } from '../adapters/video-backend/html5';
import { NMVideoPlayer } from '../index';
import { AssSubtitlesPlugin } from '../plugins/ass-subtitles';
import { makeLocalBackend } from './helpers/local-backend';

vi.mock('@nomercy-entertainment/nomercy-libass', async (importOriginal) => {
  const api = await importOriginal<typeof import('@nomercy-entertainment/nomercy-libass')>();
  const { fakeLibass } = await import('./plugins/ass-subtitles-fake');

  return { ...api, MaskCompositor: fakeLibass(api).MaskCompositor };
});

const origin = 'https://example.com';
const subtitle = `${origin}/episode.ass`;
const font = `${origin}/attachment-42.ttf`;
const script = [
  '[V4+ Styles]',
  'Style: Default,One,22',
  'Style: Unused,Two,22',
  '[Events]',
  'Dialogue: 0,0:00:00.00,0:00:02.00,Default,,0,0,0,,Hello',
].join('\n');

// The two-face collection from libass-workflow, with a full name on the second face.
const collection = [
  'dHRjZgABAAAAAAACAAAAFAAAAEgAAQAAAAEAAAAAAABuYW1lAAAAAAAAADAAAAAYAAAAAQAS',
  'AAMAAQQJAAEABgAAAE8AbgBlAAEAAAABAAAAAAAAbmFtZQAAAAAAAABkAAAAGAAAAAEAEgAB',
  'AAAAAAABAAYAAABUAHcAbw==',
].join('');
const face = Uint8Array.from(atob(collection), (character) =>
  character.charCodeAt(0));

const secondNameId = face.length - 11;
const fullNameId = 4;

face[secondNameId] = fullNameId;

const deliveries: WorkerRequest[] = [];
const workers: URL[] = [];
const warnings: string[] = [];
const requests: Request[] = [];
let player: NMVideoPlayer;
let local: ReturnType<typeof makeLocalBackend>;
let host: HTMLDivElement;
let serve: (request: Request) => Promise<Response>;

class RendererWorker {
  onmessage?: (event: MessageEvent) => void;

  constructor(address: URL) {
    workers.push(address);
  }

  postMessage(message: WorkerRequest) {
    deliveries.push(message);

    const { command, id } = message;
    const broken = command.kind === 'load' && command.text === 'damaged';
    const data = broken
      ? { id, error: 'invalid ASS track' }
      : { id };

    queueMicrotask(() => this.onmessage?.(new MessageEvent('message', { data })));
  }

  terminate() {
    delete this.onmessage;
  }
}

function attached() {
  return deliveries.flatMap(({ command }) =>
    command.kind === 'font'
      ? [command.font.name]
      : []);
}

async function respond(request: Request) {
  if (request.url === subtitle)
    return new Response(script);

  return new Response(face.slice());
}

beforeEach(() => {
  deliveries.length = 0;
  workers.length = 0;
  warnings.length = 0;
  requests.length = 0;
  serve = respond;
  host = document.createElement('div');
  host.id = 'subtitle-fonts';
  document.body.append(host);
  vi.stubGlobal('Worker', RendererWorker);

  vi.stubGlobal('fetch', (request: Request) => {
    requests.push(request);

    return serve(request);
  });
});

afterEach(async () => {
  await player?.dispose();
  host.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function start(options: AssSubtitlesOptions = {}) {
  local = makeLocalBackend();

  const backend = Object.assign(new Html5VideoBackend(host), local);

  backend.hasSource = () => true;
  player = new NMVideoPlayer(host.id).setup({ backendFactory: () => backend });
  player.addPlugin(AssSubtitlesPlugin, options);
  await player.ready();

  player.on('warning', ({ error }) =>
    warnings.push(error.code));

  const plugin = player.getPlugin(AssSubtitlesPlugin);

  if (!plugin)
    throw new Error('ASS plugin missing');

  return plugin;
}

// subtitles/corrupt-ass-does-not-crash
it('warns about a damaged track while the movie keeps playing', async () => {
  const plugin = await start();
  const movie = {
    id: 'movie',
    title: 'Movie',
    url: `${origin}/movie.mp4`,
  };

  player.queue([movie]);
  await player.load(movie);
  await player.play();
  expect(local.playing).toBe(true);
  serve = async () => new Response('damaged');
  await plugin.subtitle(subtitle);

  expect(local.playing).toBe(true);
  expect(plugin.subtitle()).toBeNull();
  expect(warnings).toEqual(['libass:track/invalid']);
});

// subtitles/no-retry-on-out-of-memory
it('reports one exhausted download and never retries it', async () => {
  const plugin = await start();

  serve = async () => {
    throw new RangeError('Out of memory');
  };

  await plugin.subtitle(subtitle);

  expect.soft(warnings).toEqual(['video:subtitles/too-large']);
  expect(requests.map((request) => request.url)).toEqual([subtitle]);
});

// subtitles/font-found-by-family-name
it('finds an attachment by its family and full names despite its file name', async () => {
  const storage = memoryStorage(4096);
  const plugin = await start({ engine: { storage }, fonts: [font] });

  await plugin.subtitle(subtitle);
  await vi.waitUntil(() => attached().length === 1);

  for (const name of ['One', 'Two']) {
    const matches = await storage.findFont(name);

    expect(matches.map((match) => match.sourceUrl)).toEqual([font]);
  }
});

// subtitles/new-font-not-evicted
it('retains the current attachment when a full cache needs room', async () => {
  const storage = memoryStorage(face.length);
  const old = `${origin}/old.ttf`;
  const plugin = await start({ engine: { storage }, fonts: [font] });

  await storage.put(old, face, { faces: [] });
  await plugin.subtitle(subtitle);
  await vi.waitUntil(() => attached().length === 1);

  expect(await storage.get(old)).toBeNull();
  expect(await storage.get(font)).toMatchObject({ bytes: face });
});

// subtitles/loaded-fonts-report-file-names
it('reports only successfully attached file names to the host', async () => {
  const missing = `${origin}/absent.ttf`;
  const plugin = await start({ fonts: [missing, font] });

  serve = async (request) => {
    if (request.url === missing)
      return new Response(null, { status: 404 });

    return respond(request);
  };

  await plugin.subtitle(subtitle);
  await vi.waitUntil(() => attached().length === 1 && warnings.length > 0);

  expect(attached()).toEqual(['attachment-42.ttf']);
  await expect.poll(() => plugin.renderer()?.stats().fontFiles).toEqual(['attachment-42.ttf']);
});

function holdDownloads(missing?: string) {
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  let active = 0;
  let peak = 0;
  let completed = 0;

  serve = async (request) => {
    if (request.url === missing)
      return new Response(null, { status: 404 });

    if (!request.url.endsWith('.ttf'))
      return respond(request);

    active++;
    peak = Math.max(peak, active);
    await pending;
    active--;
    completed++;

    return respond(request);
  };

  return {
    release,
    peak: () => peak,
    completed: () => completed,
  };
}

// subtitles/font-requests-limited
it('keeps thirty fonts to two downloads while video data arrives', async () => {
  const fonts = Array.from({ length: 30 }, (unused, index) =>
    `${origin}/${index}.ttf`);

  vi.spyOn(navigator, 'hardwareConcurrency', 'get').mockReturnValue(8);

  const plugin = await start({ fonts });
  const downloads = holdDownloads();

  try {
    await plugin.subtitle(subtitle);
    await vi.waitUntil(() => downloads.peak() > 0);

    const bytes = await authFetch<ArrayBuffer>({
      url: `${origin}/segment.ts`,
      responseType: 'arrayBuffer',
      signal: AbortSignal.timeout(1000),
    });

    expect(new Uint8Array(bytes)).toEqual(face);
    expect(downloads.completed()).toBe(0);
  } finally {
    downloads.release();
  }

  await vi.waitUntil(() => downloads.completed() === fonts.length);
  expect(downloads.peak()).toBeLessThanOrEqual(2);
});

// subtitles/font-warning-only-real-shortfall
it('waits for the font response before reporting a missing face', async () => {
  const absent = `${origin}/absent.ttf`;
  const plugin = await start({ fonts: [absent, font], fontFetchConcurrency: 1 });
  const downloads = holdDownloads(absent);

  try {
    await plugin.subtitle(subtitle);
    await vi.waitUntil(() => downloads.peak() === 1);

    expect(plugin.subtitle()).toBe(subtitle);
    expect.soft(warnings).toEqual([]);
  } finally {
    downloads.release();
  }

  await vi.waitUntil(() => attached().length === 1);
  expect(warnings).toEqual(['libass:font/missing']);
});

// subtitles/missing-font-log-lists-used-only
it('reports the missing dialogue face and ignores the unused style', async () => {
  const manifest = `${origin}/fonts.json`;
  const plugin = await start({ fonts: [manifest] });

  serve = async (request) => {
    if (request.url === manifest) {
      return Response.json([
        { file: 'one.ttf', family: ['One'] },
        { file: 'two.ttf', family: ['Two'] },
      ]);
    }

    if (request.url.endsWith('.ttf'))
      return new Response(null, { status: 404 });

    return respond(request);
  };

  await plugin.subtitle(subtitle);
  await vi.waitUntil(() => warnings.length > 0);

  expect(warnings).toEqual(['libass:font/missing']);
  expect(requests.map((request) => request.url)).toContain(`${origin}/one.ttf`);
  expect(requests.map((request) => request.url)).not.toContain(`${origin}/two.ttf`);
});

async function checkAssets(directory: string, mode: 'cast' | 'trailer' | 'cdn') {
  requests.length = 0;
  deliveries.length = 0;
  workers.length = 0;

  const workerUrl = `${directory}renderer.js`;
  const fallbackFont = `${directory}fallback.ttf`;
  const plugin = await start({ workerUrl, fallbackFont });

  player.baseUrl(origin);

  if (mode === 'cast') {
    player.auth({ bearerToken: 'fixture', mediaOrigins: () => origin });
  } else if (mode === 'cdn') {
    player.auth({ bearerToken: 'fixture' });
  }

  await plugin.subtitle(subtitle);
  await vi.waitUntil(() => attached().length === 1);

  const assets = deliveries[0]?.files;
  const headers = requests.map((request) => request.headers.get('Authorization'));

  expect(workers[0]?.href.split('?')[0]).toBe(workerUrl);
  expect(assets?.font.split('?')[0]).toBe(`${directory}default.ttf`);
  expect(assets?.wasm.split('?')[0]).toBe(`${directory}nomercy-libass-worker.wasm`);
  expect(requests.map((request) => request.url)).toEqual([subtitle, fallbackFont]);

  return headers;
}

// subtitles/renderer-worker-assets-load
it('resolves Cast and trailer assets and keeps server credentials off the CDN', async () => {
  const offline = await checkAssets('http://localhost/cast/assets/', 'cast');

  await player.dispose();
  const trailer = await checkAssets('https://cdn.example.com/trailer/', 'trailer');

  await player.dispose();

  const hosted = await checkAssets('https://cdn.example.com/assets/', 'cdn');

  expect(offline).toEqual(['Bearer fixture', null]);
  expect(trailer).toEqual([null, null]);
  expect(hosted).toEqual(['Bearer fixture', null]);
});
