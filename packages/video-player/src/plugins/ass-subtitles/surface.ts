import type { TrackRenderer } from '@nomercy-entertainment/nomercy-libass';
import type { VideoRect } from '../../types';
import { MaskCompositor } from '@nomercy-entertainment/nomercy-libass';
import { SubtitlePlayback } from './playback';

export interface View {
	container: HTMLElement;
	videoElement: HTMLVideoElement | undefined;
	videoRect(): VideoRect | null;
}

export class SubtitleSurface {
	private query?: MediaQueryList;
	private readonly overlay: MaskCompositor;
	private readonly playback: SubtitlePlayback;

	constructor(
		private readonly player: View,
		private readonly engine: TrackRenderer,
		failure: (error: Error) => void,
	) {
		this.overlay = new MaskCompositor(player.container);
		this.playback = new SubtitlePlayback(engine, this.overlay, failure);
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
			this.playback.detach();

			return;
		}

		const density = window.devicePixelRatio;
		const surface = {
			videoRect: rect,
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

		this.engine.setSurface(surface);
		this.overlay.setSurface(surface);

		return this.playback.watch(video);
	}

	reset(): void {
		this.playback.reset();
	}

	dispose(): void {
		this.query?.removeEventListener('change', this.densityChanged);
		this.playback.dispose();
		this.overlay.dispose();
	}
}
