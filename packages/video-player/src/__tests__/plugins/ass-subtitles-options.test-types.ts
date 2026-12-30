// Checked by `yarn typecheck` only: a property that comes back fails the compile.
import type {
	AssSubtitlesOptions,
	AssSubtitlesPlugin,
} from '@nomercy-entertainment/nomercy-video-player/plugins/ass-subtitles';
import { expectTypeOf } from 'vitest';

type EngineOptions = NonNullable<AssSubtitlesOptions['engine']>;

// The plugin supplies its own fetch and coordinates preparation with the picture clock.
expectTypeOf<EngineOptions>().not.toHaveProperty('fetch');
expectTypeOf<EngineOptions>().not.toHaveProperty('aheadRendering');
expectTypeOf<AssSubtitlesOptions>().toHaveProperty('aheadRendering');
expectTypeOf<AssSubtitlesPlugin>().toHaveProperty('cachedFonts');
expectTypeOf<AssSubtitlesPlugin>().toHaveProperty('clearCachedFonts');
expectTypeOf<AssSubtitlesPlugin>().toHaveProperty('targetFps');
