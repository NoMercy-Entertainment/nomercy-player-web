// The browser owns presentation. This observer never reads picture data.
export class MediaFrames {
	private readonly events = new AbortController();
	private cancel?: () => void;
	private revision = 0;
	private waiting = false;
	private seconds?: number;

	constructor(
		readonly video: HTMLVideoElement,
		private draw: (seconds: number) => Promise<void>,
		private clear: () => void,
	) {
		const options = { signal: this.events.signal };

		for (const event of ['seeking', 'emptied', 'loadstart', 'ended', 'error']) {
			video.addEventListener(event, this.reset, options);
		}

		for (const event of ['seeked', 'loadeddata', 'playing']) {
			video.addEventListener(event, this.resume, options);
		}

		video.addEventListener('pause', this.paused, options);
	}

	reset = (): void => {
		this.waiting = true;
		this.revision++;
		delete this.seconds;
		this.cancel?.();
		delete this.cancel;
		this.clear();
	};

	dispose(): void {
		this.events.abort();
		this.reset();
	}

	private paused = (): void => {
		void this.refresh();
	};

	resume = (): void => {
		if (this.video.seeking || this.events.signal.aborted) return;

		this.waiting = false;
		void this.start();
	};

	start(): Promise<void> | undefined {
		if (!this.cancel && !this.events.signal.aborted && !this.waiting) {
			this.request();
		}

		const sample = this.video.paused || typeof this.video.requestVideoFrameCallback !== 'function';

		if (sample && this.seconds !== this.video.currentTime)
			return this.submit(this.video.currentTime);
	}

	refresh(): Promise<void> | undefined {
		return this.submit(this.seconds ?? this.video.currentTime);
	}

	private submit(seconds: number): Promise<void> | undefined {
		const { video } = this;

		if (this.waiting || video.seeking || video.ended || video.readyState < 2 ||
			this.events.signal.aborted || !Number.isFinite(seconds)) return;

		this.seconds = seconds;

		return this.draw(seconds);
	}

	private request(): void {
		const { video, revision } = this;

		const next = (seconds: number) => {
			if (revision !== this.revision) return;

			this.request();

			if (seconds !== this.seconds) {
				void this.submit(seconds);
			}
		};

		if (typeof video.requestVideoFrameCallback === 'function') {
			const id = video.requestVideoFrameCallback((_now, metadata) =>
				next(metadata.mediaTime));

			this.cancel = () => video.cancelVideoFrameCallback(id);
		} else {
			const id = requestAnimationFrame(() => next(video.currentTime));

			this.cancel = () => cancelAnimationFrame(id);
		}
	}
}
