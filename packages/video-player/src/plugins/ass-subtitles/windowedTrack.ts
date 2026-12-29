/** Joins the window requests of one track to the engine that draws it. */
import type { TrackRenderer } from '@nomercy-entertainment/nomercy-libass';
import { DEFAULT_WHOLE_FILE_LIMIT_BYTES } from './option-values';
import { trackInput } from './track';
import type { ServerAnswer } from './windowParts';
import { SubtitleWindows } from './windows';

export interface WindowedTrack {
	engine: TrackRenderer;
	/** The whole file, which also names the track. */
	url: string;
	windows: string;
	fonts: string[];
	baseUrl: string | undefined;
	signal: AbortSignal;
	read(url: string, signal: AbortSignal): Promise<ServerAnswer>;
	shown(): void;
	failed(error: Error): void;
}

export type Fallback = 'whole-file' | 'too-large';

/** When a track that fails in windows may still be loaded as one file. */
export class WholeFileFallback {
	private readonly taken = new Set<string>();
	// Taken without knowing the size, which is then checked when the file arrives.
	private readonly unsized = new Set<string>();

	constructor(
		/** The limit the app set; a plain whole read has no other. */
		private readonly limit: () => number | undefined,
		private readonly tell: (url: string, fallback: Fallback, cause: Error) => void,
		private readonly refuse: (url: string, sizeBytes: number, limitBytes: number,
			cause: Error) => void = () => {},
	) {}

	has(url: string): boolean {
		return this.taken.has(url);
	}

	take(url: string, cause: Error, fileBytes: number | undefined): boolean {
		const most = this.limit() ?? DEFAULT_WHOLE_FILE_LIMIT_BYTES;

		if (fileBytes !== undefined && fileBytes > most) {
			this.tell(url, 'too-large', cause);
			this.refuse(url, fileBytes, most, cause);

			return false;
		}

		this.taken.add(url);

		if (fileBytes === undefined) {
			this.unsized.add(url);
		}

		this.tell(url, 'whole-file', cause);

		return true;
	}

	/** Throws for a whole file that turns out to be over the limit. */
	accept(url: string, bytes: number): void {
		// A file taken after its windows failed has a limit even when the app set none.
		const fallback = this.unsized.has(url);
		const most = this.limit() ?? (fallback
			? DEFAULT_WHOLE_FILE_LIMIT_BYTES
			: undefined);

		if (most === undefined || bytes <= most) return;

		const error = new Error('subtitle file is over the whole-file limit');

		if (fallback) {
			this.tell(url, 'too-large', error);
		}

		this.refuse(url, bytes, most, error);

		throw error;
	}

	clear(): void {
		this.taken.clear();
		this.unsized.clear();
	}
}

export function windowedTrack(track: WindowedTrack): SubtitleWindows {
	const { engine, signal } = track;

	return new SubtitleWindows({
		read: (fromMs) => {
			// A handed-over address can already carry a query, such as a token.
			const joint = track.windows.includes('?')
				? '&'
				: '?';
			const address = fromMs === undefined
				? track.windows
				: `${track.windows}${joint}from=${fromMs}`;

			return track.read(address, signal);
		},
		lines: {
			async open(header) {
				const input = trackInput(track.url, track.fonts, track.baseUrl, header);

				await engine.loadTrack(input, signal);
			},
			add: (events) => engine.addEvents(events),
			dropBefore: (positionMs) => engine.dropEventsBefore(positionMs),
			clear: () => engine.clearEvents(),
		},
		shown: track.shown,
		failed: track.failed,
	});
}
