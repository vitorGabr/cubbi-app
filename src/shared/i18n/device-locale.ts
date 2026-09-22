import { getLocales } from 'expo-localization';

import { type AppLocale, DEFAULT_LOCALE, matchAppLocale } from '@/shared/i18n/locale';

export function getDeviceLocale(): AppLocale {
  try {
    return matchAppLocale(getLocales().map((locale) => locale.languageTag));
  } catch {
    return DEFAULT_LOCALE;
  }
}
