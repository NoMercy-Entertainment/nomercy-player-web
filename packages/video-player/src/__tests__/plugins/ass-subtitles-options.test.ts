import { describe, expect, it } from 'vitest';
import { engineOptions } from '../../plugins/ass-subtitles/options';

describe('ass-subtitles engine options', () => {
	it('lets the short option names win over the renderer options', () => {
		const options = engineOptions({
			workerUrl: 'https://example.test/subtitles/renderer.js',
			fallbackFont: 'https://example.test/fallback.ttf',
			fontFetchConcurrency: 4,
			engine: {
				targetFps: 30,
				workerUrl: new URL('https://example.test/other.js'),
				fontTiming: { maxFontWaitMs: 500 },
			},
		});

		expect(options).toEqual({
			targetFps: 30,
			workerUrl: new URL('https://example.test/subtitles/renderer.js'),
			fallbackFonts: [{ url: 'https://example.test/fallback.ttf' }],
			fontTiming: {
				maxFontWaitMs: 500,
				maxConcurrentDownloads: 4,
			},
		});
	});
});
