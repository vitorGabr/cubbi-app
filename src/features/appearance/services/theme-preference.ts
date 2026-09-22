import { Uniwind } from 'uniwind';

import {
  readThemePreference,
  type ThemePreference,
  writeThemePreference,
} from '@/features/appearance/services/theme-preference-storage';
import { t } from '@/shared/i18n/translate';

export type { ThemePreference } from '@/features/appearance/services/theme-preference-storage';

export const THEME_PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark'];

export function themePreferenceLabel(preference: ThemePreference): string {
  return t(`settings:appearance.options.${preference}.title`);
}

type Listener = () => void;

let currentPreference: ThemePreference = 'system';
let initialized = false;
const listeners = new Set<Listener>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

/**
 * Loads the persisted preference and applies it to Uniwind. Safe to call more
 * than once; only the first call does any work.
 */
export function initializeThemePreference(): ThemePreference {
  if (initialized) {
    return currentPreference;
  }

  initialized = true;
  currentPreference = readThemePreference();
  Uniwind.setTheme(currentPreference);
  return currentPreference;
}

export function getThemePreference(): ThemePreference {
  return currentPreference;
}

export function setThemePreference(preference: ThemePreference): void {
  if (preference === currentPreference) {
    return;
  }

  currentPreference = preference;
  writeThemePreference(preference);
  Uniwind.setTheme(preference);
  notify();
}

export function subscribeToThemePreference(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
