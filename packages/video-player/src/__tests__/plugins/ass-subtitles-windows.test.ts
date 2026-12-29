import type { TrackRenderer } from '@nomercy-entertainment/nomercy-libass';
import type { SubtitleLine, SubtitleLines } from '../../plugins/ass-subtitles/windows';
import { describe, expect, it } from 'vitest';
import { windowedTrack } from '../../plugins/ass-subtitles/windowedTrack';
import { SubtitleWindows } from '../../plugins/ass-subtitles/windows';
import shared from '../fixtures/subtitle-windows.cases.json';

interface Answer {
	from_ms: number;
	to_ms: number;
	more: boolean;
	over_cap: boolean;
	events: Event[];
}

interface Event {
	number: number;
	start_ms: number;
	duration_ms: number;
	data: string;
}

// What libass keeps: one line for each number, until the player drops it.
class Held implements SubtitleLines {
	readonly lines = new Map<number, SubtitleLine>();
	headers: string[] = [];

	async open(header: string) {
		this.headers.push(header);
		this.lines.clear();
	}

	async add(events: readonly SubtitleLine[]) {
		for (const line of events) {
			if (!this.lines.has(line.number)) {
				this.lines.set(line.number, line);
			}
		}
	}

	async dropBefore(positionMs: number) {
		for (const line of this.lines.values()) {
			if (line.startMs + line.durationMs < positionMs) {
				this.lines.delete(line.number);
			}
		}
	}

	async clear() {
		this.lines.clear();
	}

	numbers() {
		return [...this.lines.keys()].sort((left, right) => left - right);
	}
}

const header = {
	contract: 1,
	version: 'v1',
	header: '[Events]\n',
	duration_ms: 100_000,
	events: 3,
	skipped_lines: 0,
	bytes: 500,
};

function answer(from: number, to: number, more: boolean, numbers: [number, number, number][] = []) {
	return {
		contract: 1,
		version: 'v1',
		from_ms: from,
		to_ms: to,
		more,
		over_cap: false,
		events: numbers.map(entry),
	};
}

function entry([number, start, duration]: [number, number, number]) {
	return {
		number,
		start_ms: start,
		duration_ms: duration,
		data: `${number},0,Default,,0,0,0,,line`,
	} as const satisfies Event;
}

describe('a line the engine would refuse', () => {
	it('is left out, so that the rest of its window is drawn', async () => {
		const { feed, held } = server({ 0: answer(0, 60_000, false, [
			[0, 1_000, 2_000],
			[1, 2_000, 0],
			[2, 3_000, 0.5],
			[3, 4_000, 1],
		]) });

		await feed.start(0);

		expect(held.numbers()).toEqual([0, 3]);
	});
});

function server(windows: Record<number, object>, head: object = header) {
	const asked: (number | 'header')[] = [];
	const held = new Held();
	const failures: unknown[] = [];
	let shown = 0;
	const gates = new Map<number, Promise<void>>();
	const answers = { ...windows };
	const state = { head };
	const feed = new SubtitleWindows({
		async read(fromMs) {
			asked.push(fromMs ?? 'header');

			if (fromMs === undefined)
				return state.head;

			await gates.get(fromMs);

			const found = answers[fromMs];

			if (found === undefined || found instanceof Error) {
				throw found ?? new Error(`no answer for ${fromMs}`);
			}

			return found;
		},
		lines: held,
		shown: () => {
			shown++;
		},
		failed: (error) => failures.push(error),
	});

	function hold(from: number) {
		let release = () => {};

		const gate = new Promise<void>((resolve) => {
			release = resolve;
		});

		gates.set(from, gate);

		return release;
	}

	return {
		feed,
		held,
		asked,
		failures,
		answers,
		state,
		hold,
		shown: () => shown,
	};
}

describe('subtitle windows: the shared cases', () => {
	it.each(shared.cases)('$name', async (row) => {
		const windows: Answer[] = row.windows.map((item) => item.answer);
		const answers = row.windows.map((item) => {
			const body = {
				...item.answer,
				version: 'v1',
			};

			return [item.from, body] as const;
		});
		const head = {
			...header,
			...row.header,
		};
		const served = server(Object.fromEntries(answers), head);
		const events = windows.flatMap((window) => window.events);
		const last = windows.at(-1);
		const end = !last || last.more
			? (last?.to_ms ?? 0) / 2
			: last.to_ms;

		await served.feed.start(0);

		for (let at = 0; at < end; at += 500) {
			await served.feed.time(at);

			const onScreen = events.filter((event) =>
				event.start_ms <= at && at < event.start_ms + event.duration_ms);
			const expected = onScreen.map((event) => event.number);

			expect(served.held.numbers(), `at ${at}`).toEqual(expect.arrayContaining(expected));
		}

		expect(served.failures).toEqual([]);
	});
});

describe('subtitle windows: asking', () => {
	const film = {
		0: answer(0, 60_000, true, [[0, 1000, 2000]]),
		60_000: answer(60_000, 120_000, false, [[1, 61_000, 2000]]),
		200_000: answer(200_000, 260_000, false, [[2, 201_000, 2000]]),
	};

	it('asks the header and then the window at the position', async () => {
		const served = server(film);

		await served.feed.start(0);

		expect(served.asked).toEqual(['header', 0]);
		expect(served.held.headers).toEqual(['[Events]\n']);
		expect(served.held.numbers()).toEqual([0]);
		expect(served.shown()).toBe(1);
	});

	it('asks the next window before this one ends, once, and drops what is past', async () => {
		const served = server(film);

		await served.feed.start(0);
		await served.feed.time(10_000);
		expect(served.asked).toEqual(['header', 0]);

		await Promise.all([served.feed.time(46_000), served.feed.time(46_100)]);

		expect(served.asked).toEqual(['header', 0, 60_000]);
		expect(served.held.numbers()).toEqual([1]);
	});

	it('asks nothing after the last window, and asks a seek outside it again', async () => {
		const served = server(film);

		await served.feed.start(0);
		await served.feed.time(50_000);
		await served.feed.time(500_000);
		expect(served.asked).toEqual(['header', 0, 60_000]);

		served.answers[0] = answer(0, 60_000, true, [[0, 1000, 2000]]);
		await served.feed.seek(0);

		expect(served.asked).toEqual(['header', 0, 60_000, 0]);
		expect(served.held.numbers()).toEqual([0]);
	});

	it('asks nothing for a seek inside the held time', async () => {
		const served = server(film);

		await served.feed.start(0);
		await served.feed.seek(30_000);

		expect(served.asked).toEqual(['header', 0]);
	});

	it('throws away the answer for an old seek', async () => {
		const served = server(film);

		await served.feed.start(0);
		const release = served.hold(200_000);
		const far = served.feed.seek(200_000);

		await served.feed.seek(61_000 - 1000);
		release();
		await far;

		expect(served.held.numbers()).toEqual([1]);
	});

	it('throws away the answer that arrives for a closed track', async () => {
		const served = server(film);

		await served.feed.start(0);
		const release = served.hold(200_000);
		const far = served.feed.seek(200_000);

		served.feed.close();
		release();
		await far;

		expect(served.held.numbers()).toEqual([0]);
		expect(served.failures).toEqual([]);
	});

	it('starts again when the version changed', async () => {
		const served = server(film);

		await served.feed.start(0);

		served.state.head = {
			...header,
			version: 'v2',
			header: '[Events]\nnew',
		};

		served.answers[60_000] = {
			...answer(60_000, 120_000, false, [[1, 61_000, 2000]]),
			version: 'v2',
		};

		await served.feed.time(50_000);

		expect(served.asked).toEqual(['header', 0, 60_000, 'header', 60_000]);
		expect(served.held.headers).toEqual(['[Events]\n', '[Events]\nnew']);
		expect(served.held.numbers()).toEqual([1]);
	});

	it('tells a failed window once, and does not ask again on every tick', async () => {
		const served = server({ 0: film[0] });

		await served.feed.start(0);
		await served.feed.time(50_000);
		await served.feed.time(50_250);
		await served.feed.time(55_000);

		expect(served.asked).toEqual(['header', 0, 60_000]);
		expect(served.failures).toHaveLength(1);
		expect(served.held.numbers()).toEqual([0]);

		served.answers[60_000] = film[60_000];
		await served.feed.time(60_000);

		expect(served.held.numbers()).toEqual([1]);
	});

	it.each([
		['another contract', { ...header, contract: 2 }],
		['no header text', { ...header, header: undefined }],
	])('refuses to start: %s', async (_name, head) => {
		const served = server(film, head);

		await expect(served.feed.start(0)).rejects.toThrow('subtitle');
		expect(served.held.headers).toEqual([]);
	});

	it('knows the size of the whole file after the header', async () => {
		const served = server(film);

		expect(served.feed.fileBytes).toBeUndefined();
		await served.feed.start(0);
		expect(served.feed.fileBytes).toBe(500);
	});

	it('keeps the query an address already has, as a cast address with a token has', async () => {
		const asked: string[] = [];
		const done = async () => {};
		const engine = {
			loadTrack: done,
			addEvents: done,
			dropEventsBefore: done,
			clearEvents: done,
		} as unknown as TrackRenderer;
		const track = windowedTrack({
			engine,
			url: 'https://example.test/nl.ass',
			windows: 'https://example.test/nl/windows?token=made-up',
			fonts: [],
			baseUrl: undefined,
			signal: new AbortController().signal,
			read: async (address) => {
				asked.push(address);

				return address.includes('from=')
					? answer(0, 60_000, false)
					: header;
			},
			shown: () => {},
			failed: () => {},
		});

		await track.start(0);

		expect(asked).toEqual([
			'https://example.test/nl/windows?token=made-up',
			'https://example.test/nl/windows?token=made-up&from=0',
		]);
	});
});
