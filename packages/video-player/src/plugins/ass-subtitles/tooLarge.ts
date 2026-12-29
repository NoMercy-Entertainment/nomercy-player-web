import { RendererError } from '@nomercy-entertainment/nomercy-libass';

// What the browsers say when they cannot give the memory.
const NO_MEMORY = /allocation (?:failed|size overflow)|out of memory|invalid (?:array|typed array) length/iu;

/** The error and every cause under it. */
export function causes(error: Error): Error[] {
	return error.cause instanceof Error
		? [error, ...causes(error.cause)]
		: [error];
}

/** Whether a read or a load ran out of memory, in the player or in the engine. */
export function isOutOfMemory(error: Error): boolean {
	return causes(error).some((cause) => NO_MEMORY.test(cause.message) ||
		(cause instanceof RendererError && cause.code === 'libass:engine/out-of-memory'));
}
