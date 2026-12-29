/** A scenario as the shared files hold it. `scenario.schema.json` in the contract repo checks the files. */
export interface Step {
	call?: string;
	value?: number | boolean | string;
	items?: string[];
	refuse?: string;
	engine?: string;
	seconds?: number;
	level?: number;
	what?: string;
	status?: number;
	wait_seconds?: number; }

/** What a player passes with an event, or answers on a call. */
export type Value = string | number | boolean | object | null | undefined;

export interface ExpectedEvent {
	name: string;
	with?: Readonly<Record<string, string | number | boolean>>;
}

export interface Failure {
	code: string;
	reason: string;
	part: string;
}

export interface State {
	playing?: boolean;
	item?: string;
	seconds?: number;
	volume?: number;
	muted?: boolean;
	rate?: number;
	queue?: string[];
}

export interface Outcome {
	events: ExpectedEvent[];
	never?: string[];
	state: State;
	error?: Failure;
	warning?: Failure;
	opened?: string[];
}

export interface Scenario {
	id: string;
	promise: string;
	players: string[];
	needs?: string[];
	history?: string[];
	fault?: string;
	queue: string[];
	steps: Step[];
	then: Outcome;
}

export interface ScenarioFile {
	part: string;
	scenarios: Scenario[];
}

export interface Chapter {
	index: number;
	start: number;
	end: number;
	title: string;
}

export interface ScenarioItem {
	id: string;
	title: string;
	url: string;
	chapters?: Chapter[];
	/** `hdr`: every quality of the stream has high dynamic range. */
	range?: string;
	subtitles?: SubtitleFile[];
}

export interface SubtitleFile {
	url: string;
	language: string;
	label: string;
	type: string;
}
