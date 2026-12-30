import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Html5VideoBackend } from '../adapters/video-backend/html5';

const created = vi.hoisted(() => [] as Array<{
  config: Record<string, unknown>;
  destroyed: boolean;
  media: HTMLVideoElement | undefined;
}>);

vi.mock('hls.js', () => {
  class FakeHls {
    levels: unknown[] = [];
    audioTracks: unknown[] = [];
    subtitleTracks: unknown[] = [];
    audioTrack = 0;
    subtitleTrack = -1;
    currentLevel = 0;
    loadLevel = 0;
    nextLevel = -1;
    autoLevelCapping = -1;
    config: Record<string, unknown> = {};
    record: {
      config: Record<string, unknown>;
      destroyed: boolean;
      media: HTMLVideoElement | undefined;
    };

    static isSupported = (): boolean => true;
    static Events: Record<string, string> = {
      MANIFEST_PARSED: 'm',
      ERROR: 'e',
      FRAG_LOADED: 'f',
      LEVEL_SWITCHED: 'l',
      FRAG_CHANGED: 'c',
      BUFFER_APPENDED: 'b',
      LEVEL_LOADED: 'll',
      AUDIO_TRACKS_UPDATED: 'at',
      AUDIO_TRACK_SWITCHED: 'as',
    };

    static ErrorTypes: Record<string, string> = {};

    constructor(config: Record<string, unknown>) {
      this.record = {
        config,
        destroyed: false,
        media: undefined,
      };

      created.push(this.record);
    }

    on(): void {}
    attachMedia(el: HTMLVideoElement): void { this.record.media = el; }
    loadSource(): void {}
    detachMedia(): void {}
    destroy(): void { this.record.destroyed = true; }
    startLoad(): void {}
    stopLoad(): void {}
  }

  return { default: FakeHls };
});

describe('Html5VideoBackend standby decoder', () => {
  let backend: Html5VideoBackend;
  let container: HTMLElement;

  beforeEach(async () => {
    created.length = 0;
    container = document.body.appendChild(document.createElement('div'));
    backend = new Html5VideoBackend(container);
    void backend.load('https://example.invalid/master.m3u8');
    await new Promise<void>((resolve) => setTimeout(resolve, 20));
  });

  afterEach(() => {
    backend.dispose();
    document.body.innerHTML = '';
  });

  async function preroll(seconds: number): Promise<HTMLVideoElement> {
    const pending = backend.prerollAt(seconds);

    await new Promise<void>((resolve) => setTimeout(resolve, 0));

    const standby = created[created.length - 1]!.media!;

    standby.dispatchEvent(new Event('loadeddata'));
    await pending;

    return standby;
  }

  it('routes the standby before and after a switch and promotion', async () => {
    backend.setStandbyDecoder(true);
    await backend.setSinkId('headphones');
    const standby = await preroll(100);

    expect(standby.sinkId).toBe('headphones');
    await backend.setSinkId('speakers');
    expect(standby.sinkId).toBe('speakers');
    backend.currentTime(100);
    expect(backend.getSinkId()).toBe('speakers');
  });

  it('does nothing until the standby decoder is switched on', async () => {
    await backend.prerollAt(100);

    expect(created).toHaveLength(1);
    expect(backend.isPrerolled(100)).toBe(false);
  });

  it('is prerolled only once the standby decoded its first frame, and only near its target', async () => {
    backend.setStandbyDecoder(true);

    const pending = backend.prerollAt(100);

    await new Promise<void>((resolve) => setTimeout(resolve, 0));

    expect(created).toHaveLength(2);
    expect(created[1]!.config['startPosition']).toBe(100);
    expect(backend.isPrerolled(100)).toBe(false);

    created[1]!.media!.dispatchEvent(new Event('loadeddata'));
    await pending;

    expect(backend.isPrerolled(100)).toBe(true);
    expect(backend.isPrerolled(100.5)).toBe(true);
    expect(backend.isPrerolled(140)).toBe(false);
  });

  it('swaps the media element to the standby on a seek to its target', async () => {
    backend.setStandbyDecoder(true);

    const standby = await preroll(100);
    const old = backend.mediaElement();
    const swapped = vi.fn();

    backend.on('elementswap', swapped);
    backend.currentTime(100);

    expect(backend.mediaElement()).toBe(standby);
    expect(standby.style.display).not.toBe('none');
    expect(old.isConnected).toBe(false);
    expect(created[0]!.destroyed).toBe(true);
    expect(created[1]!.destroyed).toBe(false);
    expect(swapped).toHaveBeenCalledWith({ element: standby });
  });

  it('follows the size of the element that plays and of the box around it', async () => {
    const watched = new Set<Element>();

    vi.stubGlobal('ResizeObserver', class {
      observe(element: Element): void {
        watched.add(element);
      }

      disconnect(): void {
        watched.clear();
      }
    });

    backend.dispose();
    backend = new Html5VideoBackend(container);
    void backend.load('https://example.invalid/master.m3u8');
    await vi.waitUntil(() => created.length === 2);
    const before = [...watched];
    const old = backend.mediaElement();

    backend.setStandbyDecoder(true);
    const standby = await preroll(100);

    backend.currentTime(100);
    vi.unstubAllGlobals();

    expect(before).toEqual([old, container]);
    expect([...watched]).toEqual([standby, container]);
  });

  it('seeks the standby only when it sits away from the target', async () => {
    backend.setStandbyDecoder(true);

    const standby = await preroll(100);
    const writes: number[] = [];
    let position = 100;

    Object.defineProperty(standby, 'currentTime', {
      configurable: true,
      get: () => position,
      set: (value: number) => {
        writes.push(value);
        position = value;
      },
    });

    backend.currentTime(100);
    expect(writes).toEqual([]);

    position = 100.6;
    await preroll(100.5);
    backend.currentTime(100.5);
    expect(writes).toEqual([]);

    position = 100;
    const farther = await preroll(100.9);

    Object.defineProperty(farther, 'currentTime', {
      configurable: true,
      get: () => position,
      set: (value: number) => {
        writes.push(value);
        position = value;
      },
    });

    backend.currentTime(100.9);
    expect(writes).toEqual([100.9]);
  });

  it('keeps the playing element for a seek away from the standby target', async () => {
    backend.setStandbyDecoder(true);

    await preroll(100);

    const old = backend.mediaElement();

    backend.currentTime(300);

    expect(backend.mediaElement()).toBe(old);
    expect(created[0]!.destroyed).toBe(false);
  });

  it('drops the standby when it is switched off', async () => {
    backend.setStandbyDecoder(true);
    await preroll(100);
    backend.setStandbyDecoder(false);

    expect(backend.isPrerolled(100)).toBe(false);
    expect(created[1]!.destroyed).toBe(true);
  });
});
