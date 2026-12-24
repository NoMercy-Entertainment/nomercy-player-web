import type { LibassEngineOptions, TrackRenderer } from '@nomercy-entertainment/nomercy-libass';
import type { NMVideoPlayer } from '../../index';
import {
	createLibassEngine,
	RendererError,
} from '@nomercy-entertainment/nomercy-libass';
import { Plugin } from '@nomercy-entertainment/nomercy-player-core';
import { SubtitleSession } from './session';
import { fontFiles } from './track';

/** Options for the {@link AssSubtitlesPlugin}. */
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

/** Events emitted by the {@link AssSubtitlesPlugin}. */
export interface AssSubtitlesEvents {
	'renderer:ready': { url: string };
}

export class AssSubtitlesPlugin
	extends Plugin<NMVideoPlayer, AssSubtitlesOptions, AssSubtitlesEvents> {
	static override readonly id = 'ass-subtitles';
	static override readonly version = '0.18.0';
	static override readonly description = 'ASS and SSA subtitle overlay';

	private stopped = false;
	private readonly session = new SubtitleSession({
		view: () => this.player,
		create: () => this.create(),
		resolve: async (url) => (await this.resolveUrl(url, 'subtitle')).ext ?? undefined,
		files: () => this.files(),
		baseUrl: () => this.player.baseUrl(),
		ready: (url) => this.emit('renderer:ready', { url }),
		failure: (error) => this.failure(error),
	});

	constructor(private readonly defaults: AssSubtitlesOptions = {}) { super(); }

	override initialize(
		player: NMVideoPlayer,
		opts: AssSubtitlesOptions,
		lifecycle: Parameters<Plugin<NMVideoPlayer, AssSubtitlesOptions, AssSubtitlesEvents>['initialize']>[2],
	): void {
		super.initialize(player, {
			...this.defaults,
			...opts,
		}, lifecycle);
	}

	subtitle(): string | null;
	subtitle(url: string | null): Promise<void>;
	subtitle(url?: string | null): string | null | Promise<void> {
		if (url === undefined)
			return this.session.loaded;

		return url === null
			? this.session.select()
			: this.session.select(url);
	}

	renderer(): TrackRenderer | null {
		return this.session.loaded && this.session.engine
			? this.session.engine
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

		const active = this.session.active;

		return active
			? this.session.select(active, true)
			: Promise.resolve();
	}

	override use(): void {
		this.followSelection();
		this.followSurface();

		const initial = this.player.subtitle?.();

		if (initial) {
			this.follow(initial.track.url);
		}

		this.lifecycle.addCleanup(() => this.dispose());
	}

	private followSelection(): void {
		// Core reports the active index even when an item carries the same
		// selection. Different items can reuse a URL with different fonts.
		let scope = this.player.item?.();

		this.on('subtitle', ({ track }) => {
			const current = this.player.item?.();

			if (current !== scope) {
				this.session.reset();
				scope = current;
			}

			if (track === null) {
				this.follow();

				return;
			}

			const tracks = this.player.subtitles();
			const selected = typeof track === 'number'
				? tracks[track]
				: tracks.find((row) => row.id === track);

			this.follow(selected?.url);
		});
	}

	private followSurface(): void {
		this.on('videoRect', ({ rect }) => {
			void this.session.surface?.update(rect);
		});

		this.on('seek', () =>
			this.session.surface?.reset());

		this.on('stop', () =>
			this.session.surface?.reset());
	}

	private follow(url?: string): void {
		void this.session.select(url).catch((error) => this.failure(error));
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

	private engineOptions() {
		const {
			engine,
			workerUrl,
			fallbackFont,
			fontFetchConcurrency,
		} = this.opts;

		return {
			...engine,
			...(fallbackFont
				? { fallbackFonts: [{ url: fallbackFont }] }
				: {}),
			...(fontFetchConcurrency
				? {
						fontTiming: {
							...engine?.fontTiming,
							maxConcurrentDownloads: fontFetchConcurrency,
						},
					}
				: {}),
			...(workerUrl
				? { workerUrl: new URL(workerUrl, document.baseURI) }
				: {}),
		} as const satisfies LibassEngineOptions;
	}

	private create(): Promise<TrackRenderer> {
		return createLibassEngine({
			...this.engineOptions(),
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
	}

	private files(): string[] {
		return fontFiles(this.player.item?.(), this.opts.fonts);
	}

	override dispose(): void {
		if (this.stopped) return;

		this.stopped = true;
		this.session.dispose();
	}
}

export const assSubtitlesPlugin = AssSubtitlesPlugin;
