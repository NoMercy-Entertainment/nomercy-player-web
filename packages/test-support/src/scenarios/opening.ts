import type { FakeEngine } from './engine';
import type { Playable } from './player';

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
