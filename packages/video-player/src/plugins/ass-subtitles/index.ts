import type { LibassEngineOptions, TrackInput, TrackRenderer } from '@nomercy-entertainment/nomercy-libass';
import type { NMVideoPlayer } from '../../index';
import type { VideoPlaylistItem } from '../../types';
import {
	createLibassEngine,
	FramePresenter,
	MaskCompositor,
	RendererError,
} from '@nomercy-entertainment/nomercy-libass';
import { Plugin } from '@nomercy-entertainment/nomercy-player-core';
import { DecodedFrameMonitor } from './decoded-frame-monitor';

/** Events emitted by the {@link AssSubtitlesPlugin}. */
export interface AssSubtitlesEvents {
	'renderer:ready': { url: string };
}

export interface AssSubtitlesOptions {
	engine?: LibassEngineOptions;
	workerUrl?: string;
	fonts?: string[];
	fallbackFont?: string;
	fontFetchConcurrency?: number;
	/** Ignored. Only the Wasm worker is supported. */
	legacyWorkerUrl?: string;
	/** Ignored. The renderer parses the complete track. */
	lazyFileLoading?: boolean;
	/** Ignored. Use renderer().stats() instead. */
	debug?: boolean;
}

export class AssSubtitlesPlugin<T extends VideoPlaylistItem = VideoPlaylistItem>
	extends Plugin<NMVideoPlayer<T>, AssSubtitlesOptions, AssSubtitlesEvents> {
	static override readonly id = 'ass-subtitles';
	static override readonly version = '0.17.5-3';
	static override readonly description = 'ASS and SSA subtitle overlay';

	private engine?: TrackRenderer;
	private loaded: string | null = null;
	private epoch = 0;
	private selection: { url: string; job: Promise<void> } | undefined;

	constructor(private readonly defaults: AssSubtitlesOptions = {}) { super(); }

	override initialize(
		player: NMVideoPlayer<T>,
		opts: AssSubtitlesOptions,
		lifecycle: Parameters<Plugin<NMVideoPlayer<T>, AssSubtitlesOptions, AssSubtitlesEvents>['initialize']>[2],
	): void {
		super.initialize(player, {
			...this.defaults,
			...opts,
		}, lifecycle);
	}

	subtitle(): string | null;
	subtitle(url: string | null): Promise<void>;
	subtitle(url?: string | null): string | null | Promise<void> {
		return url === undefined
			? this.loaded
			: this.select(url ?? '');
	}

	renderer(): TrackRenderer | null {
		return this.loaded
			? this.engine ?? null
			: null;
	}

	fonts(): readonly string[];
	fonts(urls: string[]): Promise<void>;
	fonts(urls?: string[]): readonly string[] | Promise<void> {
		if (!urls)
			return this.files();

		this.opts = {
			...this.opts,
			fonts: [...urls],
		};

		const active = this.selection?.url ?? this.loaded;

		return active
			? this.select(active, true)
			: Promise.resolve();
	}

	private overlay?: MaskCompositor;
	private controller = new AbortController();
	private removeError?: () => void;
	private pending: Promise<TrackRenderer> | undefined;
	private stopped = false;
	private presenter?: FramePresenter;
	private inFlight = 0;
	private discontinuity = 0;
	private paused?: { time: number; generation: number };
	private geometry = '';
	private stopLoop?: () => void;
	private clock?: {
		video: HTMLVideoElement;
		frame: number;
		monitor: DecodedFrameMonitor;
		timeMs?: number;
		silence?: { since: number; position: number };
	};

	private invalidateTime = (native = false): void => {
		this.discontinuity++;
		delete this.paused;

		if (this.clock) {
			// A callback queued before the seek can arrive even after seeked.
			// Subscribe again immediately so the first new picture is observed.
			this.watchVideo(this.clock.video);
		}

		const video = native && this.opts?.engine?.synchronizedVideo !== false
			? this.clock?.video
			: undefined;
		const target = video
			? { video, discontinuity: this.discontinuity }
			: undefined;

		if (!this.presenter?.seek(target)) {
			this.overlay?.clear();
		}
	};

	private detachVideo(): void {
		if (!this.clock) return;

		this.clock.monitor.detach();
		this.clock.video.cancelVideoFrameCallback(this.clock.frame);
		delete this.clock;
	}

	private cancelInitial?: () => void;

	private stopClock(): void {
		this.player.container.removeAttribute('data-ass-active');
		this.cancelInitial?.();
		delete this.cancelInitial;
		this.stopLoop?.();
		delete this.stopLoop;
		this.detachVideo();
		delete this.paused;
		this.presenter?.reset();
		delete this.presenter;
	}

	private watchVideo(video: HTMLVideoElement): void {
		this.detachVideo();

		const present: VideoFrameRequestCallback = (_now, metadata) => {
			if (this.clock !== clock) return;

			this.clock.frame = video.requestVideoFrameCallback(present);

			if (video.seeking) return;

			delete this.clock.silence;
			this.clock.timeMs = metadata.mediaTime * 1000;
			this.clock.monitor.observed(this.clock.timeMs);

			if (!video.paused) {
				this.draw(this.clock.timeMs, video.playbackRate, metadata);
			}
		};

		const clock: NonNullable<typeof this.clock> = {
			video,
			frame: video.requestVideoFrameCallback(present),
			monitor: new DecodedFrameMonitor(
				video,
				() => this.clock === clock && !!this.presenter?.canSampleVideo(video),
				(count) => {
					if (this.clock !== clock) return;

					delete this.clock.silence;
					delete this.clock.timeMs;
					this.draw(video.currentTime * 1000, video.playbackRate, undefined, count);
				},
				() => this.presenter?.indexedFrameCount(video),
				() => this.presenter?.packetTimeMs?.(video),
			),
		};

		this.clock = clock;
	}

	// A decoder can expose the callback API but never call back after a seek
	// or resume. Wait for both elapsed time and advancing media before using
	// the element clock. A callback or a confirmed decoder sample takes over
	// again immediately. A new seek gets its own subscription and grace period.
	private needsClockFallback(video: HTMLVideoElement): boolean {
		const clock = this.clock;

		if (!clock)
			return true;

		const stopped = video.paused || video.seeking || video.error || video.playbackRate <= 0;

		if (stopped || video.readyState < 2) {
			delete clock.silence;

			return false;
		}

		const now = performance.now();
		const position = video.currentTime;

		if (!clock.silence || position < clock.silence.position) {
			clock.silence = { since: now, position };

			return false;
		}

		if (now - clock.silence.since < 100 || position === clock.silence.position)
			return false;

		clock.silence.position = position;
		delete clock.timeMs;

		return true;
	}

	private presentationTime(video: HTMLVideoElement): number {
		if (typeof video.requestVideoFrameCallback === 'function' && this.clock?.video !== video) {
			this.watchVideo(video);
		}

		return this.clock?.timeMs ?? video.currentTime * 1000;
	}

	override use(): void {
		// Core reports the active index even when an item carries the same
		// selection. Different items can reuse a URL with different fonts.
		let scope = this.player.item?.();

		// Capture native seeks, including currentTime assignments that bypass
		// the player transport. The media event does not bubble.
		this.listen(this.player.container, 'seeking', (event) => {
			if (event.target === (this.clock?.video ?? this.player.videoElement)) {
				this.invalidateTime(true);
			}
		}, { capture: true });

		this.on('subtitle', ({ track }) => {
			const current = this.player.item?.();

			if (current !== scope) {
				this.reset();
				scope = current;
			}

			if (track === null) {
				void this.select().catch((error) => this.failure(error));

				return;
			}

			const tracks = this.player.subtitles();
			const selected = typeof track === 'number'
				? tracks[track]
				: tracks.find((row) => row.id === track);

			void this.select(selected?.url).catch((error) => this.failure(error));
		});

		// Native seeking can arrive after the protected video plane has
		// switched pictures. Retire the separate overlay before the backend
		// sets currentTime. Keep the native listener for direct DOM seeks.
		this.on('seek', ({ time }) => {
			const video = this.clock?.video;

			if (video?.mediaKeys && time !== video.currentTime) {
				this.invalidateTime();
			}
		});

		this.on('seeked', () => {
			if (!this.clock) {
				this.invalidateTime();
			}
		});

		const initial = this.player.subtitle?.();

		if (initial) {
			void this.select(initial.track.url).catch((error) => this.failure(error));
		}

		this.lifecycle.addCleanup(() => this.dispose());
	}

	private failure(error: Error): void {
		if (this.stopped) return;

		if (error instanceof RendererError) {
			const {
				code,
				id,
				suggestion,
				severity,
			} = error;

			this.report({
				code,
				id,
				suggestion,
				cause: error,
				severity: severity === 'warning' || severity === 'info'
					? severity
					: 'error',
			});
		} else {
			this.report({
				code: 'libass:engine/crashed',
				severity: 'error',
				cause: error,
			});
		}
	}

	private async create(): Promise<TrackRenderer> {
		const epoch = this.epoch;
		const url = this.opts?.workerUrl;
		const fallback = this.opts?.fallbackFont;
		const parallel = this.opts?.fontFetchConcurrency;
		const engine = await createLibassEngine({
			...this.opts?.engine,
			...(fallback
				? { fallbackFonts: [{ url: fallback }] }
				: {}),
			...(parallel
				? {
						fontTiming: {
							...this.opts?.engine?.fontTiming,
							maxConcurrentDownloads: parallel,
						},
					}
				: {}),
			...(url
				? { workerUrl: new URL(url, document.baseURI) }
				: {}),
			fetch: async (path, kind, signal) => {
				const { href } = await this.resolveUrl(path, kind);
				const read = async () => new Uint8Array(await this.fetch<ArrayBuffer>(href, {
					responseType: 'arrayBuffer',
					signal,
				}));

				try {
					return await read();
				} catch (error) {
					if (kind !== 'subtitle' || signal.aborted)
						throw error;

					return read();
				}
			},
		});

		if (this.stopped || epoch !== this.epoch) {
			await engine.close();
		} else {
			this.engine = engine;

			this.removeError = engine.on('error', (error) =>
				this.failure(error));
		}

		return engine;
	}

	private files(): string[] {
		const item = this.player.item?.();
		const files = item?.fonts?.map((font) => font.file) ?? [];
		const embedded = files.filter((file) => !/\.json(?:[?#]|$)/iu.test(file));

		if (!embedded.length && item && 'tracks' in item && Array.isArray(item.tracks)) {
			for (const track of item.tracks) {
				if ('kind' in track && track.kind === 'fonts' &&
					'file' in track && typeof track.file === 'string') {
					files.push(track.file);
				}
			}
		}

		const unique = new Set(embedded.length
			? embedded
			: files);

		for (const font of this.opts?.fonts ?? []) {
			unique.add(font);
		}

		return [...unique];
	}

	private input(url: string) {
		const files = this.files();
		const manifest = (file: string) => /\.json(?:[?#]|$)/iu.test(file);
		const manifestUrl = files.find(manifest);
		const urls = files.filter((file) => !manifest(file));

		return {
			id: url,
			source: {
				kind: 'url',
				url,
			},
			fonts: {
				urls,
				...(manifestUrl
					? { manifestUrl }
					: {}),
			},
		} as const satisfies TrackInput;
	}

	private select(url = '', force = false): Promise<void> {
		if (this.stopped)
			return Promise.resolve();

		if (!force && this.selection?.url === url)
			return this.selection.job;

		if (!force && this.loaded === url)
			return Promise.resolve();

		const job = this.load(url).finally(() => {
			if (this.selection?.job === job) {
				this.selection = undefined;
			}
		});

		this.selection = {
			url,
			job,
		};

		return job;
	}

	private async load(url: string): Promise<void> {
		this.loaded = null;
		this.controller.abort();
		this.controller = new AbortController();
		const { signal } = this.controller;

		this.stopClock();
		this.overlay?.clear();
		await this.engine?.clearTrack();

		if (!url || signal.aborted) return;

		const resolved = await this.resolveUrl(url, 'subtitle');

		if (signal.aborted || !['ass', 'ssa'].includes(resolved.ext ?? '')) return;

		this.pending ??= this.create().catch((error) => {
			if (!signal.aborted) {
				this.pending = undefined;
			}

			throw error;
		});

		const engine = await this.pending;

		if (signal.aborted) return;

		this.overlay ??= new MaskCompositor(this.player.container);
		// ASS and SSA carry their own Fontsize and inline \fs overrides.
		// A missing font changes the glyphs, never the scale of the script.
		engine.setFontScale(1);

		try {
			await engine.loadTrack(this.input(url), signal);
		} catch (error) {
			if (!(error instanceof RendererError))
				throw error;

			return;
		}

		if (!signal.aborted) {
			this.loaded = url;
			this.player.container.setAttribute('data-ass-active', '');
			this.emit('renderer:ready', { url });

			this.stopLoop = this.frame(() => {
				void this.tick();
			});

			// A caller can start protected playback as soon as subtitle()
			// resolves. Starting mid-render invalidates the paused mask.
			const initial = this.tick();

			if (initial && !signal.aborted) {
				const cancelled = new Promise<void>((resolve) => {
					this.cancelInitial = resolve;
				});

				try {
					await Promise.race([initial, cancelled]);
				} finally {
					if (!signal.aborted) {
						delete this.cancelInitial;
					}
				}
			}
		}
	}

	private tick = (): Promise<void> | undefined => {
		if (this.stopped || this.controller.signal.aborted) return;

		const video = this.player.videoElement;
		const rect = this.player.videoRect();
		const engine = this.engine;

		if (!video || !rect || !engine || this.inFlight) return;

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
		const geometry = JSON.stringify(surface);

		if (geometry !== this.geometry) {
			this.geometry = geometry;
			engine.setSurface(surface);
			this.overlay?.setSurface(surface);
		}

		const time = this.presentationTime(video);
		const fallback = this.needsClockFallback(video);

		if (video.seeking) return;

		if (video.paused) {
			// At pause the element clock may still be behind the last displayed frame.
			const current = time;
			const { generation } = engine.stats();

			if (this.paused?.time === current && this.paused.generation === generation) return;

			this.paused = {
				time: current,
				generation,
			};

			const pending = this.draw(current, 0);

			return video.mediaKeys
				? pending
				: undefined;
		} else {
			delete this.paused;

			if (fallback) {
				this.draw(video.currentTime * 1000, video.playbackRate);
			}
		}
	};

	private draw(
		mediaTimeMs: number,
		rate: number,
		display?: VideoFrameCallbackMetadata,
		recoveredCount?: number,
	): Promise<void> | undefined {
		const engine = this.engine;
		const { signal } = this.controller;

		if (!engine || signal.aborted) return;

		this.presenter ??= new FramePresenter(engine, (frame, packet) => {
			if (!signal.aborted) {
				this.overlay?.paint(frame, packet);
			}
		}, this.clock
			? this.opts?.engine?.presentationLeadFrames
			: 0);

		this.inFlight++;
		const source = this.opts?.engine?.synchronizedVideo === false
			? undefined
			: this.clock?.video ?? (rate === 0 && typeof VideoFrame === 'undefined'
				? this.player.videoElement
				: undefined);
		const time = {
			display,
			recoveredCount,
			mediaTimeMs,
			rate,
			discontinuity: this.discontinuity,
		};

		return this.presenter.present(time, source).then((frame) => {
			if (!signal.aborted && source && !source.paused && this.clock?.video === source) {
				this.clock.monitor.start();
			}

			if (!signal.aborted && frame.kind === 'held') {
				delete this.paused;
			}
		})
			.catch((error) => {
				if (!signal.aborted) {
					delete this.paused;
					this.failure(error);
				}
			})
			.finally(() => { this.inFlight--; });
	};

	private reset(): void {
		this.epoch++;
		this.loaded = null;
		this.selection = undefined;
		this.pending = undefined;
		this.geometry = '';
		this.controller.abort();
		this.stopClock();
		this.removeError?.();
		delete this.removeError;
		void this.engine?.close();
		delete this.engine;
		this.overlay?.dispose();
		delete this.overlay;
	}

	override dispose(): void {
		if (this.stopped) return;

		this.stopped = true;
		this.reset();
	}
}

export const assSubtitlesPlugin = AssSubtitlesPlugin;
