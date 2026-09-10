import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export type ThemePreference = 'system' | 'light' | 'dark';

const THEME_PREFERENCE_KEY = 'onde-ta.theme-preference';
const VALID_PREFERENCES: readonly string[] = ['system', 'light', 'dark'];

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === 'string' && VALID_PREFERENCES.includes(value);
}

export function readThemePreference(): ThemePreference {
  try {
    const value =
      Platform.OS === 'web'
        ? globalThis.localStorage?.getItem(THEME_PREFERENCE_KEY)
        : SecureStore.getItem(THEME_PREFERENCE_KEY);

    return isThemePreference(value) ? value : 'system';
  } catch {
    return 'system';
  }
}

export function writeThemePreference(preference: ThemePreference): void {
  try {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.setItem(THEME_PREFERENCE_KEY, preference);
      return;
    }

    SecureStore.setItem(THEME_PREFERENCE_KEY, preference);
  } catch {}
}
