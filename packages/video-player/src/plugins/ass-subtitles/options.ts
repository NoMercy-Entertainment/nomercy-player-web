import type { LibassEngineOptions } from '@nomercy-entertainment/nomercy-libass';

const DEFAULT_FONT_DOWNLOADS = 2;

/** Options for the {@link AssSubtitlesPlugin}. */
export interface AssSubtitlesOptions {
	/** Renderer options. The plugin supplies `fetch` and prepares no masks ahead. */
	engine?: Omit<LibassEngineOptions, 'fetch' | 'aheadRendering'>;
	/** Renderer script for self-hosting. Wins over `engine.workerUrl`. */
	workerUrl?: string;
	/** Font files for every item, next to the fonts the item itself lists. */
	fonts?: string[];
	/** One fallback font URL. Wins over `engine.fallbackFonts`. */
	fallbackFont?: string;
	/** Font downloads at once. Overrides `engine.fontTiming.maxConcurrentDownloads`. Default 2. */
	fontFetchConcurrency?: number;
	/**
	 * Largest file read whole. Unset, only a file whose time windows failed is limited, to 10 MiB.
	 */
	wholeFileLimitBytes?: number;
	/** Ignored. Only the Wasm worker is supported. */
	legacyWorkerUrl?: string;
	/** Ignored. The renderer parses the complete track. */
	lazyFileLoading?: boolean;
	/** Ignored. Use renderer().stats() instead. */
	debug?: boolean;
}

export { DEFAULT_WHOLE_FILE_LIMIT_BYTES } from './option-values';

export function engineOptions(options: AssSubtitlesOptions) {
	const {
		engine,
		workerUrl,
		fallbackFont,
		fontFetchConcurrency,
	} = options;

	return {
		...engine,
		...(fallbackFont
			? { fallbackFonts: [{ url: fallbackFont }] }
			: {}),
		fontTiming: {
			...engine?.fontTiming,
			maxConcurrentDownloads: fontFetchConcurrency ??
				engine?.fontTiming?.maxConcurrentDownloads ?? DEFAULT_FONT_DOWNLOADS,
		},
		...(workerUrl
			? { workerUrl: new URL(workerUrl, document.baseURI) }
			: {}),
	} as const satisfies LibassEngineOptions;
}
