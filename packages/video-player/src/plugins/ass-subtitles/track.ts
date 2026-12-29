import type { TrackInput } from '@nomercy-entertainment/nomercy-libass';
import type { VideoPlaylistItem } from '../../types';
import { buildResolvedUrl, joinPrefix } from '@nomercy-entertainment/nomercy-player-core';

export function fontFiles(item: VideoPlaylistItem | null | undefined,
	extra: readonly string[] = []): string[] {
	const files = new Set(item?.fonts?.map((font) => font.file));

	if (item && 'tracks' in item && Array.isArray(item.tracks)) {
		for (const track of item.tracks) {
			if ('kind' in track && track.kind === 'fonts' &&
				'file' in track && typeof track.file === 'string') {
				files.add(track.file);
			}
		}
	}

	extra.forEach((font) => files.add(font));

	return [...files];
}

// The player adds the base URL to an item's tracks on load, and never to its fonts.
export function withBase(file: string, baseUrl?: string) {
	return baseUrl && buildResolvedUrl(file, file).relative
		? joinPrefix(baseUrl, file)
		: file;
}

/** Where the server gives this track in time windows; nothing when it cannot. */
export function windowsUrl(item: VideoPlaylistItem | null | undefined, address: string,
	baseUrl?: string): string | undefined {
	const tracks = item && 'tracks' in item && Array.isArray(item.tracks)
		? item.tracks
		: [];

	for (const track of tracks) {
		if (!('file' in track) || !('windows' in track)) continue;

		const { file, windows } = track;

		if (typeof file !== 'string' || typeof windows !== 'string' || !windows) continue;

		if (withBase(file, baseUrl) === address)
			return withBase(windows, baseUrl);
	}
}

export function trackInput(url: string, files: string[], baseUrl?: string, header?: string) {
	const manifest = (file: string) => /\.json(?:[?#]|$)/iu.test(file);
	const addresses = files.map((file) => withBase(file, baseUrl));
	const manifestUrl = addresses.find(manifest);
	const urls = addresses.filter((file) => !manifest(file));

	return {
		id: url,
		source: header === undefined
			? {
					kind: 'url',
					url,
				}
			: {
					kind: 'header',
					header,
				},
		fonts: {
			urls,
			...(manifestUrl
				? { manifestUrl }
				: {}),
		},
	} as const satisfies TrackInput;
}
