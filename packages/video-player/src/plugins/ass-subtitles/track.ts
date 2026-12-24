import type { TrackInput } from '@nomercy-entertainment/nomercy-libass';
import type { VideoPlaylistItem } from '../../types';

export function fontFiles(item: VideoPlaylistItem | null | undefined,
	extra: readonly string[] = []): string[] {
	const files: string[] = [];

	item?.fonts?.forEach((font) => files.push(font.file));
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

	extra.forEach((font) => unique.add(font));

	return [...unique];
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
