import { afterEach, expect, it, onTestFinished, vi } from 'vitest';
import { NMVideoPlayer } from '../index';
import { DrmPlugin } from '../plugins/drm';

const certificate = new Uint8Array([5, 6]).buffer;
const protectedItem = {
  id: 'episode',
  url: '/episode.mp4',
  drm: { keySystem: 'com.widevine.alpha' },
};

class LicenseSession extends EventTarget {
  readonly sessionId = 'session';
  readonly keyStatuses = new Map<number, MediaKeyStatus>();
  readonly licenses: number[] = [];
  closed = false;

  async generateRequest() {
    this.challenge('license-request', 1);
  }

  challenge(messageType: MediaKeyMessageType, value: number) {
    const message = new Uint8Array([value]).buffer;

    this.dispatchEvent(Object.assign(new Event('message'), { messageType, message }));
  }

  async update(bytes: ArrayBuffer) {
    this.licenses.push(new DataView(bytes).getUint8(0));
    this.keyStatuses.set(1, 'usable');
    this.dispatchEvent(new Event('keystatuseschange'));
  }

  async close() {
    this.closed = true;
    this.keyStatuses.clear();
  }
}

function installKeys(session: LicenseSession) {
  const keys = {
    installed: new ArrayBuffer(0),
    async setServerCertificate(bytes: ArrayBuffer) {
      this.installed = bytes;

      return true;
    },
    createSession: () => session,
  };
  const access = { createMediaKeys: async () => keys };

  vi.stubGlobal('navigator', {
    userAgent: navigator.userAgent,
    requestMediaKeySystemAccess: async () => access,
  });

  return keys;
}

async function openTitle() {
  document.body.innerHTML = '<div id="show"></div>';
  const player = new NMVideoPlayer('show').setup({});
  const session = new LicenseSession();
  const keys = installKeys(session);

  onTestFinished(() => player.dispose());

  player.addPlugin(DrmPlugin, {
    keySystem: protectedItem.drm.keySystem,
    licenseUrl: 'http://localhost/license',
    certificate,
    customSignRequest(request: Request) {
      request.headers.set('X-Title', protectedItem.id);

      return request;
    },
  });

  await player.ready();
  player.backend();
  const video = player.videoElement;

  if (!video)
    throw new Error('Missing video');

  Object.assign(video, { setMediaKeys: async () => {} });
  player.emit('item', { item: protectedItem, index: 0 });
  await new Promise<void>((resolve) => setImmediate(resolve));

  return {
    session,
    keys,
    player,
    video,
  };
}

async function exchange() {
  const title = await openTitle();
  const requests: Request[] = [];
  const certificates: number[][] = [];
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });

  vi.stubGlobal('fetch', async (url: string, options: RequestInit) => {
    const request = new Request(url, options);

    requests.push(request);
    const installed = new Uint8Array(title.keys.installed);

    certificates.push([...installed]);
    await pending;
    const challenge = await request.arrayBuffer();
    const response = new DataView(challenge).getUint8(0) + 10;

    return new Response(new Uint8Array([response]));
  });

  const initData = new Uint8Array([1, 2, 3]).buffer;

  title.video.dispatchEvent(Object.assign(new Event('encrypted'), { initDataType: 'cenc', initData }));
  await vi.waitFor(() => expect(requests).toHaveLength(1));

  return {
    ...title,
    requests,
    certificates,
    release,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

// protection/certificate
it('installs the required server certificate before the first license request', async () => {
  const title = await exchange();

  title.release();
  await vi.waitFor(() => expect(title.session.licenses).toEqual([11]));
  expect(title.certificates).toEqual([[5, 6]]);
});

// protection/headers
it('the license POST carries the header signed for this title', async () => {
  const title = await exchange();

  title.release();
  await vi.waitFor(() => expect(title.session.licenses).toEqual([11]));
  expect(title.requests[0]?.method).toBe('POST');
  expect(title.requests[0]?.headers.get('X-Title')).toBe(protectedItem.id);
});

// protection/renewal
it('a renewal installs a fresh license on the playing session without restarting', async () => {
  const title = await exchange();
  const restarts: string[] = [];

  title.player.on('item', ({ item }) =>
    restarts.push(String(item?.id)));

  title.release();
  await vi.waitFor(() => expect(title.session.licenses).toEqual([11]));
  title.session.challenge('license-renewal', 2);
  await vi.waitFor(() => expect(title.session.licenses).toEqual([11, 12]));
  expect(title.requests).toHaveLength(2);
  expect(title.session.closed).toBe(false);
  expect(restarts).toEqual([]);
});

// protection/close-session
it('leaving a protected title closes its session and discards a late license', async () => {
  const title = await exchange();
  const item = { id: 'plain', url: '/plain.mp4' };

  title.player.emit('item', { item, index: 1 });
  title.release();
  await new Promise<void>((resolve) => setImmediate(resolve));
  const result = { closed: title.session.closed, licenses: title.session.licenses };

  expect(result).toEqual({ closed: true, licenses: [] });
});
