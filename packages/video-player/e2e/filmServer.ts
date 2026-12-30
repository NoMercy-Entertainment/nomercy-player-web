import type { ServerResponse } from 'node:http';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { test as browser } from '@playwright/test';

const SEGMENT_SECONDS = 4;
const PIECE = new URL('./media/ep1/v0/seg_000.ts', import.meta.url);
const SHORT_PIECES = 5;
const LONG_PIECES = 600;

function playlist(count: number): string {
  return [
    '#EXTM3U',
    '#EXT-X-VERSION:3',
    `#EXT-X-TARGETDURATION:${SEGMENT_SECONDS}`,
    '#EXT-X-PLAYLIST-TYPE:VOD',
    ...Array.from({ length: count }, (_value, index) => [
      '#EXT-X-DISCONTINUITY',
      `#EXTINF:${SEGMENT_SECONDS},`,
      `/${index}.ts`,
    ]).flat(),
    '#EXT-X-ENDLIST',
  ].join('\n');
}

export const FILM = '/film.m3u8';
export const LONG_FILM = '/long.m3u8';
export const MIDDLE = '/2.ts';
export const JUMP = 1086;
export const TARGET = `/${Math.floor(JUMP / SEGMENT_SECONDS)}.ts`;

type Fault = 'silent' | 'slow' | 'unavailable';

class FilmServer {
  private readonly piece = readFileSync(PIECE);
  readonly requests: string[] = [];
  readonly faults = new Map<string, Fault>();
  readonly silent = new Set<ServerResponse>();
  private readonly pending = new Map<ServerResponse, number>();
  disconnected = false;
  readonly server = createServer((request, response) => {
    const { url } = request;

    response.setHeader('Access-Control-Allow-Origin', '*');
    response.setHeader('Cache-Control', 'no-store');

    if (!url) {
      response.writeHead(400).end();

      return;
    }

    this.requests.push(url);

    if (this.disconnected) {
      request.destroy();

      return;
    }

    this.respond(url, response);
  });

  private respond(url: string, response: ServerResponse): void {
    switch (this.faults.get(url)) {
      case 'silent':
        this.silent.add(response);

        response.once('close', () =>
          this.silent.delete(response));

        return;
      case 'slow':
        this.trickle(response);

        return;
      case 'unavailable':
        response.writeHead(503).end('Temporarily unavailable');

        return;
    }

    if (url === FILM || url === LONG_FILM) {
      const count = url === FILM
        ? SHORT_PIECES
        : LONG_PIECES;

      response.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
      response.end(playlist(count));

      return;
    }

    response.setHeader('Content-Type', 'video/mp2t');
    response.end(this.piece);
  }

  url(path: string): string {
    const address = this.server.address();

    if (!address || typeof address === 'string') {
      throw new Error('Film server is not listening');
    }

    return `http://127.0.0.1:${address.port}${path}`;
  }

  private trickle(response: ServerResponse): void {
    const chunkBytes = 512;
    let sent = 0;

    response.setHeader('Content-Type', 'video/mp2t');
    response.setHeader('Content-Length', this.piece.length);

    const timer = setInterval(() => {
      response.write(this.piece.subarray(sent, sent + chunkBytes));
      sent += chunkBytes;
      this.pending.set(response, sent);

      if (sent >= this.piece.length) {
        response.end();
        clearInterval(timer);
      }
    }, 250);

    response.once('close', () => {
      clearInterval(timer);
      this.pending.delete(response);
    });
  }

  resume(): void {
    this.faults.clear();

    for (const [response, sent] of this.pending) {
      response.end(this.piece.subarray(sent));
    }
  }
}

export const test = browser.extend<{ film: FilmServer }>({
  film: async ({ page }, use) => {
    const film = new FilmServer();
    const { server } = film;

    server.listen(0, '127.0.0.1');
    await once(server, 'listening');

    try {
      await use(film);
    } finally {
      await page.close();
      server.close();
      server.closeAllConnections();
    }
  },
});
