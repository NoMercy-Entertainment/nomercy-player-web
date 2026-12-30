import type { TrackRenderer } from '@nomercy-entertainment/nomercy-libass';
import type { NMVideoPlayer } from '../../index';
import type { AssSubtitlesOptions } from './options';
import type { ServerAnswer } from './windowParts';
import {
	createLibassEngine,
	RendererError,
} from '@nomercy-entertainment/nomercy-libass';
import { Plugin } from '@nomercy-entertainment/nomercy-player-core';
import { engineOptions } from './options';
import { rendererFetch } from './rendererFetch';
import { SubtitleSession } from './session';
import { causes, isOutOfMemory } from './tooLarge';
import { fontFiles, windowsUrl, withBase } from './track';
import { WholeFileFallback } from './windowedTrack';

export type { AssSubtitlesOptions, AssSubtitlesOptions as SubtitleOptions } from './options';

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
	// The errors of a refusal already told, and the size of the last whole file.
	private readonly refused = new WeakSet<Error>();
	private lastRead: { url: string; bytes: number } | undefined;

	private readonly whole = new WholeFileFallback(
		() => this.opts.wholeFileLimitBytes,
		(url, fallback, cause) => this.report({
			code: 'video:subtitles/windows-failed',
			severity: 'warning',
			context: { url, fallback },
			cause,
		}),
		(url, sizeBytes, limitBytes, cause) => {
			this.refused.add(cause);
			this.tooLarge(url, cause, sizeBytes, limitBytes);
		},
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
		// The engine tells a refused read again as a broken track.
		if (this.stopped || causes(error).some((cause) => this.refused.has(cause))) return;

		if (isOutOfMemory(error)) {
			const url = this.session.active;
			const read = this.lastRead?.url === url
				? this.lastRead.bytes
				: undefined;

			this.tooLarge(url, error, read, this.opts.wholeFileLimitBytes);
		} else if (error instanceof RendererError) {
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
				severity: rendererSeverity(code, severity),
			});
		} else {
			this.report({
				code: 'libass:engine/crashed',
				severity: 'error',
				cause: error,
			});
		}
	}

	private tooLarge(url: string | null, cause: Error, sizeBytes?: number,
		limitBytes?: number): void {
		this.report({
			code: 'video:subtitles/too-large',
			severity: 'warning',
			context: {
				url: url?.split(/[?#]/u)[0],
				...(sizeBytes === undefined
					? {}
					: { sizeBytes }),
				...(limitBytes === undefined
					? {}
					: { limitBytes }),
			},
			cause,
		});
	}

	private create(): Promise<TrackRenderer> {
		return createLibassEngine({
			...engineOptions(this.opts),
			fetch: rendererFetch({
				resolve: async (path, kind) => (await this.resolveUrl(path, kind)).href,
				read: (href, signal) => this.fetch<ArrayBuffer>(href, {
					responseType: 'arrayBuffer',
					signal,
					...this.assetAuth(href),
				}),
				accept: (path, bytes) => {
					this.lastRead = {
						url: path,
						bytes,
					};

					this.whole.accept(path, bytes);
				},
			}),
		});
	}

	private assetAuth(href: string) {
		const base = this.player.baseUrl();

		if (!base || this.player.auth()?.mediaOrigins !== undefined)
			return {};

		const server = new URL(base, document.baseURI);
		const asset = new URL(href, server);

		return asset.origin === server.origin
			? {}
			: { auth: false } as const;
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

function rendererSeverity(code: RendererError['code'], severity: string) {
	if (code === 'libass:track/invalid')
		return 'warning';

	return severity === 'warning' || severity === 'info'
		? severity
		: 'error';
}
