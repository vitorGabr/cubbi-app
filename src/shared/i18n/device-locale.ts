import { getLocales } from 'expo-localization';

import { type AppLocale, matchAppLocale } from '@/shared/i18n/locale';

export function getDeviceLanguageTags(): string[] {
  try {
    return getLocales().map((locale) => locale.languageTag);
  } catch {
    return [];
  }
}

export function getDeviceLocale(): AppLocale {
  return matchAppLocale(getDeviceLanguageTags());
}
