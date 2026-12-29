import type { FakeEngine } from './engine';
import type { Playable } from './player';

import { vi } from 'vitest';

import items from '../../../core/scenarios/player/items.json';
import { fakeEngine } from './engine';

const actions = [
	'lifecycle/stop-cancels-load',
	'lifecycle/dispose-while-loading',
	'pause',
	'stop then play',
	'stop and play in the same turn',
] as const;
const stages = ['before metadata', 'after metadata', 'during play'] as const;

export const openingCases = stages.flatMap((stage) =>
	actions.map((action) => [action, stage] as const));

type Action = typeof actions[number];
type Stage = typeof stages[number];
type Title = Pick<typeof items[number], 'id' | 'title' | 'url'>;
type Transport = Pick<Playable<Title>, 'ready' | 'play' | 'pause' | 'stop' | 'dispose' | 'playState'>;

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
	const immediate = action === 'stop and play in the same turn'
		? player.play()
		: undefined;

	await stopping;

	const second = action === 'stop then play'
		? player.play()
		: immediate;

	return { second };
}

async function interrupt(screen: Screen, engine: FakeEngine, action: Action, stage: Stage) {
	const { player, events } = screen;
	const first = Promise.allSettled([player.play()]);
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
		const observed = await interrupt(screen, engine, action, stage);
		const replay = action === 'stop then play' || action === 'stop and play in the same turn';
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

function heldState(action: Action) {
	if (action === 'lifecycle/dispose-while-loading')
		return false;

	return action === 'pause'
		? 'paused'
		: 'stopped';
}
