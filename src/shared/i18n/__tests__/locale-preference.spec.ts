import { afterAll, beforeEach, describe, expect, it, mock } from 'bun:test';

import {
  getLocale,
  getLocalePreference,
  initializeLocalePreference,
  setLocalePreference,
  subscribeToLocale,
} from '@/shared/i18n/locale-preference';

describe('locale preference', () => {
  const writePreference = mock(() => undefined);

  afterAll(() => {
    initializeLocalePreference({
      readPreference: () => 'system',
      writePreference: () => undefined,
      deviceLocale: () => 'pt-BR',
    });
  });

  beforeEach(() => {
    writePreference.mockClear();
    initializeLocalePreference({
      readPreference: () => 'system',
      writePreference,
      deviceLocale: () => 'es',
    });
  });

  it('follows the device locale while the preference is system', () => {
    expect(getLocalePreference()).toBe('system');
    expect(getLocale()).toBe('es');
  });

  it('persists and applies an explicit locale', () => {
    const listener = mock(() => undefined);
    subscribeToLocale(listener);

    setLocalePreference('en');

    expect(getLocale()).toBe('en');
    expect(writePreference).toHaveBeenCalledWith('en');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('ignores setting the same preference twice', () => {
    setLocalePreference('system');

    expect(writePreference).not.toHaveBeenCalled();
  });
});
