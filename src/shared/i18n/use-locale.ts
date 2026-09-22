import { useSyncExternalStore } from 'react';

import type { AppLocale, LocalePreference } from '@/shared/i18n/locale';
import {
  getLocale,
  getLocalePreference,
  setLocalePreference,
  subscribeToLocale,
} from '@/shared/i18n/locale-preference';

export function useLocale(): AppLocale {
  return useSyncExternalStore(subscribeToLocale, getLocale, getLocale);
}

export function useLocalePreference(): [LocalePreference, (preference: LocalePreference) => void] {
  const preference = useSyncExternalStore(
    subscribeToLocale,
    getLocalePreference,
    getLocalePreference,
  );

  return [preference, setLocalePreference];
}
