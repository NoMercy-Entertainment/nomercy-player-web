/**
 * Copies the shared player scenarios and cases from the contract repo and locks them.
 * Use: node packages/test-support/src/scenarios/sync.ts <contract repo folder>
 * A folder without one of the two leaves that copy as it is.
 */
import type { ScenarioFile } from './format';

import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const scenarios = '../../../core/scenarios/';
const target = fileURLToPath(new URL(`${scenarios}player/`, import.meta.url));
const lock = fileURLToPath(new URL(`${scenarios}player.lock.json`, import.meta.url));
const [kit] = process.argv.slice(2);

if (!kit) {
	throw new Error('Give the folder of the contract repo');
}

const source = resolve(kit, 'player-scenarios');
const names = existsSync(source)
	? readdirSync(source)
			.filter((name) => name.endsWith('.json'))
			.toSorted()
	: [];
const files: Record<string, string> = {};
const players = {
	video: 0,
	music: 0,
};

/** The hash of the content; line endings differ per checkout. */
function hashOf(content: string): string {
	const same = content.replaceAll('\r\n', '\n');

	return createHash('sha256')
		.update(same)
		.digest('hex');
}

/** How many scenarios of this file each player runs. */
function count({ scenarios: all = [] }: Partial<ScenarioFile>): void {
	for (const scenario of all) {
		players.video += Number(scenario.players.includes('video'));
		players.music += Number(scenario.players.includes('music'));
	}
}

for (const name of names) {
	const copy = join(target, name);

	copyFileSync(join(source, name), copy);

	const content = readFileSync(copy, 'utf8');

	files[name] = hashOf(content);

	if (name !== 'items.json') {
		count(JSON.parse(content));
	}
}

if (names.length > 0) {
	const locked = JSON.stringify({
		players,
		files,
	}, null, 2);

	writeFileSync(lock, `${locked}\n`);
	process.stdout.write(`video ${players.video}, music ${players.music} scenarios\n`);
}

const originCases = resolve(kit, 'contract/cases/media-origins.json');

if (existsSync(originCases)) {
	const copy = fileURLToPath(new URL(`${scenarios}media-origins.json`, import.meta.url));
	const casesLock = fileURLToPath(new URL(`${scenarios}cases.lock.json`, import.meta.url));

	// The contract repo indents with tabs, this repo with two spaces.
	const spaced = readFileSync(originCases, 'utf8')
		.replaceAll(/^\t+/gm, (tabs) =>
			'  '.repeat(tabs.length));

	writeFileSync(copy, spaced);

	const hashes = { files: { 'media-origins.json': hashOf(readFileSync(copy, 'utf8')) } };

	writeFileSync(casesLock, `${JSON.stringify(hashes, null, 2)}\n`);
	process.stdout.write('media origin cases\n');
}
