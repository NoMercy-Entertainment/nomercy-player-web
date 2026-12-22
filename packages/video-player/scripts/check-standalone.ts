import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { build } from 'vite';
import type { Html5VideoBackend } from '../src/index.js';

const dependency = '@nomercy-entertainment/nomercy-libass';

function assertAbsent() {
  try {
    import.meta.resolve(dependency);
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ERR_MODULE_NOT_FOUND') return;
    throw error;
  }
  throw Error('Run the standalone test with the optional libass peer removed');
}

async function bundle() {
  const built = await build({
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      lib: { entry: 'build/standalone/index.js', name: 'Standalone', formats: ['iife'] },
      rolldownOptions: { onwarn(warning, report) {
        if (warning.code === 'UNRESOLVED_IMPORT') throw Error(warning.message);
        report(warning);
      } },
    },
  });
  for (const result of Array.isArray(built) ? built : [built]) {
    if (!('output' in result)) continue;
    for (const chunk of result.output) {
      if (chunk.type === 'chunk' && chunk.isEntry) return chunk.code;
    }
  }
  throw Error('Missing standalone bundle');
}

declare const Standalone: { Html5VideoBackend: typeof Html5VideoBackend };

async function play() {
  const backend = new Standalone.Html5VideoBackend(document.body);
  try {
    const video = document.querySelector('video');
    if (!video) throw Error('Missing video element');
    video.muted = true;
    await backend.load('/sample.mp4');
    const before = backend.currentTime();
    await backend.play();
    const progress = await new Promise<number>((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error('Playback stalled')), 5000);
      video.addEventListener('timeupdate', () => {
        if (backend.currentTime() - before > 0.25) {
          clearTimeout(timeout);
          resolve(backend.currentTime() - before);
        }
      });
    });
    if (!video.videoWidth || !video.videoHeight || video.error) throw Error('Invalid video');
    return { progress, width: video.videoWidth, height: video.videoHeight };
  } finally {
    backend.dispose();
  }
}

assertAbsent();
const script = await bundle();
const clip = await readFile(process.argv[2] ?? 'e2e/media/sample.mp4');
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors: Error[] = [];
  page.on('pageerror', error => errors.push(error));
  await page.route('**/*', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' });
    if (path === '/sample.mp4') return route.fulfill({ contentType: 'video/mp4', body: clip });
    return route.abort();
  });
  await page.goto('http://127.0.0.1/');
  await page.addScriptTag({ content: script });
  if (errors.length) throw errors[0];
  console.log('Playback without libass', await page.evaluate(play));
  if (errors.length) throw errors[0];
} finally {
  await browser.close();
}
