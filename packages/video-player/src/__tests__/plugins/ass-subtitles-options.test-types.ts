// Checked by `yarn typecheck` only: a property that comes back fails the compile.
import type { AssSubtitlesOptions } from '../../plugins/ass-subtitles';
import { expectTypeOf } from 'vitest';

type EngineOptions = NonNullable<AssSubtitlesOptions['engine']>;

// The plugin supplies its own fetch, and it never feeds ahead rendering a next frame time.
expectTypeOf<EngineOptions>().not.toHaveProperty('fetch');
expectTypeOf<EngineOptions>().not.toHaveProperty('aheadRendering');
