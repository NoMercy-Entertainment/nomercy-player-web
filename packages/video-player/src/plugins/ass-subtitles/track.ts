import type { TrackInput } from '@nomercy-entertainment/nomercy-libass';
import type { VideoPlaylistItem } from '../../types';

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

export function trackInput(url: string, files: string[]) {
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
