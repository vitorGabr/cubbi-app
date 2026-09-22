import { afterAll, describe, expect, it } from 'bun:test';

import { initializeLocalePreference, setLocalePreference } from '@/shared/i18n/locale-preference';
import { t } from '@/shared/i18n/translate';

describe('t', () => {
  afterAll(() => {
    initializeLocalePreference({
      readPreference: () => 'system',
      writePreference: () => undefined,
      deviceLocale: () => 'pt-BR',
    });
  });

  it('translates from the default namespace in pt-BR', () => {
    expect(t('language.title')).toBe('Idioma');
  });

  it('follows the locale preference', () => {
    setLocalePreference('es');
    expect(t('common:cancel')).toBe('Cancelar');
    setLocalePreference('en');
    expect(t('common:cancel')).toBe('Cancel');
  });
});
