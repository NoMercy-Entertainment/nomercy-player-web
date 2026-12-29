/** The vendored player scenarios are the ones of the contract repo: none edited, added or lost here. */
import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import lock from '../../scenarios/player.lock.json';

const files = import.meta.glob<string>('../../scenarios/player/*.json', {
	eager: true,
	query: '?raw',
	import: 'default',
});

describe('the shared scenario files', () => {
	it('match the lock of the last sync', () => {
		const here = Object.fromEntries(Object.entries(files).map(([path, content]) => [
			path.slice(path.lastIndexOf('/') + 1),
			createHash('sha256').update(content.replaceAll('\r\n', '\n')).digest('hex'),
		]));

		expect(here).toEqual(lock.files);
	});

	it('hold scenarios for both players', () => {
		expect(lock.players.video).toBeGreaterThan(0);
		expect(lock.players.music).toBeGreaterThan(0);
	});
});
