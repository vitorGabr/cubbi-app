export { i18n } from '@/shared/i18n/i18n';
export {
  APP_LOCALES,
  type AppLocale,
  DEFAULT_LOCALE,
  LOCALE_PREFERENCES,
  type LocalePreference,
} from '@/shared/i18n/locale';
export {
  getLocale,
  getLocalePreference,
  setLocalePreference,
  subscribeToLocale,
} from '@/shared/i18n/locale-preference';
export { initializeLocale } from '@/shared/i18n/locale-runtime';
export { t } from '@/shared/i18n/translate';
export { useLocale, useLocalePreference } from '@/shared/i18n/use-locale';
