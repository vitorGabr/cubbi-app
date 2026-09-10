import { useSyncExternalStore } from 'react';

import {
  getThemePreference,
  setThemePreference,
  subscribeToThemePreference,
  type ThemePreference,
} from '@/features/appearance/services/theme-preference';

export function useThemePreference(): [ThemePreference, (preference: ThemePreference) => void] {
  const preference = useSyncExternalStore(
    subscribeToThemePreference,
    getThemePreference,
    getThemePreference,
  );

  return [preference, setThemePreference];
}
