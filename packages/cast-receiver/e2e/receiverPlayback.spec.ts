import type { Page } from '@playwright/test';
import type { CastLike } from '../src/receiver';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { createServer } from 'vite';

async function boot(page: Page, origin: string): Promise<void> {
  await page.route('**/screen', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<body style="background:black;margin:0"><video muted playsinline></video></body>',
    }));

  await page.goto(`${origin}screen`);

  await page.evaluate(async () => {
    const path = '/cast-receiver/src/receiver.ts';
    const { startReceiver }: typeof import('../src/receiver') = await import(path);
    const video = document.querySelector('video');

    if (!video)
      throw new Error('Missing output');

    const canvas = document.createElement('canvas');
    const brush = canvas.getContext('2d');

    if (!brush)
      throw new Error('Missing canvas');

    let frame = 0;
    let selected = 2;

    let animation = 0;

    const paint = (): void => {
      brush.fillStyle = selected === 1
        ? 'white'
        : 'gray';

      brush.fillRect(0, 0, canvas.width, canvas.height);
      brush.clearRect(frame++ % canvas.width, 0, 1, 1);
      animation = requestAnimationFrame(paint);
    };

    paint();

    const switchSource = async (): Promise<void> => {
      if (video.srcObject instanceof MediaStream) {
        video.srcObject.getTracks().forEach((track) => track.stop());
      }

      video.srcObject = canvas.captureStream(30);
      await video.play();
    };

    await switchSource();
    const commands = new Map<string, (request: object) => void>();
    let message = (_event: { data: object }): void => {};
    let loads = 0;

    const manager = {
      setMessageInterceptor: (name: string, handler: (request: object) => void) => {
        commands.set(name, handler);
      },
      addEventListener: () => {},
      getDurationSec: () => 200,
      getMediaElement: () => video,
    };
    const context = {
      getPlayerManager: () => manager,
      getDeviceCapabilities: () => null,
      addCustomMessageListener: (_namespace: string, handler: typeof message) => {
        message = handler;
      },
      sendCustomMessage: () => {},
      start: () => {},
    };
    const cast = {
      framework: {
        CastReceiverContext: { getInstance: () => context },
        CastReceiverOptions: class {},
        messages: {
          MessageType: {
            LOAD: 'load',
            QUEUE_UPDATE: 'pick',
            SEEK: 'seek',
          },
        },
        events: {
          EventType: {
            TIME_UPDATE: 'clock',
            ERROR: 'error',
          },
        },
        system: {
          MessageType: { JSON: 'json' },
          DeviceCapabilities: { DISPLAY_SUPPORTED: 'display' },
        },
      },
    } as const satisfies CastLike;
    const receiver = startReceiver(cast, document.body, {
      selectServer: (id) => id === 'allowed',
    });
    const senderPath = '/core/src/plugins/cast-sender/index.ts';
    const playerPath = '/core/src/testing/stub-player.ts';
    const registryPath = '/core/src/adapters/lifecycle-registry/default.ts';
    const { CastSenderPlugin }: typeof import('../../core/src/plugins/cast-sender') = await import(senderPath);
    const { StubPlayer }: typeof import('../../core/src/testing/stub-player') = await import(playerPath);
    const { LifecycleRegistry }: typeof import('../../core/src/adapters/lifecycle-registry/default') = await import(registryPath);
    const items = [1, 2, 3].map((id) => ({
      id,
      url: `${location.origin}/episode-${id}.mp4`,
      title: `Episode ${id}`,
    }));
    const sender = new CastSenderPlugin();
    const player = Object.assign(new StubPlayer(), { item: () => items[1] });
    const lifecycle = new LifecycleRegistry();

    player.queue(items);

    sender.initialize(player, {
      serverId: 'allowed',
      autoLoad: false,
    }, lifecycle);

    sender.use();

    await sender.connectTo({
      open: async () => ({
        deviceName: 'Test TV',
        currentTime: () => video.currentTime,
        duration: () => 200,
        isPaused: () => video.paused,
        playsCurrentItem: async () => false,
        play: () => { void video.play(); },
        pause: () => video.pause(),
        seek: (time) => commands.get('seek')?.({ currentTime: time }),
        onChange: () => () => {},
        pushLive: (entry) => message({
          data: {
            type: 'live',
            entry,
          },
        }),
        stop: () => video.pause(),
        loadMedia: async (load) => {
          loads++;
          commands.get('load')?.(load);
        },
      }),
    });

    const control = sender.remoteControl();

    if (!control)
      throw new Error('Missing remote');

    const button = document.createElement('button');

    button.textContent = control.deviceName;
    button.onclick = control.pause;
    document.body.append(button);

    document.onkeydown = async (event) => {
      if (event.key === 'Escape') {
        cancelAnimationFrame(animation);
        button.remove();
        sender.dispose();
        receiver.dispose();
      } else if (event.key === 'ArrowRight') {
        performance.mark('input');
        commands.get('seek')?.({ currentTime: 50 });
      } else if (event.key.startsWith('F')) {
        sender.pushLive({ title: event.key });
        document.body.dataset['loads'] = String(loads);
      } else {
        const request = { currentItemId: Number(event.key) };

        commands.get('pick')?.(request);
        selected = request.currentItemId;
        await switchSource();
      }
    };
  });
}

async function brightness(page: Page): Promise<number> {
  const shot = await page.screenshot({
    clip: {
      x: 10,
      y: 10,
      width: 16,
      height: 16,
    },
  });

  return page.evaluate(async (pixels) => {
    const image = await createImageBitmap(new Blob([new Uint8Array(pixels)]));
    const canvas = document.createElement('canvas');
    const brush = canvas.getContext('2d');

    if (!brush)
      throw new Error('Missing canvas');

    brush.drawImage(image, 0, 0);

    return Number(brush.getImageData(0, 0, 1, 1).data[0]);
  }, Array.from(shot));
}

async function playback(page: Page, touch: boolean): Promise<void> {
  const errors: string[] = [];

  page.on('pageerror', (error) => { errors.push(error.message); });

  page.on('console', (message) => {
    if (message.type() === 'error' || message.text().includes('[Vue warn]')) {
      errors.push(message.text());
    }
  });

  const server = await createServer({
    root: fileURLToPath(new URL('../../', import.meta.url)),
    configFile: false,
    resolve: { tsconfigPaths: true },
    optimizeDeps: { entries: ['cast-receiver/src/receiver.ts', 'core/src/plugins/cast-sender/index.ts'] },
    server: {
      host: '127.0.0.1',
      port: 0,
      hmr: false,
    },
  });

  try {
    await server.listen();
    const origin = server.resolvedUrls?.local[0];

    if (!origin)
      throw new Error('Missing local URL');

    await boot(page, origin);
    await expect(page.locator('[data-part="title"]')).toHaveText('Episode 2');
    await expect.poll(() => brightness(page)).toBeGreaterThan(100);
    const samples: number[] = [];

    for (const index of [1, 2, 3, 1]) {
      await page.keyboard.press(String(index));
      samples.push(await brightness(page));
    }

    expect(samples).toEqual([0, 0, 0, 0]);
    await expect.poll(() => brightness(page)).toBeGreaterThan(240);
    const stamps = await page.locator('video').evaluate(async (video) => {
      if (!(video instanceof HTMLVideoElement))
        throw new TypeError('Missing output');

      const timestamp = () => new Promise<number>((resolve) => {
        video.requestVideoFrameCallback((_time, metadata) => resolve(metadata.mediaTime));
      });

      return {
        first: await timestamp(),
        next: await timestamp(),
      };
    });

    expect(stamps.next).toBeGreaterThan(stamps.first);
    await expect(page.locator('[data-part="title"]')).toHaveText('Episode 1');
    await page.keyboard.press('ArrowRight');
    const latency = await page.evaluate(async () => {
      await new Promise<number>(requestAnimationFrame);
      await new Promise<number>(requestAnimationFrame);

      return performance.measure('preview', 'input').duration;
    });

    await expect(page.locator('progress')).toHaveJSProperty('value', 50);

    test.info().annotations.push({
      type: 'preview',
      description: `${latency} ms, samples ${samples.join(', ')}, frames ${stamps.first} to ${stamps.next}`,
    });

    expect(latency).toBeLessThan(250);

    for (const title of ['F2', 'F3']) {
      await page.keyboard.press(title);
      await expect(page.locator('[data-part="title"]')).toHaveText(title);
      await expect(page.locator('body')).toHaveAttribute('data-loads', '1');
    }

    const pause = page.getByRole('button', { name: 'Test TV' });

    if (touch) {
      await pause.tap();
    } else {
      await pause.click();
    }

    await expect(page.locator('video')).toHaveJSProperty('paused', true);
    await page.keyboard.press('Escape');
    await expect(pause).toHaveCount(0);
    await expect(page.locator('[data-part="title"]')).toHaveCount(0);
    expect(errors).toEqual([]);
  } finally {
    await server.close();
  }
}

test('N052 N072 N074 N075 N126 desktop swaps, seek preview and exit', async ({ page }) => {
  await playback(page, false);
});

test.describe('phone', () => {
  test.use({
    viewport: {
      width: 390,
      height: 844,
    },
    isMobile: true,
    hasTouch: true,
  });

  test('N158 the connected remote pauses the receiver by touch', async ({ page }) => {
    await playback(page, true);
  });
});
