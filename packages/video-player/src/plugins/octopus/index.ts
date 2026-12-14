// Deprecated for one minor release. Both exports resolve to the same plugin class.
import type { AssSubtitlesOptions } from '../ass-subtitles';
import { AssSubtitlesPlugin } from '../ass-subtitles';

/** @deprecated Use `AssSubtitlesPlugin` from `plugins/ass-subtitles`. */
export const OctopusPlugin = AssSubtitlesPlugin;
/** @deprecated Use `AssSubtitlesPlugin` from `plugins/ass-subtitles`. */
export const octopusPlugin = AssSubtitlesPlugin;
/** @deprecated Use `AssSubtitlesOptions` from `plugins/ass-subtitles`. */
export type OctopusOptions = AssSubtitlesOptions;
