/** What a scenario's engine does, said to the real player through the faked browser and hls.js. */
import type { Asked, Step, Value } from './format';

import items from '../../../core/scenarios/player/items.json';
import FakeHls from '../hls.js';
import { fakeElements } from './media-element';

const PIECE_SECONDS = 6;
/** What every subtitle file of a scenario item says. */
const WORDS = 'WEBVTT\n\n00:00:00.000 --> 00:01:00.000\nThese are the words.\n';
const BROKEN_WORDS = '<html><body>Something went wrong.</body></html>';
const LATE_MS = 5000;
const HDR_LEVELS = [
	{
		height: 1080,
		width: 1920,
		bitrate: 5_000_000,
		attrs: { 'VIDEO-RANGE': 'PQ' },
	},
	{
		height: 2160,
		width: 3840,
		bitrate: 15_000_000,
		attrs: { 'VIDEO-RANGE': 'PQ' },
	},
];

/** The made-up sign-in of a scenario with `setup.signedIn`. */
export const SIGN_IN = 'made-up-sign-in';

const subtitleFiles: ReadonlyArray<{ url: string; served?: string }> =
	items.flatMap((item) => item.subtitles ?? []);

/** A server that has the subtitle files and nothing else, so no scenario reaches the network. */
function subtitleServer(asked: Asked[]): typeof fetch {
	return (input, init) => {
		const request = new Request(input, init);
		const inAddress = request.url.includes(SIGN_IN);

		asked.push({
			address: request.url.replace(new RegExp(`[?&][^?&=]+=${SIGN_IN}`), ''),
			signedIn: inAddress || request.headers.get('Authorization') === `Bearer ${SIGN_IN}`,
		});

		const served = subtitleFiles.find((file) => file.url === request.url)?.served;

		if (served === 'never')
			return new Promise(() => {});

		const answer = request.url.endsWith('.vtt') && served !== 'missing'
			? new Response(served === 'broken'
					? BROKEN_WORDS
					: WORDS)
			: new Response('', { status: 404 });

		return served === 'late'
			? new Promise((resolve) => setTimeout(resolve, LATE_MS, answer))
			: Promise.resolve(answer);
	};
}

export interface FakeEngine {
	metadata: (element: HTMLMediaElement) => void;
	streaming: () => boolean;
	/** Every address the engine was asked to open, in order. */
	readonly opened: string[];
	/** Every request the player sent to a server, in order. */
	readonly asked: Asked[];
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
		case 'picture':
		case 'sound':
			return {
				fatal: true,
				type: FakeHls.ErrorTypes['MEDIA_ERROR'],
				details: 'bufferAppendError',
				sourceBufferName: what === 'sound'
					? 'audio'
					: 'video',
			};
		case 'piece':
			return {
				...network,
				details: 'fragLoadError',
				// No status is a lost connection: the server gave no answer at all.
				response: status === undefined
					? undefined
					: { code: status },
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
	const asked: Asked[] = [];
	let isHeld = holdsFirstItem;
	const held: Array<() => void> = [];
	let stream: FakeHls | undefined;

	function ask(url: string, ready: () => void): void {
		opened.push(url);

		if (isHeld || items.find((item) => item.url === url)?.slow) {
			held.push(ready);

			return;
		}

		queueMicrotask(ready);
	}

	const elements = fakeElements((loading) => {
		ask(loading.src, () =>
			elements.ready(loading));
	});

	const realFetch = globalThis.fetch;

	globalThis.fetch = subtitleServer(asked);

	FakeHls.onLoadSource = (hls, url) => {
		stream = hls;

		const item = items.find((each) => each.url === url);

		if (item?.range === 'hdr') {
			hls.levels = HDR_LEVELS;
		}

		hls.audioTracks = (item?.sound ?? []).map((lang, index) => ({
			lang,
			name: lang,
			default: index === 0,
		}));

		hls.audioTrack = 0;

		ask(url, () => {
			hls.fire(FakeHls.Events['MANIFEST_PARSED'], { levels: hls.levels });
			hls.fire(FakeHls.Events['AUDIO_TRACKS_UPDATED']);

			// Read late: hls.js takes a source before or after it has the element.
			if (hls.media) {
				elements.ready(hls.media);
			}
		});
	};

	FakeHls.onDetach = (media) => media.load();

	function fail(step: Step, playing: HTMLMediaElement): void {
		// A plain file has no stream engine; the element itself says that it cannot decode.
		if (!stream && (step.what === 'picture' || step.what === 'sound')) {
			elements.break(playing, step.what === 'sound'
				? 'audio'
				: 'video');

			return;
		}

		if (!stream)
			throw new TypeError('This item is no stream, so it cannot fail like one');

		stream.fire(FakeHls.Events['ERROR'], hlsFailure(step, playing.currentTime));
	}

	return {
		metadata: elements.metadata,
		streaming: () => stream !== undefined,
		opened,
		asked,
		tell(step) {
			// Data can still come in after the player let go of its element.
			if (step.engine === 'ready') {
				isHeld = false;

				// In the order they were asked, so an older item's data can come late.
				for (const arrive of held.splice(0)) {
					arrive();
				}

				return;
			}

			const playing = element();

			if (!playing)
				throw new TypeError('The player has no media element');

			const said = String(step.engine);

			switch (step.engine) {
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
			globalThis.fetch = realFetch;
			elements.remove();
			FakeHls.onLoadSource = undefined;
			FakeHls.onDetach = undefined;
		},
	} as const satisfies FakeEngine;
}
