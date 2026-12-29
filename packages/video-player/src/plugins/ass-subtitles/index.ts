import type { TrackRenderer } from '@nomercy-entertainment/nomercy-libass';
import type { NMVideoPlayer } from '../../index';
import type { AssSubtitlesOptions } from './options';
import type { ServerAnswer } from './windowParts';
import {
	createLibassEngine,
	RendererError,
} from '@nomercy-entertainment/nomercy-libass';
import { Plugin } from '@nomercy-entertainment/nomercy-player-core';
import { DEFAULT_WHOLE_FILE_LIMIT_BYTES, engineOptions } from './options';
import { rendererFetch } from './rendererFetch';
import { SubtitleSession } from './session';
import { fontFiles, windowsUrl, withBase } from './track';
import { WholeFileFallback } from './windowedTrack';

export type { AssSubtitlesOptions } from './options';

/** Events emitted by the {@link AssSubtitlesPlugin}. */
export interface AssSubtitlesEvents {
	'renderer:ready': { url: string };
}

export class AssSubtitlesPlugin
	extends Plugin<NMVideoPlayer, AssSubtitlesOptions, AssSubtitlesEvents> {
	static override readonly id = 'ass-subtitles';
	static override readonly version = '0.20.0';
	static override readonly description = 'ASS and SSA subtitle overlay';

	private stopped = false;
	private readonly whole = new WholeFileFallback(
		() => this.opts.wholeFileLimitBytes ?? DEFAULT_WHOLE_FILE_LIMIT_BYTES,
		(url, fallback, cause) => this.report({
			code: 'video:subtitles/windows-failed',
			severity: 'warning',
			context: { url, fallback },
			cause,
		}),
	);

	private readonly session = new SubtitleSession({
		windows: (url) => windowsUrl(this.player.item?.(), url, this.player.baseUrl()),
		read: async (url, signal) => {
			const { href } = await this.resolveUrl(url, 'subtitle');

			return this.fetch<ServerAnswer>(href, {
				responseType: 'json',
				signal,
			});
		},
		whole: this.whole,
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
		// A load replaces the item with a filled-in copy, so its id is compared.
		let scope = this.player.item?.()?.id;

		this.on('subtitle', ({ track }) => {
			const current = this.player.item?.()?.id;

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
		const address = url && withBase(url, this.player.baseUrl());

		void this.session.select(address).catch((error) => this.failure(error));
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

	private create(): Promise<TrackRenderer> {
		return createLibassEngine({
			...engineOptions(this.opts),
			fetch: rendererFetch({
				resolve: async (path, kind) => (await this.resolveUrl(path, kind)).href,
				read: (href, signal) => this.fetch<ArrayBuffer>(href, {
					responseType: 'arrayBuffer',
					signal,
				}),
				accept: (path, bytes) => this.whole.accept(path, bytes),
			}),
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
