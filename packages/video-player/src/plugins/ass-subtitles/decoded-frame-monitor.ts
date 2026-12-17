// Video callbacks can stall while the decoder keeps presenting.
// Give a regular callback one turn to arrive. An indexed RGB packet
// needs two polls at the same count before it can bypass the clock wait.
// Timestamped packets remain readable even when the count changes again.
export class DecodedFrameMonitor {
	private timer: ReturnType<typeof setTimeout> | undefined;
	private count = 0;
	private candidate: number | undefined;

	constructor(
		private video: HTMLVideoElement,
		private eligible: () => boolean,
		private sample: (count: number) => void,
		private indexedCount?: () => number | undefined,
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
		this.candidate = undefined;
	}

	observed(): void {
		this.stop();

		if (!this.video.getVideoPlaybackQuality || this.video.mediaKeys) return;

		this.count = this.video.getVideoPlaybackQuality().totalVideoFrames;
	}

	start(): void {
		if (this.timer !== undefined || typeof this.video.getVideoPlaybackQuality !== 'function') return;

		if (this.eligible()) {
			this.schedule();
		}
	}

	private schedule(): void {
		const delay = this.indexedCount?.() === undefined
			? 10
			: 5;

		this.timer = setTimeout(this.check, delay);
	}

	private check = (): void => {
		this.timer = undefined;

		const video = this.video;

		if (!this.eligible() || video.paused || video.seeking) return;

		if (video.mediaKeys || document.hidden) return;

		const count = video.getVideoPlaybackQuality().totalVideoFrames;
		const advanced = count > this.count && video.readyState >= 2;

		const paired = this.indexedCount?.();
		const confirmed = paired === undefined
			? this.candidate !== undefined
			: this.candidate === count;

		if (advanced && confirmed) {
			this.candidate = undefined;
			this.count = count;

			if (count !== paired) {
				this.sample(count);

				return;
			}
		} else {
			this.candidate = advanced
				? count
				: undefined;
		}

		this.schedule();
	};
}
