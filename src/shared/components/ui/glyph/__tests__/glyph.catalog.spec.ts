import { describe, expect, it } from 'bun:test';

import { ENVIRONMENT_ARTS } from '@/shared/components/ui/art/art.catalog';
import {
  DEFAULT_ENVIRONMENT_ICON,
  ENVIRONMENT_ICONS,
  GLYPH_NAMES,
  GLYPH_TINTS,
  TINTS,
  environmentArtFor,
  environmentIconFor,
  isGlyphName,
} from '@/shared/components/ui/glyph/glyph.catalog';

describe('glyph catalog', () => {
  it('recognizes only known glyph keys', () => {
    expect(isGlyphName('chave')).toBe(true);
    expect(isGlyphName('key')).toBe(false);
    expect(isGlyphName(undefined)).toBe(false);
  });

  it('gives every glyph a known tint', () => {
    for (const name of GLYPH_NAMES) {
      expect(TINTS).toContain(GLYPH_TINTS[name]);
    }
  });

  it('falls back to the default environment icon', () => {
    expect(environmentIconFor(undefined)).toBe(DEFAULT_ENVIRONMENT_ICON);
    expect(environmentIconFor('camera')).toBe(DEFAULT_ENVIRONMENT_ICON);
    expect(environmentIconFor('cama')).toBe('cama');
  });

  it('does not repeat environment icons', () => {
    const names = ENVIRONMENT_ICONS.map((entry) => entry.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('points environments to existing ambient art', () => {
    expect(environmentArtFor('cama')).toBe('quarto');
    expect(environmentArtFor('banheiro')).toBeNull();
    for (const entry of ENVIRONMENT_ICONS) {
      if (entry.art) {
        expect(ENVIRONMENT_ARTS).toContain(entry.art);
      }
    }
  });
});
