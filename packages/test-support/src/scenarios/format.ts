import type { BasePlayerConfig } from '@nomercy-entertainment/nomercy-player-core';

export type SeekSetting = Pick<BasePlayerConfig, 'seekStep'>;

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
	wait_seconds?: number;
	/** The call runs after `queue()` and before the player is ready. */
	before_ready?: boolean;
	/** `ActionOptions` of the call. */
	source?: string;
	silent?: boolean;
}

/** What a player passes with an event, or answers on a call. */
export type Value = string | number | boolean | object | null | undefined;

export interface ExpectedEvent {
	name: string;
	with?: Readonly<Record<string, string | number | boolean | null>>;
}

export interface Failure {
	code: string;
	reason: string;
	part: string;
}

export interface State extends SeekSetting {
	playing?: boolean;
	item?: string;
	seconds?: number;
	volume?: number;
	muted?: boolean;
	rate?: number;
	queue?: string[];
	duration?: number;
	/** Chapter marks of the current item. */
	chapters?: number;
	/** Cues in the last subtitle cue event. */
	cues?: number;
	waiting?: boolean;
	/** Label of the selected subtitle track, or `off`. */
	subtitle?: string;
	/** Language of the sound track that is on, or `off`. */
	audio?: string;
	/** Labels of the subtitle rows, in order. */
	subtitles?: string[];
	/** Titles of the chapter entries, in order. */
	chapterTitles?: string[];
	/** Only the named fields of the current item are compared. */
	fields?: Readonly<Record<string, string | number | boolean>>;
}

export interface Outcome {
	events: ExpectedEvent[];
	never?: string[];
	state: State;
	error?: Failure;
	warning?: Failure;
	opened?: string[];
	asked?: Asked[];
}

export interface Setup extends SeekSetting {
	signedIn?: boolean;
}

/** One request to a server. The address does not carry the sign-in. */
export interface Asked {
	address: string;
	signedIn: boolean;
}

export interface Scenario {
	id: string;
	promise: string;
	players: string[];
	needs?: string[];
	history?: string[];
	fault?: string;
	setup?: Setup;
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
	/** Languages of the sound tracks in the stream, in order. */
	sound?: string[];
	/** The engine gives no data of this item until a `ready` step. */
	slow?: boolean;
	progress?: {
		time: number;
		percentage: number;
		timestamp: number;
	};
}

export interface SubtitleFile {
	url: string;
	language: string;
	label: string;
	type: string;
}
