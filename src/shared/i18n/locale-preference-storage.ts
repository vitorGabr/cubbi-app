import * as SecureStore from 'expo-secure-store';

import { isLocalePreference, type LocalePreference } from '@/shared/i18n/locale';

const LOCALE_PREFERENCE_KEY = 'onde-ta.locale-preference';

export function readLocalePreference(): LocalePreference {
  try {
    const value = SecureStore.getItem(LOCALE_PREFERENCE_KEY);

    return isLocalePreference(value) ? value : 'system';
  } catch {
    return 'system';
  }
}

export function writeLocalePreference(preference: LocalePreference): void {
  try {
    SecureStore.setItem(LOCALE_PREFERENCE_KEY, preference);
  } catch {}
}
