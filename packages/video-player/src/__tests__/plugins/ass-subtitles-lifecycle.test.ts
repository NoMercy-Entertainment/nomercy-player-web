import type { StoredEntry } from '@nomercy-entertainment/nomercy-libass';
import { memoryStorage } from '@nomercy-entertainment/nomercy-libass';
import { buildResolvedUrl } from '@nomercy-entertainment/nomercy-player-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NMVideoPlayer } from '../../index';
import { AssSubtitlesPlugin } from '../../plugins/ass-subtitles';
import { renderSubtitleSettingsPane } from '../../plugins/desktop-ui/helpers/menus';
import { failure, handlers, holdAt, limits, open, pictures, reached, resetFake, settings, step } from './ass-subtitles-fake';

vi.mock('@nomercy-entertainment/nomercy-libass', async (importOriginal) => {
	const { fakeLibass } = await import('./ass-subtitles-fake');

	return fakeLibass(await importOriginal());
});

const url = 'https://example.test/one.ass';
const next = 'https://example.test/two.ass';
const displayFace = {
	faces: [{
		id: { hash: 'fixture', faceIndex: 0 },
		names: ['Display'],
		weight: 400,
		italic: false,
		sourceUrl: '/face.ttf',
	}],
} as const satisfies StoredEntry;
const nothing = {
	renderers: 0,
	overlays: 0,
	handlers: 0,
	marked: false,
	loaded: null,
};

let player: NMVideoPlayer;
let plugin: AssSubtitlesPlugin;
let host: HTMLDivElement;
let reports: string[];
let notices: string[];

function attachPausedVideo() {
	const video = document.createElement('video');

	Object.defineProperties(video, {
		videoWidth: { value: 1280 },
		videoHeight: { value: 720 },
		readyState: { value: 2 },
	});

	player.videoElement = video;

	vi.spyOn(player, 'videoRect').mockReturnValue({
		x: 0,
		y: 0,
		width: 1280,
		height: 720,
		scale: 1,
	});
}

function collectReports() {
	reports = [];
	notices = [];

	player.on('error', ({ error }) =>
		reports.push(error.code));

	player.on('warning', ({ error }) =>
		reports.push(error.code));

	player.on('info', ({ error }) =>
		notices.push(error.code));
}

function leftovers() {
	return {
		renderers: open.renderers,
		overlays: open.overlays,
		handlers: handlers.size,
		marked: player.container.hasAttribute('data-ass-active'),
		loaded: plugin.subtitle(),
	};
}

beforeEach(async () => {
	resetFake();
	host = document.createElement('div');
	host.id = 'ass-lifecycle';
	document.body.appendChild(host);
	player = new NMVideoPlayer(host.id).setup({});
	player.addPlugin(AssSubtitlesPlugin);
	await player.ready();
	const installed = player.getPlugin(AssSubtitlesPlugin);

	if (!installed)
		throw new Error('Plugin missing');

	plugin = installed;
	collectReports();
	attachPausedVideo();
});

afterEach(async () => {
	await player.dispose();
	host.remove();
	vi.restoreAllMocks();
});

describe('ass-subtitles lifecycle', () => {
	it('SAFE-7 clears retained faces from memory and the adapter without losing the script', async () => {
		const storage = memoryStorage(1024);
		const font = '/face.ttf';

		plugin.options({ engine: { storage }, cacheAccount: 'first' });
		await plugin.subtitle(url);
		const cache = settings[0]?.storage;

		await cache?.put(font, Uint8Array.of(7), displayFace);
		await cache?.put(url, Uint8Array.of(9), { faces: [] });
		expect(plugin.cachedFonts()).toEqual(['Display']);
		await plugin.clearCachedFonts();
		expect(plugin.cachedFonts()).toEqual([]);
		expect(await cache?.get(font)).toBeNull();
		expect(await storage.findFont('Display')).toEqual([]);
		expect((await cache?.get(url))?.bytes).toEqual(Uint8Array.of(9));
	});

	it('SUBS-31 forwards the configured rate even when set after registration', async () => {
		plugin.options({ engine: { targetFps: 25 } });
		await plugin.subtitle(url);
		expect(settings[0]?.targetFps).toBe(25);
		plugin.options({ engine: { targetFps: 20 } });
		expect(plugin.targetFps()).toBe(20);
		expect(limits).toEqual([20]);
	});

	it('SAFE-5 invalidates an explicit account key when credentials change', async () => {
		plugin.options({ engine: { storage: memoryStorage(1024) }, cacheAccount: 'first' });
		await plugin.subtitle(url);
		await settings[0]?.storage?.put(url, Uint8Array.of(9), { faces: [] });
		player.auth(null);
		await plugin.subtitle(url);
		expect(await settings[1]?.storage?.get(url)).toBeNull();
	});

	it('SAFE-7 retains only fonts across items for the requested period', async () => {
		const now = vi.spyOn(Date, 'now').mockReturnValue(100);

		plugin.options({ fontRetentionMs: 200 });
		await plugin.subtitle(url);
		const cache = settings[0]?.storage;

		await cache?.put(url, Uint8Array.of(9), { faces: [] });
		await cache?.put('/face.ttf', Uint8Array.of(7), displayFace);
		Object.assign(player, { item: () => ({ id: 'next', url: '/next.mp4' }) });
		player.emit('subtitle', { track: null, itemChange: true });
		await plugin.subtitle(next);
		expect(plugin.cachedFonts()).toEqual(['Display']);
		expect(await settings[1]?.storage?.get(url)).toBeNull();
		now.mockReturnValue(301);
		expect(plugin.cachedFonts()).toEqual([]);
	});

	it('SAFE-7 lists retained faces only and expires them after the final lease', async () => {
		const font = '/face.ttf';
		const now = vi.spyOn(Date, 'now').mockReturnValue(100);

		plugin.options({ fonts: [font, '/unused.ttf'], fontRetentionMs: 200 });
		await plugin.subtitle(url);
		const store = settings[0]?.storage;

		if (!store)
			throw new Error('Missing renderer storage');

		const lease = store.lease(font, 'track');

		await store.put(font, Uint8Array.of(7), displayFace);

		now.mockReturnValue(301);
		expect(await plugin.cachedFonts()).toEqual(['Display']);
		expect((await store.get(font))?.bytes).toEqual(Uint8Array.of(7));
		lease.release();
		expect(await plugin.cachedFonts()).toEqual([]);
		expect(await store.get(font)).toBeNull();
	});

	it('SAFE-11 forwards overrides and partitions a shared adapter by account', async () => {
		const storage = memoryStorage(1024);
		const fallbackFont = '/default.ttf';

		plugin.options({
			engine: { storage, fallbackFonts: [{ url: '/other.ttf' }] },
			fallbackFont,
			cacheAccount: 'first',
			aheadRendering: true,
		});

		await plugin.subtitle(url);
		const first = settings[0]?.storage;

		expect(settings[0]?.fallbackFonts).toEqual([{ url: fallbackFont }]);
		expect(settings[0]?.aheadRendering).toBe(true);
		await first?.put(url, Uint8Array.of(8), { faces: [] });
		await first?.put('/face.ttf', Uint8Array.of(7), displayFace);
		plugin.options({ cacheAccount: 'second' });
		await plugin.subtitle(url);
		expect(await settings[1]?.storage?.get(url)).toBeNull();
		expect(await settings[1]?.storage?.get('/face.ttf')).toBeNull();
		expect(await settings[1]?.storage?.findFont('Display')).toEqual([]);
		plugin.options({ cacheAccount: 'first' });
		await plugin.subtitle(url);
		expect((await settings[2]?.storage?.get(url))?.bytes).toEqual(Uint8Array.of(8));
		expect((await settings[2]?.storage?.get('/face.ttf'))?.faces).toEqual(displayFace.faces);
	});

	it('SUBS-31 binds the subtitle pane to the renderer and restores the limit', async () => {
		await plugin.subtitle(url);
		const pane = document.createElement('div');

		pane.innerHTML = '<div class="subtitleSettings-scroll-container"></div>';

		renderSubtitleSettingsPane(pane, player, (target, event, handler) =>
			target.addEventListener(event, handler), () => {});

		const slider = pane.querySelector('input[type="range"]');

		if (!(slider instanceof HTMLInputElement))
			throw new Error('Missing FPS slider');

		slider.value = '30';
		slider.dispatchEvent(new Event('input'));
		await vi.waitFor(() => expect(limits).toEqual([30]));
		await player.dispose();
		player = new NMVideoPlayer(host.id).setup({});
		player.addPlugin(AssSubtitlesPlugin);
		await player.ready();
		const reopened = player.getPlugin(AssSubtitlesPlugin);

		await reopened?.subtitle(url);
		expect(settings[1]?.targetFps).toBe(30);
		await reopened?.targetFps(null);
	});

	it('SAFE-9 keeps an empty memory store and leaves fallback faces to the engine', async () => {
		await plugin.subtitle(url);
		const options = settings[0];

		expect(options).not.toHaveProperty('fallbackFonts');
		expect(await options?.storage?.get(url)).toBeNull();
		expect(await plugin.cachedFonts()).toEqual([]);
	});

	it('SAFE-5 separates scripts and faces across a sign-in change', async () => {
		await plugin.subtitle(url);
		const first = settings[0]?.storage;

		await first?.put(url, Uint8Array.of(42), { faces: [] });
		expect((await first?.get(url))?.bytes).toEqual(Uint8Array.of(42));
		player.auth(null);
		await plugin.subtitle(url);
		expect(await settings[1]?.storage?.get(url)).toBeNull();
	});

	it('SUBS-31 applies a viewer limit to the live renderer and saves it', async () => {
		await plugin.subtitle(url);
		await plugin.targetFps(24);
		expect(limits).toEqual([24]);
		expect(plugin.targetFps()).toBe(24);
		await plugin.targetFps(null);
		expect(limits).toEqual([24, undefined]);
	});

	it('SUBS-26 reduces work and cache under pressure and restores both', async () => {
		const memory = { jsHeapSizeLimit: 100, usedJSHeapSize: 98 };
		const video = player.videoElement;

		if (!video)
			throw new Error('Missing video');

		plugin.options({ engine: { governor: { maxFontBytes: 10 } } });
		const clock = new Proxy(performance, {
			has: (target, key) => key === 'memory' || key in target,
			get: (target, key) =>
				key === 'memory'
					? memory
					: Reflect.get(target, key),
		});

		vi.spyOn(window, 'performance', 'get').mockReturnValue(clock);
		await plugin.subtitle(url);
		const store = settings[0]?.storage;
		const bytes = new Uint8Array(8);

		await store?.put(url, bytes, { faces: [] });
		expect(await store?.get(url)).toBeNull();
		memory.usedJSHeapSize = 10;

		for (let i = 1; i <= 10; i++) {
			video.dispatchEvent(new Event('pause'));
			await vi.waitFor(() => expect(pictures.painted).toBe(i + 1));
		}

		await store?.put(url, bytes, { faces: [] });
		expect((await store?.get(url))?.bytes).toEqual(bytes);
		expect(limits).toEqual([30, undefined]);
	});

	it('SUBS-30 ignores identical picture geometry while a cue is visible', async () => {
		await plugin.subtitle(url);
		player.emit('videoRect', { rect: player.videoRect() });
		player.videoElement?.dispatchEvent(new Event('loadeddata'));
		player.videoElement?.dispatchEvent(new Event('playing'));
		expect(reached.filter((stepName) => stepName === 'initialFrame')).toHaveLength(1);
	});

	it('plugin/dispose-during-create-leaks-nothing', async () => {
		const release = holdAt('create');
		const job = plugin.subtitle(url);

		await vi.waitFor(() => expect(reached).toContain('create'));
		plugin.dispose();
		release();
		await job;

		expect(leftovers()).toEqual(nothing);
	});

	it('plugin/unsubscribes-every-renderer-handler', async () => {
		await plugin.subtitle(url);

		expect([...handlers.values()].sort()).toEqual(['error', 'fontsReady']);

		plugin.dispose();

		expect([...handlers.values()]).toEqual([]);
	});

	it('plugin/superseded-load-is-not-an-error', async () => {
		failure.code = 'libass:track/superseded';
		await plugin.subtitle(url);
		await plugin.subtitle(next);

		expect(reports).toEqual([]);
		expect(notices).toEqual(['libass:track/superseded']);
		expect(plugin.subtitle()).toBe(next);
	});

	it('plugin/failed-load-is-reported', async () => {
		failure.code = 'libass:track/invalid';
		await plugin.subtitle(url);

		expect(reports).toEqual(['libass:track/invalid']);
		expect(plugin.subtitle()).toBeNull();
	});

	it.each(['clearTrack', 'resolve', 'create', 'loadTrack', 'initialFrame'])(
		'plugin/dispose-at-every-await: %s', async (stage) => {
			if (stage === 'clearTrack') {
				await plugin.subtitle(url);
			}

			const release = holdAt(stage);

			vi.spyOn(player, 'resolveUrl').mockImplementation(async (path) => {
				await step('resolve');

				return buildResolvedUrl(path, path);
			});

			reached.length = 0;
			const job = plugin.subtitle(next);

			await vi.waitFor(() => expect(reached).toContain(stage));
			plugin.dispose();
			release();
			await job;

			expect(leftovers()).toEqual(nothing);
		});
});
