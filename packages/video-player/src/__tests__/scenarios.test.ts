/** The shared scenarios on the real video player. The files come from the contract repo. */
import type { ScenarioFile } from '@nomercy-entertainment/test-support/scenarios/format';
import type { ScenarioPlayer } from '@nomercy-entertainment/test-support/scenarios/runner';

import { runScenario } from '@nomercy-entertainment/test-support/scenarios/runner';
import { describe, expect, it } from 'vitest';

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

let mounts = 0;

function videoPlayer(): ScenarioPlayer {
	const container = document.createElement('div');

	container.id = `scenario-video-${mounts++}`;
	document.body.append(container);

	const player = new NMVideoPlayer(container.id);

	return {
		on: (event, listener) => void player.on(event, listener),
		onAll: (listener) => void player.on('all', listener),
		element: () => player.videoElement,
		calls: {
			play: () => player.play(),
			pause: () => player.pause(),
			stop: () => player.stop(),
			next: () => player.next(),
			previous: () => player.previous(),
			nextChapter: () => player.nextChapter(),
			mute: () => player.mute(),
			time: ({ value }) => player.time(Number(value)),
			volume: ({ value }) => player.volume(Number(value)),
			playbackRate: ({ value }) => player.playbackRate(Number(value)),
			queue: (_step, given) => player.queue(given),
		},
		async open(given) {
			player.setup({});
			player.queue(given);
			await player.ready();
		},
		state: () => ({
			playing: player.playState() === 'playing',
			item: String(player.item()?.id),
			seconds: player.time(),
			volume: player.volume(),
			muted: player.volumeState() === 'muted',
			rate: player.playbackRate(),
			queue: player.queue().map(({ id }) => String(id)),
		}),
		async dispose() {
			await player.dispose();
			container.remove();
		},
	};
}

describe('the shared scenarios on the video player', () => {
	it('are there', () => {
		expect(scenarios.length).toBeGreaterThan(20);
	});

	it.each(scenarios.map((scenario) => [scenario.id, scenario] as const))('%s', async (_id, scenario) => {
		expect(await runScenario(scenario, videoPlayer)).toEqual([]);
	});
});
