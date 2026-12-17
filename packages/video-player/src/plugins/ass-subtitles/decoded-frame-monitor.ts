// Chrome can suspend both animation and video callbacks while its decoder
// keeps presenting. Give the callback one turn to arrive after a new count.
// The presenter checks for a precise timestamp or a counted MP4 sample.
export class DecodedFrameMonitor {
	private timer: ReturnType<typeof setTimeout> | undefined;
	private count = 0;
	private changed = false;

	constructor(
		private video: HTMLVideoElement,
		private eligible: () => boolean,
		private sample: () => void,
	) {
		video.addEventListener('playing', this.resume);
		video.addEventListener('seeked', this.resume);
	}

	detach(): void {
		this.stop();
		this.video.removeEventListener('playing', this.resume);
		this.video.removeEventListener('seeked', this.resume);
	}

	private resume = (): void => {
		if (!this.video.paused) {
			this.start();
		}
	};

	stop(): void {
		clearTimeout(this.timer);
		this.timer = undefined;
		this.changed = false;
	}

	observed(): void {
		this.stop();

		if (!this.video.getVideoPlaybackQuality || this.video.mediaKeys) return;

		this.count = this.video.getVideoPlaybackQuality().totalVideoFrames;
	}

	start(): void {
		if (this.timer !== undefined || typeof this.video.getVideoPlaybackQuality !== 'function') return;

		if (this.eligible()) {
			this.timer = setTimeout(this.check, 10);
		}
	}

	private check = (): void => {
		this.timer = undefined;

		const video = this.video;

		if (!this.eligible() || video.paused || video.seeking) return;

		if (video.mediaKeys || document.hidden) return;

		const count = video.getVideoPlaybackQuality().totalVideoFrames;
		const advanced = count > this.count && video.readyState >= 2;

		if (advanced && this.changed) {
			this.observed();
			this.sample();

			return;
		}

		this.changed = advanced;
		this.start();
	};
}
