import type { TrackRenderer } from '@nomercy-entertainment/nomercy-libass';
import type { View } from './surface';
import { MaskCompositor, RendererError } from '@nomercy-entertainment/nomercy-libass';
import { SubtitleSurface } from './surface';
import { trackInput } from './track';

interface Hooks {
	view(): View;
	create(): Promise<TrackRenderer>;
	resolve(url: string): Promise<string | undefined>;
	files(): string[];
	baseUrl(): string | undefined;
	ready(url: string): void;
	failure(error: Error): void;
}

export class SubtitleSession {
	constructor(private readonly hooks: Hooks) {}

	engine?: TrackRenderer;
	loaded: string | null = null;
	private epoch = 0;
	private selection: { url: string; job: Promise<void> } | undefined;

	surface?: SubtitleSurface;
	private overlay?: MaskCompositor;
	private controller = new AbortController();
	private removeError?: () => void;
	private pending: Promise<TrackRenderer> | undefined;
	private stopped = false;
	private cancelInitial?: () => void;

	get active(): string | null {
		return this.selection?.url ?? this.loaded;
	}

	private stopClock(): void {
		this.hooks.view().container.removeAttribute('data-ass-active');
		this.cancelInitial?.();
		delete this.cancelInitial;
		this.surface?.dispose();
		delete this.surface;
	}

	private async create(): Promise<TrackRenderer> {
		const epoch = this.epoch;
		const engine = await this.hooks.create();

		if (this.stopped || epoch !== this.epoch) {
			await engine.close();
		} else {
			this.engine = engine;

			this.removeError = engine.on('error', (error) =>
				this.hooks.failure(error));
		}

		return engine;
	}

	select(url = '', force = false): Promise<void> {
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
		const signal = this.restart();

		await this.engine?.clearTrack();

		if (!url || signal.aborted) return;

		const styled = await this.isStyled(url);

		if (signal.aborted || !styled) return;

		const engine = await this.acquire();

		if (signal.aborted) return;

		const installed = await this.install(engine, url, signal);

		if (installed && !signal.aborted) {
			await this.start(engine, url, signal);
		}
	}

	private restart(): AbortSignal {
		this.loaded = null;
		this.controller.abort();
		this.controller = new AbortController();
		this.stopClock();
		this.overlay?.clear();

		return this.controller.signal;
	}

	private async isStyled(url: string): Promise<boolean> {
		const format = await this.hooks.resolve(url);

		return format === 'ass' || format === 'ssa';
	}

	private acquire(): Promise<TrackRenderer> {
		const epoch = this.epoch;

		this.pending ??= this.create().catch((error) => {
			if (epoch === this.epoch) {
				this.pending = undefined;
			}

			throw error;
		});

		return this.pending;
	}

	private async install(engine: TrackRenderer, url: string,
		signal: AbortSignal): Promise<boolean> {
		// ASS and SSA carry their own Fontsize and inline \fs overrides.
		// A missing font changes the glyphs, never the scale of the script.
		this.overlay ??= new MaskCompositor(this.hooks.view().container);
		engine.setFontScale(1);

		try {
			const input = trackInput(url, this.hooks.files(), this.hooks.baseUrl());

			await engine.loadTrack(input, signal);
		} catch (error) {
			if (!(error instanceof RendererError))
				throw error;

			return false;
		}

		return true;
	}

	private async start(engine: TrackRenderer, url: string, signal: AbortSignal): Promise<void> {
		if (!this.overlay) return;

		const view = this.hooks.view();

		this.surface = new SubtitleSurface(view, engine, this.overlay, this.hooks.failure);
		this.loaded = url;
		this.hooks.view().container.setAttribute('data-ass-active', '');
		this.hooks.ready(url);

		if (signal.aborted) return;

		// A protected stream may start as soon as the first paused mask is ready.
		const initial = this.surface.update(this.hooks.view().videoRect());

		if (!initial || signal.aborted) return;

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

	reset(): void {
		this.epoch++;
		this.loaded = null;
		this.selection = undefined;
		this.pending = undefined;
		this.controller.abort();
		this.stopClock();
		this.removeError?.();
		delete this.removeError;
		void this.engine?.close();
		delete this.engine;
		this.overlay?.dispose();
		delete this.overlay;
	}

	dispose(): void {
		if (this.stopped) return;

		this.stopped = true;
		this.reset();
	}
}
