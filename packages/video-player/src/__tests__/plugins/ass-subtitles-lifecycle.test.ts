import { buildResolvedUrl } from '@nomercy-entertainment/nomercy-player-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NMVideoPlayer } from '../../index';
import { AssSubtitlesPlugin } from '../../plugins/ass-subtitles';
import { failure, handlers, holdAt, open, reached, resetFake, step } from './ass-subtitles-fake';

vi.mock('@nomercy-entertainment/nomercy-libass', async (importOriginal) => {
	const { fakeLibass } = await import('./ass-subtitles-fake');

	return fakeLibass(await importOriginal());
});

const url = 'https://example.test/one.ass';
const next = 'https://example.test/two.ass';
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
