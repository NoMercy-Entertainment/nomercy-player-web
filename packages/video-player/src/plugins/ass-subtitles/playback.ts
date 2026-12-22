import type { MaskCompositor, TrackRenderer } from '@nomercy-entertainment/nomercy-libass';
import { MediaFrames } from '../../media-frames';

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
	) {
		this.unsubscribe = engine.on('fontsReady', () => {
			void this.frames?.refresh();
		});
	}

	reset(): void {
		this.frames?.reset();
	}

	dispose(): void {
		this.unsubscribe();
		this.frames?.dispose();
		delete this.frames;
	}

	watch(video: HTMLVideoElement, resized: boolean): Promise<void> | undefined {
		if (video !== this.frames?.video) {
			this.frames?.dispose();
			this.frames = new MediaFrames(video, this.render, this.invalidate);

			return this.frames.start();
		}

		if (resized) {
			this.force = true;

			return this.frames.refresh();
		}
	}

	private invalidate = (): void => {
		this.revision++;
		this.force = true;
		delete this.pending;
		this.overlay.clear();
	};

	// Keep only the newest callback while the subtitle worker is busy.
	private render = async (seconds: number): Promise<void> => {
		this.pending = seconds;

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
			const frame = await this.engine.render({
				mediaTimeMs: seconds * 1000,
				rate: video.paused
					? 0
					: video.playbackRate,
				discontinuity: revision,
			}, this.force);
			const state = this.engine.stats();

			if (revision !== this.revision || video.seeking ||
				state.token !== frame.token || state.generation !== frame.generation) return;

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
