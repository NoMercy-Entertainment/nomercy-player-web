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

// The player adds the base URL to an item's tracks, not to its fonts. The engine compares the two.
function withBase(file: string, baseUrl?: string) {
	return baseUrl && buildResolvedUrl(file, file).relative
		? joinPrefix(baseUrl, file)
		: file;
}

export function trackInput(url: string, files: string[], baseUrl?: string) {
	const manifest = (file: string) => /\.json(?:[?#]|$)/iu.test(file);
	const addresses = files.map((file) => withBase(file, baseUrl));
	const manifestUrl = addresses.find(manifest);
	const urls = addresses.filter((file) => !manifest(file));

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
