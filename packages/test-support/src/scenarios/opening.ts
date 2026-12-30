import type { FakeEngine } from './engine';
import type { Playable } from './player';

import { setImmediate } from 'node:timers/promises';
import { merge } from '@nomercy-entertainment/strict-typescript/array';
import { vi } from 'vitest';

import items from '../../../core/scenarios/player/items.json';
import { fakeEngine } from './engine';

const interruptions = [
	'lifecycle/stop-cancels-load',
	'lifecycle/dispose-while-loading',
	'pause',
	'toggle',
	'toggle twice',
	'toggle twice in the same turn',
	'stop then play',
	'stop and play in the same turn',
] as const;
const stages = ['before metadata', 'after metadata', 'during play'] as const;

const selections = ['toggle autoplay', 'toggle paused', 'skip'] as const;

export const openingCases = merge(
	stages.flatMap((stage) => interruptions.map((action) => [action, stage] as const)),
	selections.map((action) => [action, 'before metadata'] as const),
);

type Action = typeof interruptions[number] | typeof selections[number];
type Stage = typeof stages[number];
type Title = Pick<typeof items[number], 'id' | 'title' | 'url'>;

interface Seeking extends Pick<Playable<Title>, 'time' | 'rewind' | 'forward'> {
	on: (name: 'beforeSeek', listener: (event: { data: { time: number } }) => void) => void;
}

type Controls = 'ready' | 'play' | 'pause' | 'stop' | 'dispose' | 'playState' | 'togglePlayback';

interface Transport extends Seeking, Pick<Playable<Title>, Controls> {
	item: (index: number, options: { autoplay: boolean }) => void;
}

interface Screen {
	player: Transport;
	element: () => HTMLMediaElement | undefined;
	append: (title: Title) => void;
	events: string[];
}

function command(player: Transport, action: Action) {
	switch (action) {
		case 'lifecycle/dispose-while-loading':
			return player.dispose();
		case 'pause':
			return player.pause();
		case 'toggle':
		case 'toggle twice':
		case 'toggle twice in the same turn':
		case 'toggle autoplay':
		case 'toggle paused':
			return player.togglePlayback();
		default:
			return player.stop();
	}
}

async function reach(engine: FakeEngine, media: HTMLMediaElement, stage: Stage) {
	if (stage === 'before metadata') return;

	engine.metadata(media);

	if (stage === 'during play') {
		await vi.waitUntil(() => !media.paused);
	}
}

async function openMedia(screen: Screen, engine: FakeEngine, stage: Stage) {
	await vi.waitUntil(() => engine.opened.length > 0);
	const media = screen.element();

	if (!media)
		throw new Error('Missing media element');

	const starts: string[] = [];
	const record = (event: Event) => starts.push(event.type);

	media.addEventListener('playing', record);

	await reach(engine, media, stage);

	return {
		media,
		starts,
		record,
	};
}

async function changePlayback(player: Transport, action: Action) {
	const stopping = command(player, action);

	if (action === 'toggle twice in the same turn') {
		const second = player.togglePlayback();

		await stopping;

		return { second };
	}

	const immediate = action === 'stop and play in the same turn'
		? player.play()
		: undefined;

	if (action === 'toggle paused')
		return { second: stopping };

	if (action.startsWith('toggle')) {
		await vi.waitUntil(() => player.playState() === 'paused');
		await stopping;

		const second = action === 'toggle twice'
			? player.togglePlayback()
			: undefined;

		return { second };
	}

	await stopping;

	const second = action === 'stop then play'
		? player.play()
		: immediate;

	return { second };
}

async function interrupt(screen: Screen, engine: FakeEngine, action: Action, stage: Stage) {
	const { player, events } = screen;
	const selecting = action === 'toggle autoplay' || action === 'toggle paused';
	const first = Promise.allSettled([selecting
		? player.item(0, { autoplay: action === 'toggle autoplay' })
		: player.play()]);
	const { media, starts, record } = await openMedia(screen, engine, stage);

	// During element.play(), the player has already announced the initial play intent.
	if (stage === 'during play') {
		events.length = 0;
	}

	const { second } = await changePlayback(player, action);
	const disposed = action === 'lifecycle/dispose-while-loading';
	const playingAfterDispose = disposed && player.playState() === 'playing';
	const eventCount = events.length;

	engine.tell({ engine: 'ready' });
	await second;
	const results = await first;

	media.removeEventListener('playing', record);

	return {
		starts,
		lateEvents: disposed
			? events.slice(eventCount)
			: [],
		paused: media.paused,
		state: disposed
			? playingAfterDispose || player.playState() === 'playing'
			: player.playState(),
		results: results.map(({ status }) => status),
		events: events.filter((name) =>
			['play', 'playing', 'error', 'fatal', 'playPrevented', 'itemFailed'].includes(name)),
	};
}

export async function skipTargets(player: Seeking, distances: number[]) {
	const targets: number[] = [];

	await player.time(30);

	player.on('beforeSeek', (event) => {
		targets.push(event.data.time);
	});

	const positions: number[] = [];

	for (const distance of distances) {
		if (distance < 0) {
			await player.rewind(-distance);
		} else {
			await player.forward(distance);
		}

		positions.push(player.time());
	}

	return { targets, positions };
}

async function skip(screen: Screen, engine: FakeEngine, stream: boolean) {
	engine.tell({ engine: 'ready' });
	await screen.player.play();
	const observed = await skipTargets(screen.player, [-10, 10, -50, 150]);
	const destinations = [20, 30, 0, 100];

	return {
		observed: { ...observed, stream: engine.streaming() },
		expected: {
			stream,
			targets: destinations,
			positions: destinations,
		},
	};
}

export async function runOpening(screen: Screen, action: Action, stage: Stage, stream = false) {
	const engine = fakeEngine(screen.element, true);
	const title = items.find(({ id }) => id === (stream
		? 'stream'
		: 'a'));

	if (!title)
		throw new Error('Missing scenario title');

	try {
		await screen.player.ready();
		screen.append(title);

		if (action === 'skip')
			return await skip(screen, engine, stream);

		const observed = await interrupt(screen, engine, action, stage);
		const replay = resumes(action);
		const held = heldState(action);

		return {
			observed: { ...observed, stream: engine.streaming() },
			expected: {
				stream,
				lateEvents: [],
				starts: replay
					? ['playing']
					: [],
				paused: !replay,
				state: replay
					? 'playing'
					: held,
				results: ['fulfilled'],
				events: replay
					? ['play', 'playing']
					: [],
			},
		};
	} finally {
		await screen.player.dispose();
		engine.remove();
	}
}

function resumes(action: Action) {
	return action === 'stop then play' || action === 'stop and play in the same turn' ||
		action.startsWith('toggle twice') || action === 'toggle paused';
}

function heldState(action: Action) {
	if (action === 'lifecycle/dispose-while-loading')
		return false;

	return action === 'pause' || action.startsWith('toggle')
		? 'paused'
		: 'stopped';
}

interface FramePlayer extends Transport {
	next: () => Promise<void>;
	phase: () => string;
	metrics: () => { ttff: number };
}

interface FrameScreen extends Pick<Screen, 'element' | 'append'> {
	player: FramePlayer;
	listen: (name: 'beforePlay' | 'play' | 'firstFrame' | 'playing' | 'mediaReady',
		record: () => void) => void;
}

export const starts = ['play', 'item', 'paused'] as const;

function recordFrames(screen: FrameScreen, advance: () => void) {
	const events: string[] = [];
	const { player, listen } = screen;

	listen('beforePlay', () =>
		events.push('beforePlay'));

	listen('play', () => {
		events.push(player.phase());
		advance();
	});

	listen('firstFrame', () =>
		events.push('firstFrame'));

	listen('playing', () =>
		events.push(player.phase()));

	return events;
}

async function begin(screen: FrameScreen, start: typeof starts[number]) {
	const { player } = screen;
	let ready = false;

	screen.listen('mediaReady', () => {
		ready = true;
	});

	if (start !== 'play') {
		player.item(0, { autoplay: start === 'item' });
		await vi.waitUntil(() => ready);
	}

	if (start !== 'item') {
		await player.play();
	}
}

export async function firstFrames(
	screen: FrameScreen,
	start: typeof starts[number],
	stream = false,
) {
	const { player } = screen;
	const engine = fakeEngine(screen.element, false);
	const clock = vi.spyOn(Date, 'now').mockReturnValue(1000);
	const elapsed = 37;
	const played = ['beforePlay', 'starting', 'firstFrame', 'playing'];
	const resume = ['beforePlay', 'starting', 'playing'];
	const isPaused = start === 'paused';

	// A title that opens paused shows its picture before anyone presses play, so no start time is measured.
	const first = isPaused
		? merge(['firstFrame'], resume)
		: played;

	try {
		await player.ready();
		const events = recordFrames(screen, () =>
			clock.mockReturnValue(1000 + elapsed));

		screen.append(earlyTitle(stream
			? 'stream'
			: 'a'));

		screen.append(earlyTitle('b'));
		await begin(screen, start);
		await vi.waitUntil(() => player.playState() === 'playing');
		await setImmediate();
		const measured = player.metrics().ttff;

		await player.pause();
		await player.play();
		await player.next();
		await setImmediate();

		return {
			observed: { events, elapsed: measured },
			expected: {
				events: merge(first, resume, played),
				elapsed: isPaused
					? 0
					: elapsed,
			},
		};
	} finally {
		clock.mockRestore();
		await player.dispose();
		engine.remove();
	}
}

const moments = [
	'beforeSetup', 'setup', 'playlistReady', 'ready', 'empty', 'before item',
	'beforePlay', 'beforePause', 'beforeLoad', 'source', 'mediaReady', 'replacement',
	'after load', 'before play',
] as const;

type Moment = typeof moments[number];
type DelayedEvent = 'beforePlay' | 'beforePause' | 'beforeLoad';

export const earlyCases = moments.flatMap((moment) => [true, false].flatMap((autoplay) =>
	[1, 2].map((presses) => [moment, autoplay, presses] as const)));

interface EarlyScreen extends Screen {
	stream?: boolean;
	setup: (titles: Title[], autoplay: boolean) => void;
	listen: (name: Moment, press: () => void) => void;
	delay: (name: DelayedEvent, wait: Promise<void>) => void;
	pending: () => boolean;
}

function waitsForListener(moment: Moment): moment is DelayedEvent {
	return moment === 'beforePlay' || moment === 'beforePause' || moment === 'beforeLoad';
}

function switches(autoplay: boolean, presses: number) {
	return autoplay !== (presses === 1);
}

function wantsPlay(moment: Moment, autoplay: boolean, presses: number) {
	switch (moment) {
		case 'empty':
		case 'before item':
			return autoplay;
		case 'before play':
			return true;
		case 'beforePlay':
			return switches(true, presses);
		case 'beforePause':
			return switches(false, presses);
		default:
			return switches(autoplay, presses);
	}
}

interface EndScreen extends Pick<Screen, 'element' | 'append'> {
	player: Pick<Playable<Title>, 'ready' | 'item' | 'playState' | 'dispose'>;
	pickOnEnd: (pick: () => void) => void;
	onNext: (record: () => void) => void;
}

const pickedTitle = earlyTitle('a');
const endingTitle = earlyTitle('b');
const nextTitle = {
	id: 'c',
	title: 'C',
	url: 'https://media.example.com/c.mp4',
};

function playback(title: Title, advances: number) {
	return {
		item: title.id,
		load: title.url,
		state: 'playing',
		advances,
	};
}

export const endings = [
	['a pick at the end wins', 'pick', playback(pickedTitle, 0)],
	['the picked title advances when it ends', 'end picked', playback(endingTitle, 1)],
	['a normal end advances', 'normal', playback(nextTitle, 1)],
] as const;

async function endTitle(engine: FakeEngine) {
	engine.tell({ engine: 'ended' });
	await setImmediate();
}

export async function playThroughEnd(screen: EndScreen, scenario: typeof endings[number][1]) {
	const { player } = screen;
	const engine = fakeEngine(screen.element, false);
	let advances = 0;

	try {
		await player.ready();
		screen.append(pickedTitle);
		screen.append(endingTitle);
		screen.append(nextTitle);
		player.item(endingTitle.id);
		await vi.waitUntil(() => player.playState() === 'playing');

		screen.onNext(() => {
			advances++;
		});

		if (scenario !== 'normal') {
			screen.pickOnEnd(() => player.item(pickedTitle.id));
		}

		await endTitle(engine);

		if (scenario === 'end picked') {
			await endTitle(engine);
		}

		return {
			item: player.item()?.id,
			load: engine.opened.at(-1),
			state: player.playState(),
			advances,
		};
	} finally {
		await player.dispose();
		engine.remove();
	}
}

function earlyTitle(id: string) {
	const title = items.find((item) => item.id === id);

	if (!title)
		throw new Error('Missing scenario title');

	return title;
}

async function startEarly(
	screen: EarlyScreen,
	moment: Moment,
	autoplay: boolean,
	press: () => void,
) {
	const title = earlyTitle(screen.stream
		? 'stream'
		: 'a');
	const setup = ['beforeSetup', 'setup', 'playlistReady', 'ready'].includes(moment);

	if (setup && moment !== 'setup') {
		screen.listen(moment, press);
	}

	screen.setup(setup
		? [title]
		: [], autoplay);

	if (moment === 'setup') {
		press();
	}

	await screen.player.ready();

	if (setup) return;

	if (moment === 'empty') {
		press();
		await setImmediate();
	}

	screen.append(title);
	selectEarly(screen, moment, autoplay, press);
}

function selectEarly(screen: EarlyScreen, moment: Moment, autoplay: boolean, press: () => void) {
	const { player } = screen;

	if (moment === 'before item') {
		press();
	}

	if (moment === 'before play') {
		player.item(0, { autoplay });
		press();
		void player.play();

		return;
	}

	if (moment === 'replacement') {
		screen.append(earlyTitle('b'));
		player.item(1, { autoplay: !autoplay });
	}

	player.item(0, { autoplay });
}

async function interruptEarly(screen: EarlyScreen, moment: Moment, press: () => void) {
	const { player, events } = screen;

	if (moment === 'source' || moment === 'replacement') {
		press();
	}

	if (moment === 'beforePlay' && !events.includes('beforePlay')) {
		void player.play();
	}

	if (moment === 'beforePause') {
		void player.pause();
	}

	if (waitsForListener(moment)) {
		await vi.waitUntil(() => events.includes(moment));
		press();
	}
}

export async function earlyOpening(
	screen: EarlyScreen,
	moment: Moment,
	autoplay: boolean,
	presses: number,
) {
	const engine = fakeEngine(screen.element, true);
	const calls = vi.spyOn(HTMLMediaElement.prototype, 'play');
	const commands: Promise<PromiseSettledResult<void>[]>[] = [];

	const press = () => {
		const batch = Array.from({ length: presses }, () =>
			screen.player.togglePlayback());

		commands.push(Promise.allSettled(batch));
	};

	const wanted = wantsPlay(moment, autoplay, presses);

	try {
		await exercise(screen, engine, { moment, autoplay }, press);
		const results = await Promise.all(commands);

		return {
			observed: {
				state: screen.player.playState(),
				pending: screen.pending(),
				paused: screen.element()?.paused,
				calls: calls.mock.calls.length,
				presses: results.flat().map((result) => result.status),
			},
			expected: outcome(wanted, presses),
		};
	} finally {
		calls.mockRestore();
		await screen.player.dispose();
		engine.remove();
	}
}

function outcome(wanted: boolean, presses: number) {
	return {
		state: wanted
			? 'playing'
			: 'paused',
		pending: false,
		paused: !wanted,
		calls: Number(wanted),
		presses: Array.from({ length: presses }, () => 'fulfilled'),
	};
}

function holdListener(screen: EarlyScreen, moment: Moment) {
	let release = (): void => {};

	if (!waitsForListener(moment))
		return release;

	const held = new Promise<void>((resolve) => {
		release = resolve;
	});

	screen.listen(moment, () =>
		screen.events.push(moment));

	screen.delay(moment, held);

	return release;
}

async function exercise(
	screen: EarlyScreen,
	engine: FakeEngine,
	{ moment, autoplay }: { moment: Moment; autoplay: boolean },
	press: () => void,
) {
	const release = holdListener(screen, moment);

	await startEarly(screen, moment, autoplay, press);

	if (moment === 'mediaReady') {
		screen.listen(moment, press);
	}

	if (moment === 'after load') {
		screen.listen('mediaReady', () =>
			queueMicrotask(() => queueMicrotask(press)));
	}

	if (moment !== 'beforeLoad') {
		await vi.waitUntil(() => engine.opened.length > 0);
	}

	if (moment === 'beforePlay') {
		engine.tell({ engine: 'ready' });
		await setImmediate();
	}

	await interruptEarly(screen, moment, press);
	await setImmediate();
	release();
	await setImmediate();
	engine.tell({ engine: 'ready' });
	await vi.waitUntil(() => screen.events.includes('mediaReady'));
	await setImmediate();
}
