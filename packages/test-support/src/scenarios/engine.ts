/** What a scenario's engine does, said to the real player through the faked browser and hls.js. */
import type { Step, Value } from './format';

import FakeHls from '../hls.js';
import { fakeElements } from './media-element';

const PIECE_SECONDS = 6;

export interface FakeEngine {
	/** Every address the player asked for, in order. */
	readonly opened: string[];
	tell: (step: Step) => void;
	remove: () => void;
}

/** What hls.js says when the server or the stream fails, per thing that fails. */
function hlsFailure({ what, status }: Step, seconds: number): Record<string, Value> {
	const piece = Math.floor(seconds / PIECE_SECONDS) + 1;
	const network = {
		fatal: true,
		type: FakeHls.ErrorTypes['NETWORK_ERROR'],
	};

	switch (what) {
		case 'playlist':
			return {
				...network,
				details: 'manifestLoadError',
				response: { code: status },
			};
		case 'empty_playlist':
			return {
				...network,
				details: 'levelEmptyError',
			};
		case 'piece':
			return {
				...network,
				details: 'fragLoadError',
				response: { code: status },
				frag: {
					sn: piece,
					type: 'main',
					level: 0,
					start: piece * PIECE_SECONDS,
					duration: PIECE_SECONDS,
				},
			};
		default:
			throw new TypeError(`This engine cannot fail with ${String(what)}`);
	}
}

/** `holdsFirstItem`: the first item gets no data until a step says so, or says how it fails. */
export function fakeEngine(
	element: () => HTMLMediaElement | undefined,
	holdsFirstItem: boolean,
) {
	const opened: string[] = [];
	let isHeld = holdsFirstItem;
	let arrive: (() => void) | undefined;
	let stream: FakeHls | undefined;

	function ask(url: string, ready: () => void): void {
		opened.push(url);
		arrive = ready;

		if (!isHeld) {
			queueMicrotask(ready);
		}
	}

	const elements = fakeElements((loading) => {
		ask(loading.src, () =>
			elements.ready(loading));
	});

	FakeHls.onLoadSource = (hls, url) => {
		stream = hls;

		ask(url, () => {
			hls.fire(FakeHls.Events['MANIFEST_PARSED'], { levels: hls.levels });

			// Read late: hls.js takes a source before or after it has the element.
			if (hls.media) {
				elements.ready(hls.media);
			}
		});
	};

	FakeHls.onDetach = (media) => media.load();

	function fail(step: Step, playing: HTMLMediaElement): void {
		if (!stream)
			throw new TypeError('This item is no stream, so it cannot fail like one');

		stream.fire(FakeHls.Events['ERROR'], hlsFailure(step, playing.currentTime));
	}

	return {
		opened,
		tell(step) {
			const playing = element();

			if (!playing)
				throw new TypeError('The player has no media element');

			const said = String(step.engine);

			switch (step.engine) {
				case 'ready':
					isHeld = false;
					arrive?.();
					break;
				case 'time':
					elements.moveTo(playing, step.seconds ?? 0);
					break;
				case 'ended':
					elements.end(playing);
					break;
				case 'quality':
					stream?.fire(FakeHls.Events['LEVEL_SWITCHED'], { level: step.level });
					break;
				case 'fails':
					fail(step, playing);
					break;
				default:
					playing.dispatchEvent(new Event(said));
			}
		},
		remove() {
			elements.remove();
			FakeHls.onLoadSource = undefined;
			FakeHls.onDetach = undefined;
		},
	} as const satisfies FakeEngine;
}
