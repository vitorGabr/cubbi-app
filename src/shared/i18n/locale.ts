export const APP_LOCALES = ['pt-BR', 'en', 'es'] as const;

export type AppLocale = (typeof APP_LOCALES)[number];

export type LocalePreference = 'system' | AppLocale;

export const LOCALE_PREFERENCES: readonly LocalePreference[] = ['system', ...APP_LOCALES];

export const DEFAULT_LOCALE: AppLocale = 'pt-BR';

export function isAppLocale(value: unknown): value is AppLocale {
  return typeof value === 'string' && (APP_LOCALES as readonly string[]).includes(value);
}

export function isLocalePreference(value: unknown): value is LocalePreference {
  return value === 'system' || isAppLocale(value);
}

export function matchAppLocale(languageTags: readonly string[]): AppLocale {
  for (const tag of languageTags) {
    const language = tag.toLowerCase().split(/[-_]/)[0];

    if (language === 'pt') {
      return 'pt-BR';
    }
    if (language === 'en') {
      return 'en';
    }
    if (language === 'es') {
      return 'es';
    }
  }

  return DEFAULT_LOCALE;
}
