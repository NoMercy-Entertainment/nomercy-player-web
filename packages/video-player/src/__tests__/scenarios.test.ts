/** The shared scenarios on the real video player. The files come from the contract repo. */
import type { ScenarioFile } from '@nomercy-entertainment/test-support/scenarios/format';
import type { ScenarioPlayer } from '@nomercy-entertainment/test-support/scenarios/runner';

import { isValue, mount, scenarioSteps } from '@nomercy-entertainment/test-support/scenarios/player';
import { FAKE_ENGINE, runScenario, runsWith } from '@nomercy-entertainment/test-support/scenarios/runner';
import { describe, expect, it } from 'vitest';

import lock from '../../../core/scenarios/player.lock.json';
import { NMVideoPlayer } from '../index';

const files = import.meta.glob<ScenarioFile>(
	['../../../core/scenarios/player/*.json', '!**/items.json', '!**/*.schema.json'],
	{
		eager: true,
		import: 'default',
	},
);
const scenarios = Object.values(files)
	.flatMap((file) => file.scenarios)
	.filter((scenario) => scenario.players.includes('video'));

/** Known bugs: what goes wrong today against the right promise. A fixed bug fails its test. */
const KNOWN_BUGS: Record<string, string[]> = {
	// core/src/core/mixins/media-tracks.ts:1634 goes back a chapter up to 10 s in, not 1 s.
	'controls/previous-chapter-window': [
		'event {"name":"seek","with":{"time":30}} did not come in order; "seek" came with [{"time":0}, {"time":0}]',
	],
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
	// video-player/src/index.ts:1657 plays a picked item with no startAt, so no resume.
	'queue/starts-at-saved-place': ['seconds should be 25, is 0'],
	// core/src/core/mixins/media-tracks.ts:1381 audioTrack() names no track until one is picked.
	'subtitles/first-sound-is-on': ['audio should be "nl", is "off"'],
	'subtitles/default-sound-is-not-a-pick': ['audio should be "nl", is "off"'],
	// core/src/core/mixins/media-tracks.ts:336 swallows a subtitle file that does not load.
	'subtitles/missing-file-is-told': ['event {"name":"warning"} did not come in order; "warning" came with []'],
	// Nothing on web says a file that holds no cues is broken.
	'subtitles/broken-file-is-told': ['event {"name":"warning"} did not come in order; "warning" came with []'],
	// core/src/core/mixins/media-tracks.ts:1178: the track that is already on is fetched again.
	'subtitles/words-fetched-once': [
		'should have asked [https://media.example.com/words.vtt signed in], ' +
		'asked [https://media.example.com/words.vtt signed in, https://media.example.com/words.vtt signed in]',
	],
};

function videoPlayer() {
	const container = mount('video');
	const player = new NMVideoPlayer(container.id);

	return {
		// The public item type asks an `id` per subtitle file; the shared items name none.
		...scenarioSteps(player, container, ({ subtitles, ...item }) => ({
			...item,
			...(subtitles && {
				subtitles: subtitles.map((file) => ({
					...file,
					id: file.url,
				})),
			}),
		})),
		on: (event, listener) => void player.on(event, listener),
		onAll: (listener) => void player.on('all', (name, data) =>
			listener(name, isValue(data)
				? data
				: undefined)),
		element: () => player.videoElement,
	} as const satisfies ScenarioPlayer;
}

const cases = scenarios.map((scenario) => [scenario.id, scenario] as const);
const ids = scenarios.map(({ id }) => id);

describe('the shared scenarios on the video player', () => {
	it('are there', () => {
		expect(scenarios.length).toBe(lock.players.video);
	});

	it('knows no bug of a scenario that is gone', () => {
		const known = Object.keys(KNOWN_BUGS);

		expect(ids).toEqual(expect.arrayContaining(known));
	});

	it('leaves to a real engine what a fake one cannot judge', () => {
		const left = scenarios.filter((scenario) => !runsWith(scenario, FAKE_ENGINE));

		expect(left.map(({ id }) => id)).toEqual(['screen/hdr-only-on-a-plain-screen']);
	});

	it.each(cases.filter(([, scenario]) => runsWith(scenario, FAKE_ENGINE)))('%s', async (id, scenario) => {
		const wrongs = await runScenario(scenario, videoPlayer);

		expect(wrongs.filter((wrong) => !wrong.startsWith('told: '))).toEqual(KNOWN_BUGS[id] ?? []);
	}, 60_000);
});
