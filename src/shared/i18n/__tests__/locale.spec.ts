import { describe, expect, it } from 'bun:test';

import { matchAppLocale } from '@/shared/i18n/locale';

describe('matchAppLocale', () => {
  it('maps any portuguese variant to pt-BR', () => {
    expect(matchAppLocale(['pt-PT'])).toBe('pt-BR');
    expect(matchAppLocale(['pt'])).toBe('pt-BR');
  });

  it('picks the first supported language in order of preference', () => {
    expect(matchAppLocale(['fr-FR', 'es-MX', 'en-US'])).toBe('es');
    expect(matchAppLocale(['en-GB'])).toBe('en');
  });

  it('falls back to pt-BR when nothing is supported', () => {
    expect(matchAppLocale(['fr-FR', 'de-DE'])).toBe('pt-BR');
    expect(matchAppLocale([])).toBe('pt-BR');
  });
});
