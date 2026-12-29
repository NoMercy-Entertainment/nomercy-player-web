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

/** Every track that was opened, and the line numbers it holds. */
export const loads: { kind: string }[] = [];
export const renders = { count: 0 };
const lines = new Set<number>();

export const tracked = () => [...lines].sort((left, right) => left - right);

export function resetFake() {
	loads.length = 0;
	renders.count = 0;
	lines.clear();
	holds.clear();
	handlers.clear();
	reached.length = 0;
	open.renderers = 0;
	open.overlays = 0;
	delete failure.code;
}

function emitError(error: Error) {
	handlers.forEach((event, handler) => {
		if (event === 'error') {
			handler(error);
		}
	});
}

export function fakeLibass(api: typeof Libass) {
	async function loadTrack(track: Libass.TrackInput) {
		loads.push({ kind: track.source.kind });
		lines.clear();
		await step('loadTrack');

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
			paint = () => {};
			setSurface = () => {};

			dispose = () => {
				open.overlays--;
			};
		},
		async createLibassEngine() {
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
