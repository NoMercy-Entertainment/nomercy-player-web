import type { LibassEngineOptions } from '@nomercy-entertainment/nomercy-libass';

interface Network {
	resolve(path: string, kind: 'subtitle' | 'font'): Promise<string>;
	read(href: string, signal: AbortSignal): Promise<ArrayBuffer>;
}

/** The renderer's requests, sent through the player. A failed script is asked for once more. */
export function rendererFetch(network: Network): NonNullable<LibassEngineOptions['fetch']> {
	return async (path, kind, signal) => {
		const href = await network.resolve(path, kind);
		const read = async () => new Uint8Array(await network.read(href, signal));

		try {
			return await read();
		} catch (error) {
			if (kind !== 'subtitle' || signal.aborted)
				throw error;

			return read();
		}
	};
}
