// Video callbacks can stall while the decoder keeps presenting.
// An indexed RGB packet needs two stable polls before it can bypass the clock wait.
// Timestamped packets remain readable even when the count changes again.
export class DecodedFrameMonitor {
	private timer: ReturnType<typeof setTimeout> | undefined;
	private count = 0;
	private retry: { timestamp: number; until: number } | undefined;
	private candidate: number | undefined;

	constructor(
		private video: HTMLVideoElement,
		private eligible: () => boolean,
		private sample: (count: number) => void,
		private indexedCount?: () => number | undefined,
		private packetTime?: () => number | undefined,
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
		this.retry = undefined;
		this.candidate = undefined;
	}

	observed(mediaTimeMs?: number): void {
		const previous = this.count;
		const retry = this.retry;

		this.stop();

		if (!this.video.getVideoPlaybackQuality || this.video.mediaKeys) return;

		this.count = this.video.getVideoPlaybackQuality().totalVideoFrames;

		if (mediaTimeMs === undefined || this.video.paused || this.video.seeking) return;

		// Chrome can repeat the painted PTS while already counting the next
		// picture. Keep that tick eligible until a different packet is painted.
		const timestamp = this.packetTime?.();

		if (timestamp === undefined || !Number.isFinite(mediaTimeMs)) return;

		if (Math.abs(mediaTimeMs - timestamp) > 0.001) return;

		if (this.count > previous) {
			this.retryPacket(timestamp);
		} else if (this.count === previous && retry?.timestamp === timestamp) {
			this.retry = retry;
		}
	}

	private retryPacket(timestamp: number): void {
		// Two refresh intervals at 60 Hz can already exceed 32 ms.
		// Stop on the first new packet or after three intervals.
		this.retry = { timestamp, until: performance.now() + 50 };
	}

	start(): void {
		if (this.timer !== undefined || typeof this.video.getVideoPlaybackQuality !== 'function') return;

		if (this.eligible()) {
			this.schedule();
		}
	}

	private schedule(): void {
		// Indexed RGB still requires two matching polls. Keep the same
		// poll interval as timestamped packets so the confirmation costs
		// at most one more timer tick after the first observation.
		const indexed = this.indexedCount?.() !== undefined;
		const delay = indexed || this.packetTime?.() !== undefined
			? 4
			: 10;

		this.timer = setTimeout(this.check, delay);
	}

	private check = (): void => {
		this.timer = undefined;

		const video = this.video;

		if (!this.eligible() || video.paused || video.seeking) return;

		if (video.mediaKeys || document.hidden) return;

		const count = video.getVideoPlaybackQuality().totalVideoFrames;
		const advanced = count > this.count && video.readyState >= 2;

		// A decoder tick can precede the readable packet by a display
		// interval. Retry only while the same timestamp is still painted.
		// A regular callback cancels the retry, as does a stalled clock.
		const timestamp = this.packetTime?.();

		if (timestamp !== undefined) {
			if (advanced) {
				this.count = count;
				this.retryPacket(timestamp);
			}

			if (this.retry?.timestamp === timestamp && count === this.count &&
				video.readyState >= 2 && performance.now() < this.retry.until) {
				this.sample(count);

				return;
			}

			this.retry = undefined;
			this.schedule();

			return;
		}

		this.retry = undefined;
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
