/**
 * Subtitles in time windows: what to ask the server, and when.
 * No engine and no DOM here, so that the native players port it one to one.
 */
import type { ServerAnswer, WindowPart } from './windowParts';
import { headerPart, windowPart } from './windowParts';

/** One line, as the engine takes it. */
export interface SubtitleLine {
	number: number;
	startMs: number;
	durationMs: number;
	data: string;
}

/** The engine side: draws the lines it was given. */
export interface SubtitleLines {
	open(header: string): Promise<void>;
	add(lines: readonly SubtitleLine[]): Promise<void>;
	dropBefore(positionMs: number): Promise<void>;
	clear(): Promise<void>;
}

export interface SubtitleWindowPorts {
	/** The header part without an argument, the window from a position with one. */
	read(fromMs?: number): Promise<ServerAnswer>;
	lines: SubtitleLines;
	/** Lines were added: a paused picture must be drawn again. */
	shown(): void;
	/** A later request failed. The track keeps the lines it holds. */
	failed(error: Error): void;
}

/** The next window is asked this long before the end of this one, at most half a window before. */
const NEXT_WINDOW_LEAD_MS = 15_000;
/** After a failed request, playback moves this far before the next try. A seek tries at once. */
const RETRY_AFTER_MS = 10_000;

interface Request {
	from: number;
	/** Where playback is while it is asked. */
	position: number;
	/** A new place, not the continuation of the held lines. */
	jump: boolean;
}

export class SubtitleWindows {
	/** Size of the whole file, known once the header part is in. */
	fileBytes?: number;

	private version = '';
	// The held lines are complete for positions in [from, until).
	private from = 0;
	private until = 0;
	private lead = 0;
	private generation = 0;
	private asking = false;
	private failedAt: number | undefined;
	private closed = false;

	constructor(private readonly ports: SubtitleWindowPorts) {}

	/** Opens the track at a position. Rejects when the server cannot give it in windows. */
	async start(positionMs: number): Promise<void> {
		const generation = this.generation;

		await this.open();
		await this.load(jumpTo(positionMs), generation);
	}

	/** The position of the picture, on every frame or tick. */
	time(positionMs: number): Promise<void> {
		if (this.closed || this.asking || this.waits(positionMs))
			return Promise.resolve();

		if (!this.covers(positionMs))
			return this.ask(jumpTo(positionMs));

		if (positionMs < this.until - this.lead)
			return Promise.resolve();

		return this.ask({
			from: this.until,
			position: positionMs,
			jump: false,
		});
	}

	/** A seek: whatever is still on its way is for the old place. */
	seek(positionMs: number): Promise<void> {
		if (this.closed)
			return Promise.resolve();

		this.failedAt = undefined;
		this.generation++;
		this.asking = false;

		return this.time(positionMs);
	}

	close(): void {
		this.closed = true;
		this.generation++;
	}

	private covers(positionMs: number): boolean {
		return positionMs >= this.from && positionMs < this.until;
	}

	private waits(positionMs: number): boolean {
		return this.failedAt !== undefined && Math.abs(positionMs - this.failedAt) < RETRY_AFTER_MS;
	}

	private async ask(request: Request): Promise<void> {
		const generation = ++this.generation;

		this.asking = true;
		this.failedAt = undefined;

		try {
			await this.load(request, generation);
		} catch (error) {
			if (generation !== this.generation) return;

			const cause = error instanceof Error
				? error
				: new Error(String(error));

			this.failedAt = request.position;
			this.ports.failed(cause);
		} finally {
			if (generation === this.generation) {
				this.asking = false;
			}
		}
	}

	private async open(): Promise<void> {
		const part = headerPart(await this.ports.read());

		if (this.closed) return;

		this.version = part.version;
		this.fileBytes = part.bytes;
		await this.ports.lines.open(part.header);
	}

	private async load(request: Request, generation: number): Promise<void> {
		let part = windowPart(await this.ports.read(request.from));

		if (generation !== this.generation) return;

		if (part.version !== this.version) {
			await this.open();
			part = windowPart(await this.ports.read(request.from));

			if (generation !== this.generation) return;

			if (part.version !== this.version)
				throw new Error('subtitle file keeps changing while it is read');

			await this.feed(part, { ...request, jump: true });

			return;
		}

		await this.feed(part, request);
	}

	private async feed(part: WindowPart, { position, jump }: Request): Promise<void> {
		const { lines } = this.ports;
		// The engine refuses a whole batch for one line that lasts under 1 ms.
		const drawn = part.events.filter((event) => event.duration_ms >= 1);
		const added = drawn.map((event) => ({
			number: event.number,
			startMs: event.start_ms,
			durationMs: event.duration_ms,
			data: event.data,
		}));

		this.from = jump
			? part.from_ms
			: position;

		this.until = part.more
			? part.to_ms
			: Number.POSITIVE_INFINITY;

		this.lead = Math.min(NEXT_WINDOW_LEAD_MS, (part.to_ms - part.from_ms) / 2);

		// Both calls go out at once, so that a newer answer cannot land between them.
		const changes = jump
			? [lines.clear(), lines.add(added)]
			: [lines.add(added), lines.dropBefore(whole(position))];

		await Promise.all(changes);

		if (added.length > 0 && !this.closed) {
			this.ports.shown();
		}
	}
}

function whole(positionMs: number): number {
	return Math.max(0, Math.floor(positionMs));
}

function jumpTo(positionMs: number): Request {
	return {
		from: whole(positionMs),
		position: positionMs,
		jump: true,
	};
}
