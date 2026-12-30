import type { MaskCompositor, TrackRenderer } from '@nomercy-entertainment/nomercy-libass';
import type { VideoRect } from '../../types';
import type { PictureClock } from './playback';
import { SubtitlePlayback } from './playback';

export interface View {
	container: HTMLElement;
	videoElement: HTMLVideoElement | undefined;
	videoRect(): VideoRect | null;
}

export class SubtitleSurface {
	private geometry?: string;
	private video?: HTMLVideoElement;
	private query?: MediaQueryList;
	private readonly playback: SubtitlePlayback;

	constructor(
		private readonly player: View,
		private readonly engine: TrackRenderer,
		private readonly overlay: MaskCompositor,
		failure: (error: Error) => void,
		clock?: PictureClock,
	) {
		this.playback = new SubtitlePlayback(engine, this.overlay, failure, clock);
		this.observeDensity();
	}

	private observeDensity(): void {
		if (typeof window.matchMedia !== 'function') return;

		this.query = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
		this.query.addEventListener('change', this.densityChanged);
	}

	// A resolution query stops matching on the first change. Re-arm it
	// at the new density, including when moving back to the first display.
	private densityChanged = (): void => {
		this.query?.removeEventListener('change', this.densityChanged);
		this.observeDensity();
		void this.update(this.player.videoRect());
	};

	update(rect: VideoRect | null): Promise<void> | undefined {
		const video = this.player.videoElement;

		if (!video || !rect) {
			delete this.geometry;
			delete this.video;
			this.playback.detach();

			return;
		}

		const density = window.devicePixelRatio;
		const surface = {
			videoRect: rect,
			...(rect.picture && { picture: rect.picture }),
			density,
			screen: {
				width: screen.width * density,
				height: screen.height * density,
			},
			sourceVideo: {
				width: video.videoWidth,
				height: video.videoHeight,
				pixelAspect: 1,
			},
		};

		const geometry = JSON.stringify(surface);

		if (this.video === video && this.geometry === geometry) return;

		this.video = video;
		this.geometry = geometry;
		this.engine.setSurface(surface);
		this.overlay.setSurface(surface);

		return this.playback.watch(video);
	}

	/** Draws the picture again, which a paused video does not do by itself. */
	redraw(): void {
		delete this.geometry;
		void this.update(this.player.videoRect());
	}

	reset(): void {
		this.playback.reset();
	}

	dispose(): void {
		this.query?.removeEventListener('change', this.densityChanged);
		this.playback.dispose();
	}
}
