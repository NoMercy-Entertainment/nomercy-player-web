import type { AssSubtitlesEvents, AssSubtitlesOptions } from '../../plugins/ass-subtitles';
import { describe, expect, it } from 'vitest';
import * as barrel from '../../plugins';
import * as root from '../../index';
import { AssSubtitlesPlugin, assSubtitlesPlugin } from '../../plugins/ass-subtitles';

describe('ass-subtitles plugin names', () => {
	it('exposes the plugin under the id ass-subtitles', () => {
		expect(AssSubtitlesPlugin.id).toBe('ass-subtitles');
	});

	it('exports the lowercase factory as the same class', () => {
		expect(assSubtitlesPlugin).toBe(AssSubtitlesPlugin);
	});

	it('types its options and events', () => {
		const options: AssSubtitlesOptions = { fallbackFont: 'sans' };
		const ready = { url: 'a.ass' } as const satisfies AssSubtitlesEvents['renderer:ready'];

		expect(options.fallbackFont).toBe('sans');
		expect(ready.url).toBe('a.ass');
	});

	it('carries no libass or octopus alias names', () => {
		for (const name of ['LibassPlugin', 'OctopusPlugin', 'octopusPlugin']) {
			expect(Object.keys(barrel)).not.toContain(name);
		}
	});

	it('keeps the optional renderer out of both general entry points', () => {
		for (const entry of [root, barrel]) {
			expect(entry).not.toHaveProperty('AssSubtitlesPlugin');
			expect(entry).not.toHaveProperty('assSubtitlesPlugin');
		}
	});
});
