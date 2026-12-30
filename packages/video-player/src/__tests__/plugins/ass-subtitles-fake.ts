import type * as Libass from '@nomercy-entertainment/nomercy-libass';

// A renderer that records what is still open and can be held at any step.
const holds = new Map<string, Promise<void>>();

export const reached: string[] = [];

export const handlers = new Map<(error: Error) => void, string>();

export const open = {
	renderers: 0,
	overlays: 0,
};

export const failure: { code?: 'libass:track/invalid' | 'libass:track/superseded' } = {};

export async function step(name: string) {
	reached.push(name);
	await holds.get(name);
}

export function holdAt(name: string) {
	let release = () => {};

	const held = new Promise<void>((resolve) => {
		release = resolve;
	});

	holds.set(name, held);

	return release;
}

// A test sets `on` to make a whole load ask for its file as the real engine does.
export const reading: { on: boolean; fails?: Error } = { on: false };

async function readWhole(track: Libass.TrackInput, fetch: Libass.LibassEngineOptions['fetch']) {
	if (!reading.on || track.source.kind !== 'url') return;

	await fetch?.(track.source.url, 'subtitle', new AbortController().signal);

	if (reading.fails) {
		throw reading.fails;
	}
}

/** Every track that was opened, and the line numbers it holds. */
export const loads: { kind: string }[] = [];
export const renders = { count: 0 };
export const settings: Libass.LibassEngineOptions[] = [];
export const pictures = { painted: 0 };
export const limits: Array<number | undefined> = [];
const lines = new Set<number>();

export const tracked = () => [...lines].sort((left, right) => left - right);

export function resetFake() {
	settings.length = 0;
	pictures.painted = 0;
	limits.length = 0;
	loads.length = 0;
	renders.count = 0;
	lines.clear();
	holds.clear();
	handlers.clear();
	reached.length = 0;
	open.renderers = 0;
	open.overlays = 0;
	delete failure.code;
	reading.on = false;
	delete reading.fails;
}

function emitError(error: Error) {
	handlers.forEach((event, handler) => {
		if (event === 'error') {
			handler(error);
		}
	});
}

export function fakeLibass(api: typeof Libass) {
	let fetch: Libass.LibassEngineOptions['fetch'];

	async function loadTrack(track: Libass.TrackInput) {
		loads.push({ kind: track.source.kind });
		lines.clear();
		await step('loadTrack');

		// The real engine wraps a failed read in its own error, and tells it.
		await readWhole(track, fetch).catch((cause) => {
			const error = new api.RendererError('libass:track/invalid', cause);

			emitError(error);
			throw error;
		});

		if (!failure.code) return;

		const error = new api.RendererError(failure.code);

		delete failure.code;
		emitError(error);
		throw error;
	}

	return {
		...api,
		MaskCompositor: class {
			constructor() {
				open.overlays++;
			}

			clear = () => {};
			paint = () => {
				pictures.painted++;
			};

			setSurface = () => {};

			dispose = () => {
				open.overlays--;
			};
		},
		async createLibassEngine(options?: Libass.LibassEngineOptions) {
			if (options) {
				settings.push(options);
			}

			fetch = options?.fetch;
			await step('create');
			open.renderers++;

			return {
				loadTrack,
				clearTrack: () => step('clearTrack'),
				async close() {
					open.renderers--;
				},
				on(event: string, handler: (error: Error) => void) {
					handlers.set(handler, event);

					return () => handlers.delete(handler);
				},
				setSurface: () => {},
				async addEvents(events: readonly { number: number }[]) {
					events.forEach((event) => lines.add(event.number));
				},
				async dropEventsBefore() {},
				async clearEvents() {
					lines.clear();
				},
				setTargetFps(value?: number) {
					limits.push(value);
				},
				async render() {
					renders.count++;
					await step('initialFrame');

					return {
						kind: 'empty',
						token: 1,
						generation: 1,
					};
				},
				stats: () => ({
					token: 1,
					generation: 1,
				}),
			};
		},
	};
}
