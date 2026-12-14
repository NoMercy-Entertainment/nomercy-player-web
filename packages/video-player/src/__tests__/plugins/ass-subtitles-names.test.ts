import type { AssSubtitlesEvents, AssSubtitlesOptions } from '../../plugins/ass-subtitles';
import { describe, expect, it } from 'vitest';
import * as barrel from '../../plugins';
import { AssSubtitlesPlugin, assSubtitlesPlugin } from '../../plugins/ass-subtitles';
import { LibassPlugin } from '../../plugins/libass';
import { OctopusPlugin, octopusPlugin } from '../../plugins/octopus';

describe('ass-subtitles plugin names', () => {
  it('exposes the plugin under the id ass-subtitles', () => {
    expect(AssSubtitlesPlugin.id).toBe('ass-subtitles');
  });

  it('exports the lowercase factory as the same class', () => {
    expect(assSubtitlesPlugin).toBe(AssSubtitlesPlugin);
  });

  it('types its options and events', () => {
    const options: AssSubtitlesOptions = { fallbackFont: 'sans' };
    const ready: AssSubtitlesEvents['renderer:ready'] = { url: 'a.ass' };

    expect(options.fallbackFont).toBe('sans');
    expect(ready.url).toBe('a.ass');
  });

  it('keeps libass and octopus as deprecated aliases of the same class', () => {
    expect(LibassPlugin).toBe(AssSubtitlesPlugin);
    expect(OctopusPlugin).toBe(AssSubtitlesPlugin);
    expect(octopusPlugin).toBe(AssSubtitlesPlugin);
  });

  it('exports the plugin from the plugins barrel under every name', () => {
    expect(barrel.AssSubtitlesPlugin).toBe(AssSubtitlesPlugin);
    expect(barrel.assSubtitlesPlugin).toBe(AssSubtitlesPlugin);
    expect(barrel.LibassPlugin).toBe(AssSubtitlesPlugin);
  });
});
