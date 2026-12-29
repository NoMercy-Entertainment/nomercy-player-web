/** The two answers of the server, contract 1 (`subtitle-windows.schema.json`). */

export interface HeaderPart {
	version: string;
	/** The script without its event lines. */
	header: string;
	/** Size of the whole file. */
	bytes: number;
}

export interface WindowEvent {
	number: number;
	start_ms: number;
	duration_ms: number;
	data: string;
}

export interface WindowPart {
	version: string;
	from_ms: number;
	to_ms: number;
	more: boolean;
	events: WindowEvent[];
}

const CONTRACT = 1;

function record(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

function event(value: unknown): value is WindowEvent {
	return record(value) && typeof value.number === 'number' && typeof value.start_ms === 'number'
		&& typeof value.duration_ms === 'number' && typeof value.data === 'string';
}

function header(value: unknown): value is HeaderPart {
	return record(value) && value.contract === CONTRACT && typeof value.version === 'string'
		&& typeof value.header === 'string' && typeof value.bytes === 'number';
}

function timeWindow(value: unknown): value is WindowPart {
	return record(value) && value.contract === CONTRACT && typeof value.version === 'string'
		&& typeof value.from_ms === 'number' && typeof value.to_ms === 'number'
		&& typeof value.more === 'boolean' && Array.isArray(value.events) && value.events.every(event);
}

export function headerPart(value: unknown): HeaderPart {
	if (!header(value))
		throw new Error('subtitle header part is not one this player reads');

	return value;
}

export function windowPart(value: unknown): WindowPart {
	if (!timeWindow(value))
		throw new Error('subtitle window part is not one this player reads');

	return value;
}
