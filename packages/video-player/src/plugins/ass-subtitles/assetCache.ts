import type {
	FaceRecord,
	Lease,
	RendererStorage,
	StoredAsset,
	StoredEntry,
} from '@nomercy-entertainment/nomercy-libass';
import type { AssSubtitlesOptions } from './options';
import { DEFAULT_ASSET_CACHE_BYTES } from './option-values';

interface Retained {
	asset: StoredAsset;
	until: number;
}

function privateScope() {
	const values = new Uint32Array(4);

	return Array.from(crypto.getRandomValues(values));
}

export class AssetCache implements RendererStorage {
	private readonly files = new Map<string, Retained>();
	private readonly leases = new Map<string, Set<{ owner: string }>>();
	private readonly store: RendererStorage | undefined;
	private readonly capacity: number;
	private readonly lifetime: number | undefined;
	private readonly scope: string | number[] | undefined;
	private size = 0;
	private limit: number;

	constructor(options: AssSubtitlesOptions, authenticated: boolean, changed: boolean) {
		this.store = options.engine?.storage;
		// An unsigned public store historically uses the file address itself.
		const account = !changed && options.cacheAccount;

		this.scope = account || (authenticated || changed
			? privateScope()
			: undefined);

		this.lifetime = options.fontRetentionMs;
		this.capacity = options.engine?.governor?.maxFontBytes ?? DEFAULT_ASSET_CACHE_BYTES;
		this.limit = this.capacity;
	}

	retainFonts(previous: AssetCache) {
		if (this.lifetime === undefined) return;

		const now = Date.now();

		for (const [url, file] of previous.files) {
			if (file.asset.faces.length && file.until > now) {
				this.remember(url, file.asset, file.until);
			}
		}
	}

	private key(url: string) {
		return this.scope === undefined
			? url
			: JSON.stringify([this.scope, url]);
	}

	private remove(url: string, file: Retained) {
		this.files.delete(url);
		this.size -= file.asset.bytes.byteLength;
	}

	private trim() {
		const now = Date.now();

		for (const [url, file] of this.files) {
			if (this.leases.has(url)) continue;

			if (file.until <= now || this.size > this.limit) {
				this.remove(url, file);
			}
		}
	}

	pressure(limited: boolean): void {
		this.limit = limited
			? this.capacity / 2
			: this.capacity;

		this.trim();
	}

	private remember(url: string, asset: StoredAsset, until: number) {
		const old = this.files.get(url);

		if (old) {
			this.remove(url, old);
		}

		if (asset.bytes.byteLength > this.limit) return;

		this.files.set(url, { asset, until });
		this.size += asset.bytes.byteLength;
		this.trim();
	}

	async get(url: string): Promise<StoredAsset | null> {
		this.trim();
		const file = this.files.get(url);

		if (file) {
			this.files.delete(url);
			this.files.set(url, file);

			return file.asset;
		}

		const asset = await this.store?.get(this.key(url));

		if (!asset?.bytes.byteLength)
			return null;

		let until = Infinity;

		if (asset.faces.length && this.lifetime !== undefined) {
			const stamp = await this.store?.get(this.key(url) + ':time');
			const saved = Number(new TextDecoder().decode(stamp?.bytes));

			until = saved + this.lifetime;

			if (!stamp || !Number.isFinite(until) || until <= Date.now())
				return null;
		}

		this.remember(url, asset, until);

		return asset;
	}

	async put(url: string, bytes: Uint8Array, entry: StoredEntry): Promise<void> {
		const saved = Date.now();
		let until = Infinity;

		if (entry.faces.length && this.lifetime !== undefined) {
			until = saved + this.lifetime;
			const stamp = new TextEncoder().encode(String(saved));

			await this.store?.put(this.key(url) + ':time', stamp, { faces: [] });
		}

		await this.store?.put(this.key(url), bytes, entry);
		this.remember(url, { ...entry, bytes }, until);
	}

	private faces() {
		this.trim();

		return [...this.files.values()].flatMap((file) => file.asset.faces);
	}

	fonts(): string[] {
		const names = this.faces().flatMap((face) => face.names);

		return [...new Set(names)];
	}

	async clearFonts(): Promise<void> {
		for (const [url, file] of this.files) {
			if (!file.asset.faces.length) continue;

			// RendererStorage has no delete. Replace the bytes and remove the face index.
			await this.store?.put(this.key(url), new Uint8Array(), { faces: [] });
			this.remove(url, file);
		}
	}

	async findFont(name: string): Promise<readonly FaceRecord[]> {
		const key = name.trim().toLowerCase();

		return this.faces().filter((face) =>
			face.names.some((alias) => alias.toLowerCase() === key));
	}

	lease(url: string, owner: string): Lease {
		const active = this.leases.get(url) ?? new Set<{ owner: string }>();
		const token = { owner };
		const lease = this.store?.lease(this.key(url), owner);

		this.leases.set(url, active.add(token));

		return {
			release: () => {
				lease?.release();

				if (active.delete(token) && !active.size) {
					this.leases.delete(url);
					this.trim();
				}
			},
		};
	}

	async release(owner: string): Promise<void> {
		for (const [url, active] of this.leases) {
			for (const token of active) {
				if (token.owner === owner) {
					active.delete(token);
				}
			}

			if (!active.size) {
				this.leases.delete(url);
			}
		}

		this.trim();
		await this.store?.release(owner);
	}
}
