import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NMVideoPlayer } from '../../index';
import { AssSubtitlesPlugin } from '../../plugins/ass-subtitles';
import { WholeFileFallback } from '../../plugins/ass-subtitles/windowedTrack';
import { loads, reading, renders, resetFake, tracked } from './ass-subtitles-fake';

vi.mock('@nomercy-entertainment/nomercy-libass', async (importOriginal) => {
	const { fakeLibass } = await import('./ass-subtitles-fake');

	return fakeLibass(await importOriginal());
});

const file = 'https://example.test/subtitles/film.eng.full.ass';
const windows = `${file}/parts`;
const header = {
	contract: 1,
	version: 'v1',
	header: '[Events]\n',
	duration_ms: 90_000,
	events: 2,
	skipped_lines: 0,
	bytes: 4000,
};

function timeWindow(from: number, more: boolean) {
	return {
		contract: 1,
		version: 'v1',
		from_ms: from,
		to_ms: from + 60_000,
		more,
		over_cap: false,
		events: [line(from)],
	};
}

function line(from: number) {
	const number = from / 1000;

	return {
		number,
		start_ms: from,
		duration_ms: 2000,
		data: `${number},0,Default,,0,0,0,,a`,
	};
}

let answers: Map<string, unknown>;
let asked: string[];
let player: NMVideoPlayer;
let plugin: AssSubtitlesPlugin;
let host: HTMLDivElement;
let video: HTMLVideoElement;
let reports: { code: string; fallback?: unknown }[];

function serve() {
	asked = [];

	answers = new Map<string, unknown>([
		[windows, header],
		[`${windows}?from=0`, timeWindow(0, true)],
		[`${windows}?from=60000`, timeWindow(60_000, false)],
		[`${windows}?from=300000`, timeWindow(300_000, false)],
	]);

	vi.stubGlobal('fetch', async (input: string | URL | Request) => {
		const address = input instanceof Request
			? input.url
			: String(input);

		asked.push(address);

		const answer = answers.get(address);

		if (answer instanceof Response)
			return answer;

		return answer === undefined
			? new Response('{}', { status: 404 })
			: Response.json(answer);
	});
}

function attachVideo() {
	video = document.createElement('video');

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

async function open(options: { wholeFileLimitBytes?: number; windows?: string | null } = {}) {
	player = new NMVideoPlayer(host.id).setup({});
	player.addPlugin(AssSubtitlesPlugin, { ...limit(options.wholeFileLimitBytes) });
	await player.ready();

	const installed = player.getPlugin(AssSubtitlesPlugin);

	if (!installed)
		throw new Error('Plugin missing');

	plugin = installed;
	playItem(options.windows === null);

	player.on('warning', ({ error }) =>
		reports.push({
			code: error.code,
			fallback: error.context?.['fallback'],
		}));

	attachVideo();
}

function limit(bytes: number | undefined) {
	return bytes === undefined
		? {}
		: { wholeFileLimitBytes: bytes };
}

function playItem(wholeOnly: boolean) {
	const track = {
		kind: 'subtitles',
		file,
		...(wholeOnly
			? {}
			: { windows }),
	};
	const item = {
		id: 'film',
		url: 'https://example.test/film.m3u8',
		tracks: [track],
	};

	vi.spyOn(player, 'item').mockImplementation(() => item);
}

beforeEach(() => {
	resetFake();
	serve();
	reports = [];
	host = document.createElement('div');
	host.id = 'ass-parts';
	document.body.appendChild(host);
});

afterEach(async () => {
	await player.dispose();
	host.remove();
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

const sources = () => loads.map((load) => load.kind);

describe('ass-subtitles in time windows', () => {
	it('opens the header and feeds the window at the position', async () => {
		await open();
		await plugin.subtitle(file);

		expect(asked).toEqual([windows, `${windows}?from=0`]);
		expect(sources()).toEqual(['header']);
		expect(tracked()).toEqual([0]);
		expect(plugin.subtitle()).toBe(file);
	});

	it('takes the whole file when the track has no windows field', async () => {
		await open({ windows: null });
		await plugin.subtitle(file);

		expect(asked).toEqual([]);
		expect(sources()).toEqual(['url']);
	});

	it('asks a seek outside the held time at the new place, and draws it once while paused', async () => {
		await open();
		await plugin.subtitle(file);
		await plugin.subtitle(file);
		const drawn = renders.count;

		video.currentTime = 300;
		video.dispatchEvent(new Event('seeking'));
		video.dispatchEvent(new Event('seeked'));

		await vi.waitFor(() => expect(tracked()).toEqual([300]));
		expect(asked.at(-1)).toBe(`${windows}?from=300000`);
		await vi.waitFor(() => expect(renders.count).toBeGreaterThan(drawn));
	});

	it('falls back to the whole file when the header fails, and tells it with a code', async () => {
		await open();
		answers.delete(windows);
		await plugin.subtitle(file);

		expect(sources()).toEqual(['url']);
		expect(reports).toEqual([{ code: 'video:subtitles/windows-failed', fallback: 'whole-file' }]);
		expect(plugin.subtitle()).toBe(file);
	});

	it('takes the whole file when a window fails and the file is inside the limit', async () => {
		await open();
		answers.delete(`${windows}?from=0`);
		await plugin.subtitle(file);

		expect(sources()).toEqual(['header', 'url']);
		expect(reports.map((report) => report.fallback)).toEqual(['whole-file']);
	});

	it('falls back when a later window fails during playback', async () => {
		await open();
		answers.delete(`${windows}?from=60000`);
		await plugin.subtitle(file);

		video.currentTime = 50;
		video.dispatchEvent(new Event('seeked'));

		await vi.waitFor(() => expect(sources()).toEqual(['header', 'url']));
		expect(reports.map((report) => report.fallback)).toEqual(['whole-file']);
	});

	it('refuses a whole file that arrives over the limit when the size was not known', () => {
		const told: string[] = [];
		const tell = (_url: string, kind: string) => told.push(kind);
		const fallback = new WholeFileFallback(() => 1000, tell);

		expect(fallback.take(file, new Error('no header'), undefined)).toBe(true);
		expect(() => fallback.accept(file, 1000)).not.toThrow();
		expect(() => fallback.accept(file, 1001)).toThrow('over the whole-file limit');
		expect(told).toEqual(['whole-file', 'too-large']);
	});

	it('does not take a whole file over the limit, and stays alive', async () => {
		await open({ wholeFileLimitBytes: 1000 });
		answers.delete(`${windows}?from=0`);
		await plugin.subtitle(file);

		expect(sources()).toEqual(['header']);

		expect(reports.map((report) => report.code))
			.toEqual(['video:subtitles/windows-failed', 'video:subtitles/too-large']);

		expect(plugin.subtitle()).toBeNull();
	});
});

describe('ass-subtitles and a file that is too large', () => {
	const signed = `${file}?token=madeUpToken123`;
	const whole = 'x'.repeat(2000);
	let facts: { code: string; context?: Record<string, unknown> | undefined }[];

	async function show(wholeFileLimitBytes?: number) {
		await open({
			windows: null,
			...limit(wholeFileLimitBytes),
		});

		facts = [];

		player.on('warning', ({ error }) =>
			facts.push({
				code: error.code,
				context: error.context,
			}));

		player.on('error', ({ error }) =>
			facts.push({ code: error.code }));

		reading.on = true;
		await plugin.subtitle(signed);
	}

	beforeEach(() => answers.set(signed, whole));

	it('loads any size when the app sets no limit', async () => {
		await show();

		expect(facts).toEqual([]);
		expect(plugin.subtitle()).toBe(signed);
	});

	it('refuses a whole read over the limit the app set, and tells the sizes', async () => {
		await show(1000);

		expect(facts).toEqual([{
			code: 'video:subtitles/too-large',
			context: {
				url: file,
				sizeBytes: 2002,
				limitBytes: 1000,
			},
		}]);

		expect(plugin.subtitle()).toBeNull();
	});

	it('tells an allocation that fails while reading with the same code', async () => {
		const answer = new Response(whole);

		vi.spyOn(answer, 'arrayBuffer').mockRejectedValue(new RangeError('Array buffer allocation failed'));
		answers.set(signed, answer);
		await show();

		expect(facts.map((fact) => fact.code)).toEqual(['video:subtitles/too-large']);
		expect(facts[0]?.context?.['url']).toBe(file);
		expect(plugin.subtitle()).toBeNull();
	});

	it('tells an allocation that fails in the engine with the same code and the size', async () => {
		reading.fails = new RangeError('Out of memory');
		await show();

		expect(facts).toEqual([{
			code: 'video:subtitles/too-large',
			context: { url: file, sizeBytes: 2002 },
		}]);
	});
});
