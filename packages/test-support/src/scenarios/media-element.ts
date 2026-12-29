/** The media element of a real browser as a player sees it: play waits for data, load stops it. */
const LENGTH_SECONDS = 100;
const READY_EVENTS = ['loadedmetadata', 'durationchange', 'loadeddata', 'canplay'] as const;
const FAKED = [
	'src',
	'duration',
	'currentTime',
	'paused',
	'ended',
	'error',
	'play',
	'pause',
	'load',
] as const;
const DECODE_FAILED = 3;

interface Waiting {
	resolve: () => void;
	reject: (reason: Error) => void;
}

interface Media {
	seconds: number;
	isPaused: boolean;
	isReady: boolean;
	isEnded: boolean;
	waiting: Waiting[];
	failure: MediaError | null;
}

export interface FakeElements {
	metadata: (element: HTMLMediaElement) => void;
	/** The data of the item arrived. */
	ready: (element: HTMLMediaElement) => void;
	/** The element got a new source and has no data of it yet. */
	empty: (element: HTMLMediaElement) => void;
	moveTo: (element: HTMLMediaElement, seconds: number) => void;
	end: (element: HTMLMediaElement) => void;
	/** The element cannot decode what it got and stops. */
	break: (element: HTMLMediaElement, kind: 'audio' | 'video') => void;
	remove: () => void;
}

function stopped(): Media {
	return {
		seconds: 0,
		isPaused: true,
		isReady: false,
		isEnded: false,
		waiting: [],
		failure: null,
	};
}

function start(element: HTMLMediaElement, media: Media): void {
	// Data and a play request can both schedule a start for the same pending promise.
	if (!media.waiting.length) return;

	element.dispatchEvent(new Event('playing'));

	for (const { resolve } of media.waiting.splice(0)) {
		resolve();
	}
}

function interrupt(media: Media): void {
	media.isPaused = true;

	for (const { reject } of media.waiting.splice(0)) {
		reject(new DOMException('The play request was interrupted', 'AbortError'));
	}
}

/** `onLoad` is told of every file the player asks the element to load. */
export function fakeElements(onLoad: (element: HTMLMediaElement) => void) {
	const real = Object.getOwnPropertyDescriptors(HTMLMediaElement.prototype);
	const all = new WeakMap<HTMLMediaElement, Media>();
	const metadataSent = new WeakSet<HTMLMediaElement>();

	function mediaOf(element: HTMLMediaElement): Media {
		const known = all.get(element) ?? stopped();

		all.set(element, known);

		return known;
	}

	function play(this: HTMLMediaElement): Promise<void> {
		const media = mediaOf(this);
		const wasPaused = media.isPaused;
		const answer = new Promise<void>((resolve, reject) => {
			media.waiting.push({
				resolve,
				reject,
			});
		});

		media.isPaused = false;
		media.isEnded = false;

		if (wasPaused) {
			this.dispatchEvent(new Event('play'));
		}

		if (media.isReady) {
			queueMicrotask(() => start(this, media));
		}

		return answer;
	}

	function pause(this: HTMLMediaElement): void {
		const media = mediaOf(this);

		if (media.isPaused) return;

		interrupt(media);
		this.dispatchEvent(new Event('pause'));
	}

	function load(this: HTMLMediaElement): void {
		const media = mediaOf(this);

		interrupt(media);
		metadataSent.delete(this);
		Object.assign(media, stopped());

		if (this.src) {
			onLoad(this);
		}
	}

	Object.defineProperties(HTMLMediaElement.prototype, {
		// The DOM stub says `canplay` as soon as an address is set; a browser says it with the data.
		src: {
			configurable: true,
			get(this: HTMLMediaElement) {
				return this.getAttribute('src') ?? '';
			},
			set(this: HTMLMediaElement, address: string) {
				mediaOf(this).isReady = false;
				this.setAttribute('src', address);
			},
		},
		duration: {
			configurable: true,
			get(this: HTMLMediaElement) {
				return mediaOf(this).isReady
					? LENGTH_SECONDS
					: Number.NaN;
			},
		},
		currentTime: {
			configurable: true,
			get(this: HTMLMediaElement) {
				return mediaOf(this).seconds;
			},
			set(this: HTMLMediaElement, seconds: number) {
				mediaOf(this).seconds = seconds;
				this.dispatchEvent(new Event('seeking'));
				this.dispatchEvent(new Event('timeupdate'));
				this.dispatchEvent(new Event('seeked'));
			},
		},
		paused: {
			configurable: true,
			get(this: HTMLMediaElement) {
				return mediaOf(this).isPaused;
			},
		},
		ended: {
			configurable: true,
			get(this: HTMLMediaElement) {
				return mediaOf(this).isEnded;
			},
		},
		error: {
			configurable: true,
			get(this: HTMLMediaElement) {
				return mediaOf(this).failure;
			},
		},
		play: {
			configurable: true,
			writable: true,
			value: play,
		},
		pause: {
			configurable: true,
			writable: true,
			value: pause,
		},
		load: {
			configurable: true,
			writable: true,
			value: load,
		},
	});

	return {
		metadata(element) {
			metadataSent.add(element);
			element.dispatchEvent(new Event('loadedmetadata'));
		},
		ready(element) {
			const media = mediaOf(element);

			media.isReady = true;

			for (const name of READY_EVENTS) {
				if (name === 'loadedmetadata' && metadataSent.delete(element)) continue;

				element.dispatchEvent(new Event(name));
			}

			// A browser sends `playing` as its own task, after what `canplay` set in motion.
			setTimeout(() => {
				if (!media.isPaused && media.isReady) {
					start(element, media);
				}
			}, 0);
		},
		empty(element) {
			mediaOf(element).isReady = false;
		},
		moveTo(element, seconds) {
			mediaOf(element).seconds = seconds;
			element.dispatchEvent(new Event('timeupdate'));
		},
		end(element) {
			const media = mediaOf(element);

			media.isEnded = true;
			media.seconds = LENGTH_SECONDS;
			interrupt(media);
			element.dispatchEvent(new Event('pause'));
			element.dispatchEvent(new Event('ended'));
		},
		break(element, kind) {
			const media = mediaOf(element);

			// A browser names the stream it could not decode in its message.
			media.failure = {
				code: DECODE_FAILED,
				message: `The ${kind} data cannot be decoded`,
				MEDIA_ERR_ABORTED: 1,
				MEDIA_ERR_NETWORK: 2,
				MEDIA_ERR_DECODE: DECODE_FAILED,
				MEDIA_ERR_SRC_NOT_SUPPORTED: 4,
			};

			interrupt(media);
			element.dispatchEvent(new Event('error'));
		},
		remove() {
			for (const name of FAKED) {
				const descriptor = real[name];

				if (descriptor) {
					Object.defineProperty(HTMLMediaElement.prototype, name, descriptor);
				} else {
					Reflect.deleteProperty(HTMLMediaElement.prototype, name);
				}
			}
		},
	} as const satisfies FakeElements;
}
