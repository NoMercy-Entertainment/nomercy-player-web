import type { TrackRenderer } from '@nomercy-entertainment/nomercy-libass';
import type { AssetCache } from './assetCache';

const HEAP_PRESSURE = 0.9;
const RECOVERY_FRAMES = 8;
const PRESSURE_FPS = 30;
const MAX_INTERVAL_MS = 100;

function tightMemory() {
	const clock = window.performance;

	if (!('memory' in clock))
		return false;

	const heap = clock.memory;

	if (!heap || typeof heap !== 'object')
		return false;

	if (!('usedJSHeapSize' in heap && 'jsHeapSizeLimit' in heap))
		return false;

	const { usedJSHeapSize, jsHeapSizeLimit } = heap;

	return typeof usedJSHeapSize === 'number' && typeof jsHeapSizeLimit === 'number' &&
		jsHeapSizeLimit > 0 && usedJSHeapSize >= jsHeapSizeLimit * HEAP_PRESSURE;
}

export class FrameBudget {
	private limited = false;
	private recovery = 0;
	private previous?: number;
	private overdue = false;
	private deadline = Infinity;

	constructor(
		private readonly cache: AssetCache,
		private readonly ahead: boolean,
		private readonly target: () => number | undefined,
	) {}

	reset() {
		delete this.previous;
		this.overdue = false;
	}

	private adapt(engine: TrackRenderer, pressure: boolean) {
		if (pressure) {
			this.recovery = 0;
		} else if (this.limited && ++this.recovery < RECOVERY_FRAMES) {
			return;
		}

		if (pressure === this.limited) return;

		this.limited = pressure;
		this.cache.pressure(pressure);
		const target = this.target();

		engine.setTargetFps(this.limit(target));
	}

	limit(value: number | undefined) {
		return this.limited
			? Math.min(value ?? PRESSURE_FPS, PRESSURE_FPS)
			: value;
	}

	begin(engine: TrackRenderer, position: number, rate: number) {
		const interval = position - (this.previous ?? position);

		this.previous = position;
		this.adapt(engine, this.overdue || tightMemory());
		this.deadline = Infinity;

		if (rate <= 0 || interval <= 0 || interval > MAX_INTERVAL_MS)
			return {};

		this.deadline = window.performance.now() + interval / rate;

		if (this.limited || !this.ahead || rate !== 1)
			return {};

		return { prepareAtMs: Math.round(position + interval) };
	}

	finish(backlog: boolean) {
		this.overdue = Number.isFinite(this.deadline) &&
			(backlog || window.performance.now() > this.deadline);
	}
}
