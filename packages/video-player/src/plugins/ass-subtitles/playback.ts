import type { MaskCompositor, TrackRenderer } from '@nomercy-entertainment/nomercy-libass';
import type { FrameBudget } from './frameBudget';
import { MediaFrames } from '../../media-frames';

/** Who else follows the picture: told its position, and every seek. */
export interface PictureClock {
	budget: FrameBudget | undefined;
	tick(positionMs: number): void;
	seek(positionMs: number): void;
}

export class SubtitlePlayback {
	private frames?: MediaFrames;
	private revision = 0;
	private pending?: number;
	private painting = false;
	private force = true;
	private readonly unsubscribe: () => void;

	constructor(
		private engine: TrackRenderer,
		private overlay: MaskCompositor,
		private failure: (error: Error) => void,
		private clock?: PictureClock,
	) {
		this.unsubscribe = engine.on('fontsReady', () => {
			// A completed search with zero fonts leaves the current mask valid.
			if (engine.stats().fonts === 0) return;

			void this.frames?.refresh();
		});
	}

	reset(): void {
		this.frames?.reset();
	}

	dispose(): void {
		this.unsubscribe();
		this.detach();
	}

	detach(): void {
		this.frames?.dispose();
		delete this.frames;
	}

	watch(video: HTMLVideoElement): Promise<void> | undefined {
		if (video !== this.frames?.video) {
			this.frames?.dispose();
			this.frames = new MediaFrames(video, this.render, this.invalidate);

			return this.frames.start();
		}

		this.force = true;

		return this.frames.refresh();
	}

	private invalidate = (): void => {
		this.clock?.budget?.reset();
		this.revision++;
		this.force = true;
		delete this.pending;
		this.overlay.clear();

		const video = this.frames?.video;

		if (video?.seeking) {
			this.clock?.seek(video.currentTime * 1000);
		}
	};

	// Keep only the newest callback while the subtitle worker is busy.
	private render = async (seconds: number): Promise<void> => {
		this.pending = seconds;
		this.clock?.tick(seconds * 1000);

		if (this.painting) return;

		this.painting = true;

		try {
			while (this.pending !== undefined) {
				const at = this.pending;

				delete this.pending;
				await this.paint(at);
			}
		} finally {
			this.painting = false;
		}
	};

	private async paint(seconds: number): Promise<void> {
		const video = this.frames?.video;
		const revision = this.revision;

		if (!video) return;

		try {
			const mediaTimeMs = seconds * 1000;
			const rate = video.paused
				? 0
				: video.playbackRate;
			const budget = this.clock?.budget;
			const frame = await this.engine.render({
				...budget?.begin(this.engine, mediaTimeMs, rate),
				mediaTimeMs,
				rate,
				discontinuity: revision,
			}, this.force);
			const state = this.engine.stats();

			if (revision !== this.revision || video.seeking ||
				state.token !== frame.token || state.generation !== frame.generation) return;

			budget?.finish(this.pending !== undefined);
			this.overlay.paint(frame);
			this.force = frame.kind === 'held';
		} catch (error) {
			this.force = true;

			if (revision === this.revision && error instanceof Error) {
				this.failure(error);
			}
		}
	}
}
