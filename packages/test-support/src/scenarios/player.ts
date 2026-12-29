/** The part of a scenario player that is the same for every player library. */
import type { ScenarioItem, Value } from './format';
import type { ScenarioPlayer } from './runner';

/** The public methods a scenario calls; both players have them. */
export interface Playable {
	setup: (config: Record<string, never>) => Value;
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
		(items: ScenarioItem[]): Value;
	};
	item: () => { id?: string | number } | undefined;
	playState: () => string;
	transferTo: (target: 'cast') => Value;
	/** Only the video player has subtitles. */
	subtitle?: (index: number) => Value;
	volumeState: () => string;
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

export function scenarioSteps(
	player: Playable,
	container: HTMLElement,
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
			queue: (_step, given) => player.queue(given),
			// `cast` is the only other screen a scenario names so far.
			transferTo: () => player.transferTo('cast'),
			subtitle: ({ value }) => player.subtitle?.(Number(value)),
		},
		async open(given) {
			Reflect.set(globalThis, 'cast', OTHER_SCREEN);
			player.setup({});
			player.queue(given);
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
		}),
		async dispose() {
			await player.dispose();
			Reflect.deleteProperty(globalThis, 'cast');
			container.remove();
		},
	} as const satisfies Pick<ScenarioPlayer, 'calls' | 'open' | 'state' | 'dispose'>;
}
