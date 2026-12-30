import { expect, it } from 'vitest';
import { toQualityLevel } from '../adapters/video-backend/hls-variants';
import { audioTrackLabel, languageDisplayName } from '../plugins/desktop-ui/data/language-names';
import { qualityLabel } from '../plugins/desktop-ui/helpers/menus';

// quality/label-fallback
it('shows the bitrate when a stream has no dimensions or name', () => {
  const level = toQualityLevel({ bitrate: 2500000 }, 0);

  expect(qualityLabel(level)).toMatch(/^(?:2[.,]50*\s*M|2[,. ]?500\s*k)b(?:ps|it\/s)$/i);
});

// tracks/invalid-language
it('keeps the original audio tag when the language is unknown', () => {
  const track = {
    id: 'alternate',
    label: '',
    language: 'en_!bad',
  };

  expect(languageDisplayName(track.language, 'en')).toBeNull();
  expect(audioTrackLabel(track, 0, 'en')).toBe('en_!bad');
  expect(track.language).toBe('en_!bad');
});
