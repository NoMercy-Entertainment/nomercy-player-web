/** Plays one scenario on a real player over the fake engine and tells what does not fit. */
import type { FakeEngine } from './engine';
import type {
	Asked,
	ExpectedEvent,
	Failure,
	Outcome,
	Scenario,
	ScenarioItem,
	Setup,
	State,
	Step,
	Value,
} from './format';

import items from '../../../core/scenarios/player/items.json';
import { fakeEngine } from './engine';

const SETTLE_TURNS = 10;

/** What a step's call gives back: nothing, or the end of its work. */
export type Done = Promise<void> | void;

type Listener = (data: Value) => void;
type Told = { name: string; data: Value };
type Reached = ReturnType<ScenarioPlayer['state']> & { cues: number };

/** What a runner needs of a player; both players have it. */
export interface ScenarioPlayer {
	on: (event: string, listener: Listener) => void;
	onAll: (listener: (name: string, data: Value) => void) => void;
	calls: Readonly<Record<string, (step: Step, given: ScenarioItem[]) => Done>>;
	element: () => HTMLMediaElement | undefined;
	open: (given: ScenarioItem[], early: () => void, setup: Setup) => Promise<void>;
	/** `cues` is counted by the runner from the cue events. */
	state: () => Required<Omit<State, 'cues' | 'fields'>> & { fields: object };
	dispose: () => Promise<void>;
}

function isRecord(value: Value): value is Record<string, Value> {
	return typeof value === 'object' && value !== null;
}

function itemsOf(ids: readonly string[]): ScenarioItem[] {
	return ids.map((id) => {
		const found = items.find((item) => item.id === id);

		if (!found)
			throw new TypeError(`items.json has no item ${id}`);

		return found;
	});
}

async function settle(): Promise<void> {
	for (let turn = 0; turn < SETTLE_TURNS; turn++) {
		await new Promise((resolve) => {
			setTimeout(resolve, 0);
		});
	}
}

/** Real time: the player's own waits are what the step is about. */
function wait(seconds: number): Promise<void> {
	return new Promise((resolve) => {
		setTimeout(resolve, seconds * 1000);
	});
}

function fits(expected: ExpectedEvent, told: Told): boolean {
	const { data } = told;
	const wanted = Object.entries(expected.with ?? {});

	return expected.name === told.name &&
		wanted.every(([key, value]) => isRecord(data) && data[key] === value);
}

/** The first event that did not come in this order, or nothing. */
function missingEvent(expected: readonly ExpectedEvent[], told: readonly Told[]): string[] {
	let from = 0;

	for (const event of expected) {
		const at = told.findIndex((one, place) => place >= from && fits(event, one));

		if (at < 0) {
			const same = told
				.filter(({ name }) => name === event.name)
				.map(({ data }) => JSON.stringify(data));

			return [
				`event ${JSON.stringify(event)} did not come in order; "${event.name}" came with [${same.join(', ')}]`,
				`told: ${told.map(({ name }) => name).join(', ')}`,
			];
		}

		from = at + 1;
	}

	return [];
}

function failureOf({ data }: Told): Failure | undefined {
	const error = isRecord(data)
		? data['error']
		: undefined;

	if (!isRecord(error))
		return undefined;

	return {
		code: String(error['code']),
		reason: String(error['reason']),
		part: String(error['part']),
	};
}

function wordsOf(cue: Value): string {
	return isRecord(cue)
		? String(cue['plainText'])
		: '';
}

/** What an expectation can name in an event: a cue is read by its words. */
function heardData(name: string, data: Value): Value {
	if (name !== 'subtitleCue' || !isRecord(data) || !Array.isArray(data['cues']))
		return data;

	return {
		...data,
		words: data['cues'].map(wordsOf).join(' '),
	};
}

/** A failed item is told with `itemFailed`; a fatal failure with `error` as well. */
const FAILURE_EVENTS = {
	error: ['error', 'itemFailed'],
	warning: ['warning'],
} as const;

function wrongFailure(
	name: keyof typeof FAILURE_EVENTS,
	expected: Failure | undefined,
	told: readonly Told[],
): string[] {
	if (!expected)
		return [];

	const names: readonly string[] = FAILURE_EVENTS[name];
	const found = told.filter((one) => names.includes(one.name)).map(failureOf);
	const isThere = found.some((one) => JSON.stringify(one) === JSON.stringify({
		code: expected.code,
		reason: expected.reason,
		part: expected.part,
	}));

	return isThere
		? []
		: [`${name} should be ${JSON.stringify(expected)}, got ${JSON.stringify(found)}`];
}

/** How many cues the player last said are showing. */
function cuesShowing(told: readonly Told[]): number {
	const last = told.filter(({ name }) => name === 'subtitleCue').at(-1)?.data;
	const cues = isRecord(last)
		? last['cues']
		: undefined;

	return Array.isArray(cues)
		? cues.length
		: 0;
}

function different(key: string, value: Value, now: Value): string[] {
	return JSON.stringify(now) === JSON.stringify(value)
		? []
		: [`${key} should be ${JSON.stringify(value)}, is ${JSON.stringify(now)}`];
}

function wrongValues(expected: State, state: Reached): string[] {
	const now = new Map<string, Value>(Object.entries(state));
	const fields = new Map<string, Value>(Object.entries(state.fields));

	return Object.entries(expected).flatMap(([key, value]) =>
		key === 'fields' && isRecord(value)
			? Object.entries(value).flatMap(([field, wanted]) =>
					different(`fields.${field}`, wanted, fields.get(field)))
			: different(key, value, now.get(key)));
}

function wrongOpened(expected: readonly string[] | undefined, opened: readonly string[]): string[] {
	if (!expected)
		return [];

	const wanted = itemsOf(expected).map(({ url }) => url);

	return JSON.stringify(wanted) === JSON.stringify(opened)
		? []
		: [`should have opened ${wanted.join(', ')}, opened ${opened.join(', ')}`];
}

function wrongAsked(expected: readonly Asked[] | undefined, asked: readonly Asked[]): string[] {
	if (!expected)
		return [];

	const said = (all: readonly Asked[]): string => all
		.map(({ address, signedIn }) => `${address}${signedIn
			? ' signed in'
			: ''}`)
		.join(', ');

	return said(expected) === said(asked)
		? []
		: [`should have asked [${said(expected)}], asked [${said(asked)}]`];
}

function cameAndShouldNot(never: readonly string[], told: readonly Told[]): string[] {
	const names = new Set(told.map(({ name }) => name));

	return never
		.filter((name) => names.has(name))
		.map((name) => `"${name}" came and should not`);
}

function wrongs(
	then: Outcome,
	told: readonly Told[],
	state: Reached,
	{ opened, asked }: Pick<FakeEngine, 'opened' | 'asked'>,
): string[] {
	return missingEvent(then.events, told).concat(
		cameAndShouldNot(then.never ?? [], told),
		wrongFailure('error', then.error, told),
		wrongFailure('warning', then.warning, told),
		wrongValues(then.state, state),
		wrongOpened(then.opened, opened),
		wrongAsked(then.asked, asked),
	);
}

function takeStep(player: ScenarioPlayer, engine: FakeEngine, step: Step): Done {
	if (step.refuse) {
		player.on(step.refuse, (event) => {
			if (isRecord(event) && typeof event['preventDefault'] === 'function') {
				event['preventDefault']();
			}
		});

		return undefined;
	}

	if (step.engine) {
		engine.tell(step);

		return undefined;
	}

	const call = player.calls[step.call ?? ''];

	if (!call)
		throw new TypeError(`This runner has no step ${JSON.stringify(step)}`);

	return call(step, itemsOf(step.items ?? []));
}

/** A step that says when or how the first item loads, so it has no data before that step. */
function decidesTheFirstItem({ engine, what }: Step): boolean {
	return engine === 'ready' || what === 'playlist' || what === 'empty_playlist';
}

/** The runner decides when the fake engine fails; it has no picture and no requests of its own. */
export const FAKE_ENGINE: ReadonlySet<string> = new Set(['scripted_engine']);

export function runsWith({ needs = [] }: Scenario, abilities: ReadonlySet<string>): boolean {
	return needs.every((need) => abilities.has(need));
}

/** Every way in which the player did not keep the promise; an empty list is a pass. */
export async function runScenario(
	scenario: Scenario,
	build: () => ScenarioPlayer,
): Promise<string[]> {
	const player = build();
	const engine = fakeEngine(player.element, scenario.steps.some(decidesTheFirstItem));
	const told: Told[] = [];

	const early = scenario.steps.filter((step) => step.before_ready);

	try {
		let isStepping = early.length > 0;

		// A viewer sees a failure or a warning of the opening too; the rest starts at the first step.
		player.onAll((name, data) => {
			if (isStepping || ['itemFailed', 'error', 'warning'].includes(name)) {
				told.push({
					name,
					data: heardData(name, data),
				});
			}
		});

		const takeEarlySteps = (): void => {
			for (const step of early) {
				void Promise.resolve(takeStep(player, engine, step)).catch(() => undefined);
			}
		};

		await player.open(itemsOf(scenario.queue), takeEarlySteps, scenario.setup ?? {});
		await settle();
		isStepping = true;

		for (const { name } of scenario.then.events.filter((event) => event.name.startsWith('before'))) {
			player.on(name, (event) =>
				told.push({
					name,
					data: isRecord(event)
						? event['data']
						: event,
				}));
		}

		for (const step of scenario.steps.filter((step) => !step.before_ready)) {
			if (step.wait_seconds) {
				await wait(step.wait_seconds);
				await settle();

				continue;
			}

			// Not awaited: a play on a source that fails may answer only after the next step.
			void Promise.resolve(takeStep(player, engine, step)).catch(() => undefined);
			await settle();
		}

		return wrongs(
			scenario.then,
			told,
			{
				...player.state(),
				cues: cuesShowing(told),
			},
			engine,
		);
	} finally {
		await player.dispose();
		engine.remove();
	}
}
