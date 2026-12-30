import { expect, it } from 'vitest';
import { authFetch } from '../core/auth-fetch';

// access-and-input/bad-range
it('An out of bounds read fails without repeating the impossible range', async () => {
  const ranges: Array<string | null> = [];
  const read = authFetch({
    url: 'https://example.com/film.mp4',
    signal: AbortSignal.timeout(2000),
    headers: { Range: 'bytes=100-' },
    retry: { attempts: 2, baseMs: 1 },
    fetch: async (_url, options) => {
      const headers = new Headers(options?.headers);

      ranges.push(headers.get('Range'));

      return new Response(null, {
        status: 416,
        headers: { 'Content-Range': 'bytes */80' },
      });
    },
  });

  await expect(read).rejects.toMatchObject({ context: { httpStatus: 416 } });
  expect(ranges).toEqual(['bytes=100-']);
});

// access-and-input/data-uri
it('An inline media address yields its exact bytes and the requested slice', async () => {
  const media = {
    url: 'data:audio/ogg;base64,AAECA/8=',
    responseType: 'arrayBuffer',
    signal: AbortSignal.timeout(2000),
  } as const;

  const whole = await authFetch<ArrayBuffer>(media);
  const part = await authFetch<ArrayBuffer>({
    ...media,
    headers: { Range: 'bytes=1-3' },
  });

  expect([...new Uint8Array(whole)]).toEqual([0, 1, 2, 3, 255]);
  expect([...new Uint8Array(part)]).toEqual([1, 2, 3]);
});
