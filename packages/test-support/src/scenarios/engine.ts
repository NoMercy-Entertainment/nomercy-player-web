/** The browser under a real player, faked: what a scenario's engine does and what it was asked to open. */
import type { Step } from './format';

import FakeHls from '../hls.js';

const LENGTH_SECONDS = 100;
const PIECE_SECONDS = 6;

export interface FakeEngine {
	/** Every address the player asked for, in order. */
	readonly opened: string[];
	tell: (step: Step) => void;
	remove: () => void;
}

interface Place {
	seconds: number;
}

/** What hls.js says when the server or the stream fails, per thing that fails. */
function hlsFailure({ what, status }: Step, seconds: number): Record<string, unknown> {
	const piece = Math.floor(seconds / PIECE_SECONDS) + 1;

	switch (what) {
		case 'playlist':
			return {
				fatal: true,
				type: FakeHls.ErrorTypes.NETWORK_ERROR,
				details: 'manifestLoadError',
				response: { code: status },
			};
		case 'empty_playlist':
			return {
				fatal: true,
				type: FakeHls.ErrorTypes.NETWORK_ERROR,
				details: 'levelEmptyError',
			};
		case 'piece':
			return {
				fatal: true,
				type: FakeHls.ErrorTypes.NETWORK_ERROR,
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

function fakeElements(places: WeakMap<HTMLMediaElement, Place>): () => void {
	const real = Object.getOwnPropertyDescriptors(HTMLMediaElement.prototype);

	Object.defineProperties(HTMLMediaElement.prototype, {
		duration: {
			configurable: true,
			get: () => LENGTH_SECONDS,
		},
		currentTime: {
			configurable: true,
			get(this: HTMLMediaElement) {
				return places.get(this)?.seconds ?? 0;
			},
			set(this: HTMLMediaElement, seconds: number) {
				places.set(this, { seconds });
				this.dispatchEvent(new Event('seeking'));
				this.dispatchEvent(new Event('seeked'));
			},
		},
	});

	return () => {
		for (const name of ['duration', 'currentTime'] as const) {
			const descriptor = real[name];

			if (descriptor)
				Object.defineProperty(HTMLMediaElement.prototype, name, descriptor);
		}
	};
}

function sayReady(element: HTMLMediaElement): void {
	for (const name of ['loadedmetadata', 'durationchange', 'loadeddata', 'canplay'])
		element.dispatchEvent(new Event(name));
}

/** `failsToOpen`: the stream never gets ready, because a step of the scenario says how it fails. */
export function fakeEngine(element: () => HTMLMediaElement | undefined, failsToOpen: boolean): FakeEngine {
	const opened: string[] = [];
	const places = new WeakMap<HTMLMediaElement, Place>();
	const removeElements = fakeElements(places);
	const { load } = HTMLMediaElement.prototype;
	let stream: FakeHls | undefined;

	HTMLMediaElement.prototype.load = function loadFake(this: HTMLMediaElement) {
		if (!this.src)
			return;

		opened.push(this.src);
		places.delete(this);
		queueMicrotask(() => sayReady(this));
	};

	FakeHls.onLoadSource = (hls, url) => {
		stream = hls;
		opened.push(url);

		if (failsToOpen)
			return;

		queueMicrotask(() => {
			hls.fire(FakeHls.Events.MANIFEST_PARSED, { levels: hls.levels });
			hls.media?.dispatchEvent(new Event('loadedmetadata'));
			hls.media?.dispatchEvent(new Event('canplay'));
		});
	};

	return {
		opened,
		tell(step) {
			const playing = element();

			if (!playing)
				throw new TypeError('The player has no media element');

			switch (step.engine) {
				case 'time':
					places.set(playing, { seconds: step.seconds ?? 0 });
					playing.dispatchEvent(new Event('timeupdate'));
					break;
				case 'quality':
					stream?.fire(FakeHls.Events.LEVEL_SWITCHED, { level: step.level });
					break;
				case 'fails':
					if (!stream)
						throw new TypeError('This item is no stream, so it cannot fail like one');
					stream.fire(FakeHls.Events.ERROR, hlsFailure(step, playing.currentTime));
					break;
				default:
					playing.dispatchEvent(new Event(String(step.engine)));
			}
		},
		remove() {
			removeElements();
			HTMLMediaElement.prototype.load = load;
			FakeHls.onLoadSource = undefined;
		},
	};
}
