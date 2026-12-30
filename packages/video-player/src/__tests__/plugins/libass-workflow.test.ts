import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NMVideoPlayer } from '../../index';
import { AssSubtitlesPlugin } from '../../plugins/ass-subtitles';

const base = 'https://example.test/';
const url = `${base}sub.ass`;
const script = '[V4+ Styles]\nStyle: Default,Display,22\n[Events]\nDialogue: 0,0:00:00.00,0:00:02.00,Default,{\\fnSign\\fs48}hello';
const face = Uint8Array.from(atob('dHRjZgABAAAAAAACAAAAFAAAAEgAAQAAAAEAAAAAAABuYW1lAAAAAAAAADAAAAAYAAAAAQASAAMAAQQJAAEABgAAAE8AbgBlAAEAAAABAAAAAAAAbmFtZQAAAAAAAABkAAAAGAAAAAEAEgABAAAAAAABAAYAAABUAHcAbw=='), (char) =>
	char.charCodeAt(0));

// Different font files must have distinct bytes. Keep the TTC layout and
// replace the second face's three UTF-16BE family characters ("Two").
function fontResponse(path: string) {
	const bytes = face.slice();
	const family = path.slice(path.lastIndexOf('/') + 1).split('.')[0]?.padEnd(3, '_');

	if (!family)
		throw new Error('Missing fixture name');

	const names = new DataView(bytes.buffer, bytes.length - 6);

	for (let index = 0; index < 3; index++) {
		names.setUint16(index * 2, family.charCodeAt(index));
	}

	return new Response(bytes);
}

const receipts: unknown[] = [];
const commands: {
	kind: string;
	time?: number;
	text?: string;
	fonts?: { name: string }[];
	font?: { name: string };
}[] = [];
const terminated = vi.fn();
const painted = vi.fn();
const resized = vi.fn();
const beforePaint = vi.fn(async () => {});
const cleared = vi.fn();
const scale = vi.fn();
const network = vi.fn(async (path: string) => {
	if (path.endsWith('.json')) {
		return Response.json([
			{ file: 'a.ttf', family: ['Display'] },
			{ file: 'b.ttf', family: ['Sign'] },
			{ file: 'c.ttf', family: ['Unused'] },
		]);
	}

	if (path.endsWith('.ttf'))
		return fontResponse(path);

	return new Response(script);
});

vi.mock('@nomercy-entertainment/nomercy-libass', async (importOriginal) => {
	const api = await importOriginal<typeof import('@nomercy-entertainment/nomercy-libass')>();

	return {
		...api,
		MaskCompositor: class {
			clear = cleared;
			paint = painted;
			setSurface = resized;
			dispose = vi.fn();
		},
		async createLibassEngine(options: Parameters<typeof api.createLibassEngine>[0]) {
			const renderer = await api.createLibassEngine(options);

			vi.spyOn(renderer, 'setFontScale').mockImplementation(scale);
			const render = renderer.render.bind(renderer);

			vi.spyOn(renderer, 'render').mockImplementation(async (...args) => {
				const frame = await render(...args);

				await beforePaint();

				return frame;
			});

			return renderer;
		},
	};
});

class RendererWorker {
	onmessage?: (event: MessageEvent) => void;
	terminate = terminated;
	postMessage(message: { id: number; command: typeof commands[number] }) {
		receipts.push(message);
		commands.push(message.command);
		queueMicrotask(() => this.onmessage?.(new MessageEvent('message', { data: { id: message.id } })));
	}
}

let player: NMVideoPlayer;
let plugin: AssSubtitlesPlugin;
let host: HTMLDivElement;
const loads = () => commands.filter((command) => command.kind === 'load');
const receivedFonts = () => commands.flatMap((command) =>
	command.font
		? [command.font.name]
		: []);
const requested = () => network.mock.calls.map(([path]) => path);

beforeEach(async () => {
	receipts.length = commands.length = 0;
	vi.clearAllMocks();
	host = document.createElement('div');
	host.id = 'libass-workflow';
	document.body.appendChild(host);
	vi.stubGlobal('Worker', RendererWorker);

	vi.stubGlobal('fetch', (input: string | Request | URL) =>
		network(typeof input === 'object' && 'url' in input
			? input.url
			: String(input)));

	player = new NMVideoPlayer(host.id).setup({});
	player.addPlugin(AssSubtitlesPlugin);
	await player.ready();
	const installed = player.getPlugin(AssSubtitlesPlugin);

	if (!installed)
		throw new Error('Plugin missing');

	plugin = installed;
});

afterEach(async () => {
	await player.dispose();
	host.remove();
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('player bridge', () => {
	it('registers the plugin under its class', () => {
		expect(player.getPlugin(AssSubtitlesPlugin)).toBe(plugin);
	});

	it.each(['ass', 'ssa', 'ASS?version=1', 'sSa#cue'])('loads %s through player fetch', async (ext) => {
		const path = `${base}one.${ext}`;

		await plugin.subtitle(path);
		expect(plugin.subtitle()).toBe(path);
		expect(plugin.renderer()).toBeTruthy();
		expect(loads()[0]?.text).toBe(script);
		expect(JSON.stringify(receipts)).not.toContain(base);
		expect(requested()).toHaveLength(1);
	});

	it.each(['vtt', 'srt', 'txt'])('clears for %s or off', async (ext) => {
		await plugin.subtitle(url);
		await plugin.subtitle(`${base}one.${ext}`);
		expect(loads()).toHaveLength(1);
		expect(plugin.renderer()).toBeNull();
		expect(terminated).toHaveBeenCalledOnce();
		await plugin.subtitle(null);
		expect(plugin.subtitle()).toBeNull();
	});

	it('starts with an empty selection and font list', () => {
		expect(plugin.renderer()).toBeNull();
		expect(plugin.subtitle()).toBeNull();
		expect(plugin.fonts()).toEqual([]);
	});

	async function pausedPlayer(hasCallback: boolean, protectedVideo = false) {
		const video = document.createElement('video');
		const callbacks: VideoFrameRequestCallback[] = [];
		const request = (callback: VideoFrameRequestCallback) => callbacks.push(callback);

		const notify = (index: number, mediaTime: number) => {
			callbacks[index]?.(0, {
				mediaTime,
				expectedDisplayTime: 0,
				presentationTime: 0,
				presentedFrames: index + 1,
				width: 1280,
				height: 720,
			});
		};

		const state = {
			paused: true,
			readyState: 2,
			seeking: false,
			seconds: 1,
		};

		Object.defineProperties(video, {
			videoWidth: { value: 1280 },
			videoHeight: { value: 720 },
			readyState: { get: () => state.readyState },
			paused: { get: () => state.paused },
			...(protectedVideo
				? { mediaKeys: { value: {} } }
				: {}),
			currentTime: { get: () => state.seconds },
			seeking: { get: () => state.seeking },
			requestVideoFrameCallback: { value: hasCallback
				? request
				: undefined },
			cancelVideoFrameCallback: { value: vi.fn() },
		});

		player.container.append(video);
		player.videoElement = video;

		vi.spyOn(player, 'videoRect').mockReturnValue({
			x: 0,
			y: 0,
			width: 1280,
			height: 720,
			scale: 1,
		});

		await plugin.subtitle(url);
		const lastTime = () => commands.filter((command) => command.kind === 'render').at(-1)?.time;

		await vi.waitFor(() => expect(lastTime()).toBe(1000));

		return {
			video,
			state,
			lastTime,
			callbacks,
			notify,
		};
	}

	it.each([
		{ text: '{\\move(50,20,90,20)}[phone]', times: [1080] },
		{ text: 'Still line', times: [] },
	])('SUBS-27 only prepares moving signs in advance: $text', async ({ text, times }) => {
		const source = '[Events]\nDialogue: 0,0:00:00.00,0:00:03.00,Default,,0,0,0,,' + text;

		network.mockResolvedValueOnce(new Response(source));
		plugin.options({ aheadRendering: true });
		const { notify, state, lastTime } = await pausedPlayer(true);

		state.paused = false;
		notify(0, 1.04);
		await vi.waitFor(() => expect(lastTime()).toBe(1040));
		await vi.waitFor(() => expect(painted).toHaveBeenCalledTimes(2));
		notify(1, 1.04);
		const prepared = commands.filter((command) => command.kind === 'prepare');

		expect(loads()[0]?.text).toBe(source);
		expect(commands.filter((command) => command.kind === 'render')).toHaveLength(2);
		expect(prepared.map((command) => command.time)).toEqual(times);
		expect(commands.filter((command) => command.time === 1040)).toHaveLength(1);
	});

	it('SUBS-26 reduces work after a missed deadline and restores the viewer rate', async () => {
		const { notify, state } = await pausedPlayer(true);
		const renderer = plugin.renderer();

		if (!renderer)
			throw new Error('Missing renderer');

		await plugin.targetFps(50);
		const rates = vi.spyOn(renderer, 'setTargetFps');
		let now = 0;

		vi.spyOn(window.performance, 'now').mockImplementation(() => now);

		beforePaint.mockImplementationOnce(async () => {
			now += 41;
		});

		state.paused = false;

		for (let i = 0; i < 10; i++) {
			notify(i, 1 + (i + 1) / 25);
			await vi.waitFor(() => expect(painted).toHaveBeenCalledTimes(i + 2));
		}

		expect(rates.mock.calls).toEqual([[30], [50]]);
		await plugin.targetFps(null);
	});

	it('SUBS-31 keeps the chosen cadence while still redrawing on a cue boundary', async () => {
		const { notify, state, lastTime } = await pausedPlayer(true);

		state.paused = false;
		await plugin.targetFps(10);
		notify(0, 1.96);
		await vi.waitFor(() => expect(lastTime()).toBe(1960));
		notify(1, 1.98);
		notify(2, 2);
		await vi.waitFor(() => expect(lastTime()).toBe(2000));
		expect(commands.map((command) => command.time)).not.toContain(1980);
		await plugin.targetFps(null);
	});

	it('updates paused masks on videoRect without polling layout', async () => {
		const { callbacks } = await pausedPlayer(true);
		const reads = vi.mocked(player.videoRect).mock.calls.length;
		const rect = {
			x: 8,
			y: 10,
			width: 640,
			height: 360,
			scale: 0.5,
		};

		player.emit('videoRect', { rect });
		expect(resized).toHaveBeenLastCalledWith(expect.objectContaining({ videoRect: rect }));
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
		expect(player.videoRect).toHaveBeenCalledTimes(reads);
		expect(callbacks).toHaveLength(1);
	});

	it('draws a cropped picture at its full size, and the visible part after it', async () => {
		await pausedPlayer(true);
		const rect = {
			x: 0,
			y: 0,
			width: 1600,
			height: 720,
			scale: 1.25,
		};
		const lastRender = () => commands.filter((command) => command.kind === 'render').at(-1);

		player.emit('videoRect', { rect: { ...rect, picture: { width: 1600, height: 900 } } });
		await vi.waitFor(() => expect(lastRender()).toMatchObject({ zoomX: 1, zoomY: 1.25 }));

		player.emit('videoRect', { rect });
		await vi.waitFor(() => expect(lastRender()).toMatchObject({ zoomX: 1, zoomY: 1 }));
	});

	it('re-arms exactly one density listener and removes it when captions stop', async () => {
		const first = new EventTarget();
		const second = new EventTarget();
		const queries = vi.fn().mockReturnValueOnce(first).mockReturnValue(second);

		vi.stubGlobal('matchMedia', queries);
		vi.stubGlobal('devicePixelRatio', 1);
		await pausedPlayer(true);
		expect(queries).toHaveBeenCalledWith('(resolution: 1dppx)');
		vi.stubGlobal('devicePixelRatio', 2);
		first.dispatchEvent(new Event('change'));
		expect(resized).toHaveBeenLastCalledWith(expect.objectContaining({ density: 2 }));
		expect(queries).toHaveBeenLastCalledWith('(resolution: 2dppx)');
		first.dispatchEvent(new Event('change'));
		expect(queries).toHaveBeenCalledTimes(2);
		await plugin.subtitle(null);
		second.dispatchEvent(new Event('change'));
		expect(queries).toHaveBeenCalledTimes(2);
	});

	it.each(['paint', 'clear'])('waits for the initial paused protected mask until %s', async (action) => {
		let release = () => {};
		const gate = new Promise<void>((resolve) => {
			release = resolve;
		});

		beforePaint.mockImplementationOnce(() => gate);

		const settled = vi.fn();
		const selection = pausedPlayer(true, true).then(settled);

		try {
			await vi.waitFor(() => expect(beforePaint).toHaveBeenCalledOnce());
			expect(settled).not.toHaveBeenCalled();

			if (action === 'clear') {
				await plugin.subtitle(null);
			} else {
				release();
			}

			await selection;
			expect(settled).toHaveBeenCalledOnce();
		} finally {
			release();
			await selection;
		}
	});

	it('refreshes the same paused position without a video frame callback', async () => {
		const { video, lastTime } = await pausedPlayer(false);

		// A second seek to the same position must invalidate any pending
		// sample lookup even when the element clock does not change.
		const renders = () => commands.filter((command) => command.kind === 'render').length;
		const count = renders();

		video.dispatchEvent(new Event('seeking'));
		video.dispatchEvent(new Event('seeked'));
		await vi.waitFor(() => expect(renders()).toBeGreaterThan(count));
		expect(lastTime()).toBe(1000);
	});

	it('retires the protected overlay when the player accepts a seek before the native event', async () => {
		const { video, state, lastTime, notify } = await pausedPlayer(true);

		Object.defineProperty(video, 'mediaKeys', { value: {} });
		cleared.mockClear();
		await player.time(8);
		expect(cleared).toHaveBeenCalledOnce();
		expect(video.cancelVideoFrameCallback).toHaveBeenCalledWith(1);

		// The native event can arrive after a new picture has been submitted.
		state.seconds = 8;
		video.dispatchEvent(new Event('seeking'));
		notify(0, 1);
		video.dispatchEvent(new Event('seeked'));
		await vi.waitFor(() => expect(lastTime()).toBe(8000));
	});

	it('uses the presented media time even when the element is ahead', async () => {
		const { notify, state, lastTime } = await pausedPlayer(true);

		state.paused = false;
		state.seconds = 5;
		notify(0, 4.875);
		await vi.waitFor(() => expect(lastTime()).toBe(4875));
		expect(painted.mock.calls.at(-1)).toHaveLength(1);
	});

	it.each(['emptied', 'ended', 'loadstart', 'error'])(
		'clears the subtitle and ignores previously queued callbacks on %s', async (event) => {
			const { video, notify, lastTime } = await pausedPlayer(true);

			cleared.mockClear();
			painted.mockClear();
			video.dispatchEvent(new Event(event));
			notify(0, 4);
			await Promise.resolve();
			expect(cleared).toHaveBeenCalledOnce();
			expect(painted).not.toHaveBeenCalled();
			expect(lastTime()).toBe(1000);
		});

	it('rejects a worker reply that crosses a stop', async () => {
		const { notify } = await pausedPlayer(true);
		let release = () => {};
		const gate = new Promise<void>((resolve) => {
			release = resolve;
		});

		beforePaint.mockImplementationOnce(() => gate);
		painted.mockClear();
		cleared.mockClear();
		notify(0, 4);
		await vi.waitFor(() => expect(beforePaint).toHaveBeenCalledTimes(2));
		player.emit('stop');
		release();
		await new Promise<void>((resolve) => setTimeout(resolve, 0));
		expect(cleared).toHaveBeenCalledOnce();
		expect(painted).not.toHaveBeenCalled();
	});

	it('renders currentTime on animation frames only without native callbacks', async () => {
		const { state, lastTime } = await pausedPlayer(false);

		state.paused = false;
		state.seconds = 2.75;
		await vi.waitFor(() => expect(lastTime()).toBe(2750));
	});

	it('ignores callbacks from before and during a paused seek', async () => {
		const { video, state, lastTime, callbacks, notify } = await pausedPlayer(true);

		state.seconds = 8;
		state.seeking = true;
		video.dispatchEvent(new Event('seeking'));
		expect(video.cancelVideoFrameCallback).toHaveBeenCalledWith(1);
		// During the seek even the latest subscription can see the old frame.
		notify(1, 1);
		state.seeking = false;
		video.dispatchEvent(new Event('seeked'));
		// Simulate a callback already dispatched before cancellation.
		notify(0, 1);

		await vi.waitFor(() => expect(lastTime()).toBe(8000));
		expect(callbacks).toHaveLength(2);
		// The first post-seek callback can provide a more precise frame time.
		notify(1, 7.98);
		await vi.waitFor(() => expect(lastTime()).toBe(7980));

		state.seconds = 0.5;
		video.dispatchEvent(new Event('seeking'));
		video.dispatchEvent(new Event('seeked'));
		notify(2, 7.98);
		await vi.waitFor(() => expect(lastTime()).toBe(500));
	});

	it('stops asking for video frames when captions turn off', async () => {
		const { video, callbacks, notify } = await pausedPlayer(true);
		const renders = () => commands.filter((command) => command.kind === 'render').length;
		const drawn = renders();

		await plugin.subtitle(null);
		expect(video.cancelVideoFrameCallback).toHaveBeenCalledWith(callbacks.length);
		notify(callbacks.length - 1, 2);
		await Promise.resolve();
		expect(callbacks).toHaveLength(1);
		expect(renders()).toBe(drawn);
	});

	it('redraws a paused picture when a late font arrives', async () => {
		let finish: (value: Response) => void = () => {};

		await plugin.fonts([`${base}late.ttf`]);

		network.mockResolvedValueOnce(new Response(script))
			.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));

		const { lastTime } = await pausedPlayer(true);
		const renders = () => commands.filter((command) => command.kind === 'render').length;
		const drawn = renders();

		finish(fontResponse('late.ttf'));
		await vi.waitFor(() => expect(receivedFonts()).toEqual(['late.ttf']));
		await vi.waitFor(() => expect(renders()).toBeGreaterThan(drawn));
		expect(lastTime()).toBe(1000);
	});

	it('plugin/second-item-draws through the core selection event alone', async () => {
		const next = `${base}episode2.ass`;
		const items = [url, next].map((path, i) => ({
			id: String(i),
			title: `Episode ${i}`,
			file: `${base + i}.mp4`,
			subtitles: [{
				id: 'en',
				language: 'en',
				label: 'English',
				url: path,
			}],
		}));

		player.queue(items);
		player.item(0);
		await player.subtitle(0);
		await vi.waitFor(() => expect(plugin.subtitle()).toBe(url));
		expect(player.subtitleState()).toBe('on');
		player.item(1);
		expect(plugin.renderer()).toBeNull();
		await vi.waitFor(() => expect(plugin.subtitle()).toBe(next));
		player.emit('mediaReady');
		expect(loads()).toHaveLength(2);
		expect(requested()).toEqual([url, next]);
	});

	it('plugin/off-clears-same-frame and readiness cannot undo the selection', async () => {
		await plugin.subtitle(url);
		Object.assign(player, { subtitle: () => ({ index: 0, track: { url } }) });
		player.emit('subtitle', { track: null });
		expect(plugin.renderer()).toBeNull();
		expect(cleared).toHaveBeenCalled();
		player.emit('mediaReady');
		await Promise.resolve();
		expect(plugin.subtitle()).toBeNull();
		expect(requested()).toEqual([url]);
	});

	it('plugin/track-switch-replaces-overlay-same-frame', async () => {
		const next = `${base}next.ass`;

		await plugin.subtitle(url);
		Object.assign(player, { subtitles: () => [{ url }, { url: next }] });
		player.emit('subtitle', { track: 1 });
		expect(cleared).toHaveBeenCalled();
		expect(plugin.renderer()).toBeNull();
		await vi.waitFor(() => expect(plugin.subtitle()).toBe(next));
	});

	it('plugin/quick-switches-one-load', async () => {
		const next = `${base}last.ass`;

		Object.assign(player, { subtitles: () => [{ url }, { url: next }] });

		for (const track of [0, 1, 0, 1]) {
			player.emit('subtitle', { track });
		}

		await vi.waitFor(() => expect(plugin.subtitle()).toBe(next));
		expect(requested()).toEqual([next]);
	});

	it('coalesces repeated selection while pending and after success', async () => {
		await Promise.all([plugin.subtitle(url), plugin.subtitle(url)]);
		await plugin.subtitle(url);
		expect(loads()).toHaveLength(1);
		expect(requested()).toEqual([url]);
	});

	it.each([null, `${base}new.ssa`])('rejects stale bytes after selecting %s', async (next) => {
		let finish: (value: Response) => void = () => {};

		network.mockImplementationOnce(() => new Promise((resolve) => {
			finish = resolve;
		}));

		const first = plugin.subtitle(url);

		await vi.waitFor(() => expect(network).toHaveBeenCalledOnce());
		await plugin.subtitle(next);
		finish(new Response('stale'));
		await first;
		expect(plugin.subtitle()).toBe(next);

		expect(loads().map((load) => load.text)).toEqual(next
			? [script]
			: []);
	});

	it('retries one transient fetch failure', async () => {
		network.mockRejectedValueOnce(new Error('offline'));
		await plugin.subtitle(url);
		expect(requested()).toEqual([url, url]);
		expect(loads()).toHaveLength(1);
	});

	it('surfaces a repeated failure and allows a later retry', async () => {
		network.mockRejectedValueOnce(new Error('offline')).mockRejectedValueOnce(new Error('offline'));
		await plugin.subtitle(url);
		expect(plugin.subtitle()).toBeNull();
		expect(requested()).toEqual([url, url]);
		await plugin.subtitle(url);
		expect(plugin.subtitle()).toBe(url);
	});

	it.each(['ass', 'ssa'])('keeps %s script sizes independent of VTT settings', async (ext) => {
		player.subtitleStyle({ fontSize: 150 });
		await plugin.subtitle(`${base}sub.${ext}`);
		player.subtitleStyle({ fontSize: 75 });

		expect(scale).not.toHaveBeenCalled();
		expect(loads()).toHaveLength(1);
		expect(loads()[0]?.text).toBe(script);
	});

	it('keeps the font scale set on the renderer for the next track', async () => {
		await plugin.subtitle(url);
		plugin.renderer()?.setFontScale(1.5);
		await plugin.subtitle(`${base}next.ass`);

		expect(scale.mock.calls).toEqual([[1.5]]);
	});

	it('closes the native worker once on repeated disposal', async () => {
		await plugin.subtitle(url);
		plugin.dispose();
		plugin.dispose();
		expect(terminated).toHaveBeenCalledOnce();
		expect(plugin.renderer()).toBeNull();
	});
});

describe('fonts and item boundaries', () => {
	it.each(['track', 'list'])('skips unused direct fonts with the manifest in a %s', async (place) => {
		const manifest = { file: `${base}fonts.json`, kind: 'fonts' };
		const direct = ['a', 'b', 'c', 'extra'].map((name) => ({ file: `${base}${name}.ttf` }));

		const item = place === 'track'
			? {
					file: url,
					fonts: direct,
					tracks: [manifest],
				}
			: { file: url, fonts: [manifest, ...direct] };

		Object.assign(player, { item: () => item });

		await plugin.subtitle(url);
		await vi.waitFor(() => expect(receivedFonts()).toHaveLength(3));

		expect(requested().sort()).toEqual([
			url,
			manifest.file,
			`${base}a.ttf`,
			`${base}b.ttf`,
			`${base}extra.ttf`,
		].sort());
	});

	it.each(['', '/'])('skips unused direct fonts given as server paths, base ending "%s"', async (end) => {
		const server = 'https://example.test/share';

		player.baseUrl(server + end);

		const item = {
			id: 'server-paths',
			url: '/video.mp4',
			fonts: ['a', 'b', 'c'].map((name) => ({ file: `/${name}.ttf` })),
			tracks: [{ kind: 'fonts', file: '/fonts.json' }],
		};

		// The test DOM never plays the video, so the load itself stays pending.
		player.queue([item]);
		void player.item(item);

		await vi.waitFor(() =>
			expect(player.item()).toHaveProperty('tracks.0.file', `${server}/fonts.json`));

		await plugin.subtitle(url);
		await vi.waitFor(() => expect(receivedFonts()).toHaveLength(2));

		expect(requested().sort()).toEqual([
			url,
			`${server}/a.ttf`,
			`${server}/b.ttf`,
			`${server}/fonts.json`,
		].sort());
	});

	it('keeps all direct fonts when the server omits families', async () => {
		await plugin.fonts([`${base}one.ttf`, `${base}two.ttf`]);
		await plugin.subtitle(url);
		await vi.waitFor(() => expect(receivedFonts()).toHaveLength(2));
		await plugin.fonts([`${base}three.ttf`]);
		await vi.waitFor(() => expect(receivedFonts()).toContain('three.ttf'));
		expect(plugin.fonts()).toEqual([`${base}three.ttf`]);
	});

	it('does not refetch a cached font on a track switch within the same item', async () => {
		await plugin.fonts([`${base}one.ttf`]);
		await plugin.subtitle(url);
		await vi.waitFor(() => expect(receivedFonts()).toHaveLength(1));
		await plugin.subtitle(`${base}two.ssa`);
		await vi.waitFor(() => expect(receivedFonts()).toHaveLength(2));
		expect(requested().filter((path) => path.endsWith('.ttf'))).toHaveLength(1);
		expect(loads()).toHaveLength(2);
	});

	it('loads once when the player fills in the addresses of the same item', async () => {
		player.baseUrl('https://example.test');

		const item = {
			id: 'filled-in',
			url: '/video.mp4',
			tracks: [{
				kind: 'subtitles',
				file: '/sub.ass',
				language: 'eng',
			}],
		};

		player.queue([item]);
		await player.subtitle(0);
		await vi.waitFor(() => expect(plugin.subtitle()).toBe(url));

		// The test DOM never plays the video, so the load itself stays pending.
		void player.item(item);

		await vi.waitFor(() =>
			expect(player.item()).toHaveProperty('tracks.0.file', url));

		await player.subtitle(0);
		await vi.waitFor(() => expect(plugin.subtitle()).toBe(url));

		expect(requested().filter((path) => path === url)).toHaveLength(1);
	});

	it('releases the cache when leaving an item', async () => {
		await plugin.fonts([`${base}one.ttf`]);
		await plugin.subtitle(url);
		await vi.waitFor(() => expect(receivedFonts()).toHaveLength(1));
		Object.assign(player, { item: () => ({ id: 'other', file: `${base}other.mp4` }) });
		player.emit('subtitle', { track: null });
		await plugin.subtitle(url);
		await vi.waitFor(() => expect(receivedFonts()).toHaveLength(2));
		expect(requested().filter((path) => path.endsWith('.ttf'))).toHaveLength(2);
	});

	it('continues after an unavailable font', async () => {
		await plugin.fonts([`${base}bad.ttf`, `${base}ok.ttf`]);
		network.mockResolvedValueOnce(new Response(script)).mockRejectedValueOnce(new Error('missing'));
		await plugin.subtitle(url);
		await vi.waitFor(() => expect(receivedFonts()).toEqual(['ok.ttf']));
	});
});

describe('font request policy', () => {
	const manifest = `${base}fonts.json`;

	it.each(['invalid', 'offline'])('does not cache an %s manifest', async (problem) => {
		await plugin.fonts([manifest]);
		network.mockResolvedValueOnce(new Response(script));

		if (problem === 'invalid') {
			network.mockResolvedValueOnce(new Response('<html>'));
		} else {
			network.mockRejectedValueOnce(new Error('offline'));
		}

		await plugin.subtitle(url);
		expect(loads()[0]?.fonts).toHaveLength(0);
		await plugin.subtitle(`${base}other.ass`);
		expect(requested().filter((path) => path === manifest)).toHaveLength(2);
		await vi.waitFor(() => expect(receivedFonts().sort()).toEqual(['a.ttf', 'b.ttf']));
	});

	it('downloads all files from an older manifest without family names', async () => {
		Object.assign(player, { item: () => ({ tracks: [{ kind: 'fonts', file: manifest }] }) });

		network.mockResolvedValueOnce(new Response(script))
			.mockResolvedValueOnce(Response.json(['a.ttf', 'b.ttf', 'c.ttf']));

		await plugin.subtitle(url);
		await vi.waitFor(() => expect(receivedFonts().sort()).toEqual(['a.ttf', 'b.ttf', 'c.ttf']));
	});

	it('permits a retry when a response contains HTML instead of a font', async () => {
		await plugin.fonts([`${base}font.ttf`]);
		network.mockResolvedValueOnce(new Response(script)).mockResolvedValueOnce(new Response('<html>'));
		await plugin.subtitle(url);
		expect(loads()[0]?.fonts).toHaveLength(0);
		await plugin.subtitle(`${base}other.ass`);
		await vi.waitFor(() => expect(receivedFonts()).toEqual(['font.ttf']));
	});

	it('renders while an earlier font is pending and installs each response once', async () => {
		const urls = ['1.ttf', '2.ttf', '3.ttf'].map((name) => base + name);
		let finish: (value: Response) => void = () => {};

		await plugin.fonts(urls);

		network.mockResolvedValueOnce(new Response(script))
			.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));

		const done = plugin.subtitle(url);

		await done;
		expect(plugin.renderer()?.state()).toBe('ready');
		await vi.waitFor(() => expect(receivedFonts().sort()).toEqual(['2.ttf', '3.ttf']));
		expect(requested()).toEqual([url, ...urls]);
		finish(fontResponse('1.ttf'));
		await vi.waitFor(() => expect(receivedFonts().sort()).toEqual(['1.ttf', '2.ttf', '3.ttf']));
	});

	it('fetches the script, manifest and fonts from the base URL with the sign-in', async () => {
		const seen = new Map<string, string | null>();

		vi.stubGlobal('fetch', (request: Request) => {
			seen.set(request.url, request.headers.get('Authorization'));

			return network(request.url);
		});

		player.baseUrl(base.slice(0, -1));
		player.auth({ bearerToken: 'fixture' });
		await plugin.fonts(['/fonts.json']);
		await plugin.subtitle('/sub.ass');
		await vi.waitFor(() => expect(receivedFonts()).toHaveLength(2));

		expect(Object.fromEntries(seen)).toEqual({
			[url]: 'Bearer fixture',
			[manifest]: 'Bearer fixture',
			[`${base}a.ttf`]: 'Bearer fixture',
			[`${base}b.ttf`]: 'Bearer fixture',
		});
	});

	it('warns once for a font the server does not have', async () => {
		const warnings: string[] = [];

		player.on('warning', ({ error }) => {
			warnings.push(error.code);
		});

		await plugin.fonts([`${base}gone.ttf`, `${base}ok.ttf`]);

		network.mockResolvedValueOnce(new Response(script))
			.mockResolvedValueOnce(new Response(null, { status: 404 }));

		await plugin.subtitle(url);
		await vi.waitFor(() => expect(receivedFonts()).toEqual(['ok.ttf']));
		expect(warnings).toEqual(['libass:font/missing']);
	});

	it('keeps URL credentials out of worker requests', async () => {
		await plugin.fonts([`${base}font.ttf?access_token=secret`]);
		await plugin.subtitle(`${url}?access_token=secret`);
		expect(JSON.stringify(receipts)).not.toContain('secret');
	});
});
