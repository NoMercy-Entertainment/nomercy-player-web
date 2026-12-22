import type { LibassEngineOptions, RenderedFrame, TrackInput, TrackRenderer } from '@nomercy-entertainment/nomercy-libass';
import type { NMVideoPlayer } from '../../index';
import type { VideoPlaylistItem } from '../../types';
import {
	createLibassEngine,
	MaskCompositor,
	RendererError,
} from '@nomercy-entertainment/nomercy-libass';
import { Plugin } from '@nomercy-entertainment/nomercy-player-core';
import { OverlayPlayback, type PlaybackOptions } from '../../frame-timing/overlay-playback';

/** Events emitted by the {@link AssSubtitlesPlugin}. */
export interface AssSubtitlesEvents {
	'renderer:ready': { url: string };
}

export interface AssSubtitlesOptions {
	engine?: LibassEngineOptions & PlaybackOptions;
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
	private playback?: OverlayPlayback<RenderedFrame>;
	private geometry = '';
	private stopLoop?: () => void;
	private cancelInitial?: () => void;

	private stopClock(): void {
		this.player.container.removeAttribute('data-ass-active');
		this.cancelInitial?.();
		delete this.cancelInitial;
		this.stopLoop?.();
		delete this.stopLoop;
		this.playback?.dispose();
		delete this.playback;
	}

	override use(): void {
		// Core reports the active index even when an item carries the same
		// selection. Different items can reuse a URL with different fonts.
		let scope = this.player.item?.();

		// Capture native seeks, including currentTime assignments that bypass
		// the player transport. The media event does not bubble.
		this.listen(this.player.container, 'seeking', (event) => {
			this.playback?.seeking(event.target, this.player.videoElement);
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
		this.on('seek', ({ time }) => this.playback?.seek(time));
		this.on('seeked', () => this.playback?.seeked());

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
			this.playback = new OverlayPlayback(engine, {
				paint: (frame, layer) => this.overlay?.paint(frame, layer),
				clear: () => this.overlay?.clear(),
				failure: error => this.failure(error),
			}, signal, this.opts?.engine);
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

		if (!video || !rect || !engine || !this.playback || this.playback.busy) return;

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

		return this.playback.tick(video);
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
