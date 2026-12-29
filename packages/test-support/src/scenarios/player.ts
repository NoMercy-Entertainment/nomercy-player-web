/** The part of a scenario player that is the same for every player library. */
import type { ScenarioItem, Step, Value } from './format';
import type { ScenarioPlayer } from './runner';

import { SIGN_IN } from './engine';

/** What differs per library: its repeat names, and the item it asks for. */
export interface Library<Repeat, Item> {
	repeatModes: readonly Repeat[];
	asItem: (given: ScenarioItem) => Item;
}

/** The public methods a scenario calls; both players have them. */
export interface Playable<Repeat = string, Item = never> {
	setup: (config: { auth?: { bearerToken: string } }) => Value;
	ready: () => Promise<void>;
	dispose: () => Value;
	play: () => Value;
	pause: () => Value;
	stop: () => Value;
	next: () => Value;
	previous: () => Value;
	nextChapter: () => void;
	mute: () => Value;
	unmute: () => Value;
	time: {
		(): number;
		(seconds: number): Value;
	};
	volume: {
		(): number;
		(level: number): Value;
	};
	playbackRate: {
		(): number;
		(rate: number): Value;
	};
	queue: {
		(): ReadonlyArray<{ id: string | number }>;
		(items: Item[]): Value;
	};
	item: {
		(): { id?: string | number } | undefined;
		(target: string | number): Value;
	};
	playState: () => string;
	transferTo: (target: 'cast') => Value;
	volumeState: () => string;
	restart: () => Value;
	rewind: () => Value;
	forward: () => Value;
	previousChapter: () => void;
	chapters: () => ReadonlyArray<object>;
	duration: () => number;
	seekToIndex: (position: number) => void;
	load: (item: Item) => Value;
	queueAppend: (items: Item[]) => void;
	queueInsert: (item: Item, index: number) => void;
	queueRemove: (id: string) => void;
	repeatState: (state: Repeat) => Value;
	/** Only the video player has subtitles. */
	subtitle?: {
		(): { index: number } | null | undefined;
		(index: number): Value;
	};
	subtitles?: () => ReadonlyArray<{ label: string }>;
	cycleSubtitles?: () => void;
	audioTrack?: {
		(): { index: number } | null | undefined;
		(index: number): Value;
	};
	audioTracks?: () => ReadonlyArray<{ language?: string }>;
}

/** The language of the sound track that is on, or `off`. */
function selectedSound(player: Pick<Playable, 'audioTrack' | 'audioTracks'>): string {
	const index = player.audioTrack?.()?.index ?? -1;

	return player.audioTracks?.()[index]?.language ?? 'off';
}

/** The label of the selected subtitle track, or `off`. */
function selectedSubtitle(player: Pick<Playable, 'subtitle' | 'subtitles'>): string {
	const index = player.subtitle?.()?.index ?? -1;

	return player.subtitles?.()[index]?.label ?? 'off';
}

function firstOf(items: ScenarioItem[]): ScenarioItem {
	const [first] = items;

	if (!first)
		throw new TypeError('This step needs an item');

	return first;
}

function repeatMode<Repeat>(
	modes: readonly Repeat[],
	value: Step['value'],
): Repeat {
	const mode = modes.find((state) => state === value);

	if (!mode)
		throw new TypeError(`There is no repeat mode ${String(value)}`);

	return mode;
}

/** A player types what `all` carries as anything; an event never carries more than a value. */
export function isValue(data: unknown): data is Value {
	return typeof data !== 'symbol' && typeof data !== 'bigint';
}

/** A page with another screen to hand to, so only a refusal can stop a hand-over. */
const OTHER_SCREEN = {
	framework: {
		CastContext: { getInstance: () => ({ requestSession: () => Promise.resolve() }) },
	},
};

let mounts = 0;

/** A new element in the page for one player to live in. */
export function mount(name: string): HTMLDivElement {
	const container = document.createElement('div');

	container.id = `scenario-${name}-${mounts++}`;
	document.body.append(container);

	return container;
}

export function scenarioSteps<Repeat, Item>(
	player: Playable<Repeat, Item>,
	container: HTMLElement,
	{ repeatModes, asItem }: Library<Repeat, Item>,
) {
	return {
		calls: {
			play: () => player.play(),
			pause: () => player.pause(),
			stop: () => player.stop(),
			next: () => player.next(),
			previous: () => player.previous(),
			nextChapter: () => void player.nextChapter(),
			mute: () => player.mute(),
			unmute: () => player.unmute(),
			time: ({ value }) => player.time(Number(value)),
			volume: ({ value }) => player.volume(Number(value)),
			playbackRate: ({ value }) => player.playbackRate(Number(value)),
			queue: (_step, given) => player.queue(given.map(asItem)),
			// `cast` is the only other screen a scenario names so far.
			transferTo: () => player.transferTo('cast'),
			subtitle: ({ value }) => player.subtitle?.(Number(value)),
			cycleSubtitles: () => void player.cycleSubtitles?.(),
			audioTrack: ({ value }) => player.audioTrack?.(Number(value)),
			restart: () => player.restart(),
			rewind: () => player.rewind(),
			forward: () => player.forward(),
			previousChapter: () => void player.previousChapter(),
			seekToIndex: ({ value }) => void player.seekToIndex(Number(value)),
			item: ({ value }) => player.item(String(value)),
			load: (_step, given) => {
				const item = asItem(firstOf(given));

				return player.load(item);
			},
			queueAppend: (_step, given) => void player.queueAppend(given.map(asItem)),
			queueInsert: ({ value }, given) => {
				const item = asItem(firstOf(given));

				player.queueInsert(item, Number(value));

				return undefined;
			},
			queueRemove: ({ value }) => void player.queueRemove(String(value)),
			repeatState: ({ value }) => player.repeatState(repeatMode(repeatModes, value)),
			dispose: () => player.dispose(),
		},
		async open(given, early, { signedIn }) {
			Reflect.set(globalThis, 'cast', OTHER_SCREEN);
			const signIn = { auth: { bearerToken: SIGN_IN } };

			player.setup(signedIn
				? signIn
				: {});

			player.queue(given.map(asItem));
			early();
			await player.ready();
		},
		state: () => ({
			playing: player.playState() === 'playing',
			item: String(player.item()?.id),
			seconds: player.time(),
			volume: player.volume(),
			muted: player.volumeState() === 'muted',
			rate: player.playbackRate(),
			queue: player.queue().map(({ id }) => String(id)),
			duration: player.duration(),
			chapters: player.chapters().length,
			subtitle: selectedSubtitle(player),
			audio: selectedSound(player),
			fields: { ...player.item() },
			waiting: container.classList.contains('buffering'),
		}),
		async dispose() {
			await player.dispose();
			Reflect.deleteProperty(globalThis, 'cast');
			container.remove();
			// What a viewer picked in one scenario is not there in the next.
			localStorage.clear();
		},
	} as const satisfies Pick<ScenarioPlayer, 'calls' | 'open' | 'state' | 'dispose'>;
}
