import type { AssSubtitlesEvents, AssSubtitlesOptions } from '../../plugins/ass-subtitles';
import { describe, expect, it } from 'vitest';
import * as barrel from '../../plugins';
import { AssSubtitlesPlugin, assSubtitlesPlugin } from '../../plugins/ass-subtitles';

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

  it('carries no libass or octopus alias names', () => {
    for (const name of ['LibassPlugin', 'OctopusPlugin', 'octopusPlugin']) {
      expect(barrel, name).not.toHaveProperty(name);
    }
  });

  it('exports the plugin from the plugins barrel under both names', () => {
    expect(barrel.AssSubtitlesPlugin).toBe(AssSubtitlesPlugin);
    expect(barrel.assSubtitlesPlugin).toBe(AssSubtitlesPlugin);
  });
});
