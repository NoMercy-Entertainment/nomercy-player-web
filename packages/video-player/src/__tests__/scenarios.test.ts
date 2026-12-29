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
	// core/src/core/mixins/loading.ts:384: a load that fails after play() came leaves 'playing'.
	'container/empty-playlist': ['playing should be false, is true'],
	// The same, and video-player/src/adapters/video-backend/source-outage.ts:143 has no 403 code.
	'server/viewer-refused': [
		'error should be {"code":"core:auth/forbidden","reason":"access_denied","part":"server"}, got [{"code":"manifestLoadError","reason":"access_denied","part":"server"}]',
		'playing should be false, is true',
	],
	// video-backend/html5.ts:222 and :2493: the code is the raw hls.js word and the part is dropped.
	'sound_decoder/broken-sound': ['error should be {"code":"core:media/decode-fatal-all","reason":"measured_decode_error","part":"sound_decoder"}, got [{"code":"bufferAppendError","reason":"measured_decode_error","part":"undefined"}]'],
	// core/src/core/mixins/transport.ts:250: queue() loads nothing, and play() then says 'playing'.
	'lifecycle/play-after-new-queue': ['event {"name":"playing"} did not come in order; "playing" came with []'],
};

function videoPlayer() {
	const container = mount('video');
	const player = new NMVideoPlayer(container.id);

	return {
		...scenarioSteps(player, container),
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
	});
});
