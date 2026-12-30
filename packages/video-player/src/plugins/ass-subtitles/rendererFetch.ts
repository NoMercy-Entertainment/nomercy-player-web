import type { LibassEngineOptions } from '@nomercy-entertainment/nomercy-libass';
import { isOutOfMemory } from './tooLarge';

interface Network {
	resolve(path: string, kind: 'subtitle' | 'font'): Promise<string>;
	read(href: string, signal: AbortSignal): Promise<ArrayBuffer>;
	/** Refuses a subtitle file this large by throwing. */
	accept?(path: string, bytes: number): void;
}

function subtitleBytes(bytes: Uint8Array) {
	const littleEndian = bytes[0] === 0xFF && bytes[1] === 0xFE;
	const bigEndian = bytes[0] === 0xFE && bytes[1] === 0xFF;

	if (!littleEndian && !bigEndian)
		return bytes;

	const decoder = new TextDecoder(littleEndian
		? 'utf-16le'
		: 'utf-16be');

	return new TextEncoder().encode(decoder.decode(bytes));
}

/** The renderer's requests, sent through the player. A failed script is asked for once more. */
export function rendererFetch(network: Network): NonNullable<LibassEngineOptions['fetch']> {
	return async (path, kind, signal) => {
		const href = await network.resolve(path, kind);
		const read = async () => new Uint8Array(await network.read(href, signal));

		const bytes = await read().catch((error: Error) => {
			if (kind !== 'subtitle' || signal.aborted || isOutOfMemory(error))
				throw error;

			return read();
		});

		if (kind === 'subtitle') {
			network.accept?.(path, bytes.byteLength);

			return subtitleBytes(bytes);
		}

		return bytes;
	};
}
