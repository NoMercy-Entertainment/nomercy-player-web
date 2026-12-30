/** The part of a scenario player that is the same for every player library. */
import type { ScenarioItem, SeekSetting, Step, Value } from './format';
import type { Done, ScenarioPlayer } from './runner';
import type { ActionOptions, IPlayer } from '@nomercy-entertainment/nomercy-player-core';

import { RepeatState } from '@nomercy-entertainment/nomercy-player-core';
import { SIGN_IN } from './engine';

export { fakeEngine } from './engine';

export {
	earlyCases,
	earlyOpening,
	endings,
	firstFrames,
	openingCases,
	playThroughEnd,
	runOpening,
	skipTargets,
	starts,
} from './opening';

/** The public methods a scenario calls; both players have them. */
export interface Playable<Item> extends Pick<IPlayer,
	'seekStep' | 'rewind' | 'forward' | 'togglePlayback'> {
	setup: (config: SeekSetting & { auth?: { bearerToken: string } }) => void;
	ready: () => Promise<void>;
	dispose: () => Done;
	play: () => Done;
	pause: () => Done;
	stop: () => Done;
	next: () => Done;
	previous: () => Done;
	nextChapter: () => void;
	mute: () => Done;
	unmute: () => Done;
	time: {
		(): number;
		(seconds: number): Done;
	};
	volume: {
		(): number;
		(level: number): Done;
	};
	playbackRate: {
		(): number;
		(rate: number): Done;
	};
	queue: {
		(): ReadonlyArray<{ id: string | number }>;
		(items: Item[]): Done;
	};
	item: {
		(): { id?: string | number } | undefined;
		(target: string | number): Done;
	};
	playState: () => string;
	transferTo: (target: 'cast') => Done;
	volumeState: () => string;
	restart: () => Done;
	previousChapter: () => void;
	chapters: () => ReadonlyArray<{ title: string }>;
	duration: () => number;
	seekToIndex: (position: number) => Done;
	load: (item: Item) => Done;
	queueAppend: (items: Item[], opts?: ActionOptions) => Done;
	queueInsert: (item: Item, index: number, opts?: ActionOptions) => Done;
	queueRemove: (id: string, opts?: ActionOptions) => Done;
	repeatState: (state: RepeatState) => Done;
	/** Only the video player has subtitles. */
	subtitle?: {
		(): { index: number } | null | undefined;
		(index: number): Done;
	};
	subtitles?: () => ReadonlyArray<{ label: string }>;
	cycleSubtitles?: () => void;
	audioTrack?: {
		(): { index: number } | null | undefined;
		(index: number): Done;
	};
	audioTracks?: () => ReadonlyArray<{ language?: string }>;
	/** Only the music player crossfades. */
	crossfadeTo?: (item: Item) => Done;
	/** Only the video player plays a segment. */
	playSegment?: (window: { startSec: number; endSec: number }) => void;
}

/** The language of the sound track that is on, or `off`. */
function selectedSound(player: Playable<never>): string {
	const index = player.audioTrack?.()?.index ?? -1;

	return player.audioTracks?.()[index]?.language ?? 'off';
}

/** The label of the selected subtitle track, or `off`. */
function selectedSubtitle(player: Playable<never>): string {
	const index = player.subtitle?.()?.index ?? -1;

	return player.subtitles?.()[index]?.label ?? 'off';
}

function firstOf(items: ScenarioItem[]): ScenarioItem {
	const [first] = items;

	if (!first)
		throw new TypeError('This step needs an item');

	return first;
}

function optionsOf({ source, silent }: Step): ActionOptions {
	const options: ActionOptions = {};

	if (source !== undefined) {
		options.source = source;
	}

	if (silent !== undefined) {
		options.silent = silent;
	}

	return options;
}

function distance({ value }: Step) {
	return typeof value === 'number'
		? value
		: undefined;
}

function repeatMode(value: Step['value']): RepeatState {
	const mode = Object.values(RepeatState).find((state) => state === value);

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

export function scenarioSteps<Item>(
	player: Playable<Item>,
	container: HTMLElement,
	toItem: (item: ScenarioItem) => Item,
) {
	const all = (given: ScenarioItem[]): Item[] => given.map(toItem);
	const one = (given: ScenarioItem[]): Item => toItem(firstOf(given));

	return {
		calls: {
			play: () => player.play(),
			togglePlayback: () => player.togglePlayback(),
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
			queue: (_step, given) => player.queue(all(given)),
			// `cast` is the only other screen a scenario names so far.
			transferTo: () => player.transferTo('cast'),
			subtitle: ({ value }) => player.subtitle?.(Number(value)),
			cycleSubtitles: () => player.cycleSubtitles?.(),
			audioTrack: ({ value }) => player.audioTrack?.(Number(value)),
			restart: () => player.restart(),
			seekStep: ({ value }) => player.seekStep(Number(value)),
			rewind: (step) => player.rewind(distance(step)),
			forward: (step) => player.forward(distance(step)),
			previousChapter: () => void player.previousChapter(),
			seekToIndex: ({ value }) => player.seekToIndex(Number(value)),
			item: ({ value }) => player.item(String(value)),
			load: (_step, given) => player.load(one(given)),
			queueAppend: (step, given) => player.queueAppend(all(given), optionsOf(step)),
			queueInsert: (step, given) =>
				player.queueInsert(one(given), Number(step.value), optionsOf(step)),
			queueRemove: (step) => player.queueRemove(String(step.value), optionsOf(step)),
			repeatState: ({ value }) => player.repeatState(repeatMode(value)),
			dispose: () => player.dispose(),
			crossfadeTo: (_step, given) => player.crossfadeTo?.(one(given)),
			playSegment: ({ value }) =>
				player.playSegment?.({
					startSec: 0,
					endSec: Number(value),
				}),
		},
		async open(given, early, { signedIn, ...settings }) {
			Reflect.set(globalThis, 'cast', OTHER_SCREEN);

			player.setup(signedIn
				? { ...settings, auth: { bearerToken: SIGN_IN } }
				: settings);

			player.queue(all(given));
			early();
			await player.ready();
		},
		state: () => ({
			playing: player.playState() === 'playing',
			item: String(player.item()?.id),
			seconds: player.time(),
			seekStep: player.seekStep(),
			volume: player.volume(),
			muted: player.volumeState() === 'muted',
			rate: player.playbackRate(),
			queue: player.queue().map(({ id }) => String(id)),
			duration: player.duration(),
			chapters: player.chapters().length,
			subtitle: selectedSubtitle(player),
			audio: selectedSound(player),
			subtitles: player.subtitles?.().map(({ label }) => label) ?? [],
			chapterTitles: player.chapters().map(({ title }) => title),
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
