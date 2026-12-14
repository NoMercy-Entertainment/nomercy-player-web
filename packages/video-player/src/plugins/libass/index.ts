// Deprecated for one minor release. Every name resolves to the AssSubtitlesPlugin class.
import type { VideoPlaylistItem } from '../../types';
import type { AssSubtitlesOptions } from '../ass-subtitles';
import { AssSubtitlesPlugin } from '../ass-subtitles';

/** @deprecated Use `AssSubtitlesPlugin` from `plugins/ass-subtitles`. */
export const LibassPlugin = AssSubtitlesPlugin;
/** @deprecated Use `AssSubtitlesPlugin` from `plugins/ass-subtitles`. */
export type LibassPlugin<T extends VideoPlaylistItem = VideoPlaylistItem> = AssSubtitlesPlugin<T>;
/** @deprecated Use `AssSubtitlesOptions` from `plugins/ass-subtitles`. */
export type LibassOptions = AssSubtitlesOptions;
