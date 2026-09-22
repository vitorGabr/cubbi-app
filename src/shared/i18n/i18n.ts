import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { DEFAULT_LOCALE } from '@/shared/i18n/locale';
import { getLocale, subscribeToLocale } from '@/shared/i18n/locale-preference';
import { namespaces, resources } from '@/shared/i18n/locales';

export const i18n = createInstance();

void i18n.use(initReactI18next).init({
  resources,
  lng: getLocale(),
  fallbackLng: DEFAULT_LOCALE,
  ns: namespaces,
  defaultNS: 'common',
  initAsync: false,
  interpolation: { escapeValue: false },
  returnNull: false,
});

subscribeToLocale(() => {
  const locale = getLocale();

  if (i18n.language !== locale) {
    void i18n.changeLanguage(locale);
  }
});
