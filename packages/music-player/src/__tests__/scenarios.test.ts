/** The shared scenarios on the real music player. The files come from the contract repo. */
import type { ScenarioFile } from '@nomercy-entertainment/test-support/scenarios/format';
import type { ScenarioPlayer } from '@nomercy-entertainment/test-support/scenarios/runner';

import { RepeatState } from '@nomercy-entertainment/nomercy-player-core';
import { isValue, mount, scenarioSteps } from '@nomercy-entertainment/test-support/scenarios/player';
import { runScenario } from '@nomercy-entertainment/test-support/scenarios/runner';
import { describe, expect, it } from 'vitest';

import lock from '../../../core/scenarios/player.lock.json';
import { NMMusicPlayer } from '../index';

const files = import.meta.glob<ScenarioFile>(
	['../../../core/scenarios/player/*.json', '!**/items.json', '!**/*.schema.json'],
	{
		eager: true,
		import: 'default',
	},
);
const scenarios = Object.values(files)
	.flatMap((file) => file.scenarios)
	.filter((scenario) => scenario.players.includes('music'));

/** Known bugs: what goes wrong today against the right promise. A fixed bug fails its test. */
const KNOWN_BUGS: Record<string, string[]> = {
	// core/src/core/mixins/time.ts:73 limits a seek below 0 and not past the end.
	'controls/seek-stays-inside': [
		'event {"name":"seek","with":{"time":100}} did not come in order; "seek" came with [{"time":150}, {"time":0}]',
	],
	// core/src/adapters/media-list/default.ts:276 removeAt tells no "item" for a new current item.
	'queue/current-change-is-told': ['event {"name":"item"} did not come in order; "item" came with []'],
	// core/src/adapters/media-list/default.ts:55 set tells no "item" for the first item.
	'queue/first-item-is-told': ['event {"name":"item"} did not come in order; "item" came with []'],
	// core/src/core/mixins/queue.ts:386 plays after a load that beforeLoad refused.
	'queue/load-refused': [
		'"playing" came and should not',
		'playing should be false, is true',
	],
};

function musicPlayer() {
	const container = mount('music');
	const player = new NMMusicPlayer(container.id);

	return {
		...scenarioSteps(player, container, {
			repeatModes: Object.values(RepeatState),
			// A music item must have a name; a scenario item only has a title.
			asItem: (given) => ({
				...given,
				name: given.title,
			}),
		}),
		on: (event, listener) => void player.on(event, listener),
		onAll: (listener) => void player.on('all', (name, data) =>
			listener(name, isValue(data)
				? data
				: undefined)),
		element: () => player.backend().mediaElement(),
	} as const satisfies ScenarioPlayer;
}

const cases = scenarios.map((scenario) => [scenario.id, scenario] as const);
const ids = scenarios.map(({ id }) => id);

describe('the shared scenarios on the music player', () => {
	it('are there', () => {
		expect(scenarios.length).toBe(lock.players.music);
	});

	it('knows no bug of a scenario that is gone', () => {
		const known = Object.keys(KNOWN_BUGS);

		expect(ids).toEqual(expect.arrayContaining(known));
	});

	it.each(cases)('%s', async (id, scenario) => {
		const wrongs = await runScenario(scenario, musicPlayer);

		expect(wrongs.filter((wrong) => !wrong.startsWith('told: '))).toEqual(KNOWN_BUGS[id] ?? []);
	}, 60_000);
});
