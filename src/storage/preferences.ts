type Store = {
  contains(key: string): boolean;
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
};

const themeKey = 'onde-ta.theme-preference';
const localeKey = 'onde-ta.locale-preference';
const themes = ['system', 'light', 'dark'] as const;
const locales = ['system', 'pt-BR', 'en', 'es'] as const;

export function createPreferences(store: Store) {
  return {
    get theme() {
      const value = store.getString(themeKey);
      return themes.find((item) => item === value) ?? 'system';
    },
    set theme(value: (typeof themes)[number]) {
      store.set(themeKey, value);
    },
    get locale() {
      const value = store.getString(localeKey);
      return locales.find((item) => item === value) ?? 'system';
    },
    set locale(value: (typeof locales)[number]) {
      store.set(localeKey, value);
    },
  };
}

export function copyLegacyPreferences(
  readLegacy: (key: string) => string | null | undefined,
  store: Store,
) {
  const allowed: Record<string, readonly string[]> = {
    [themeKey]: themes,
    [localeKey]: locales,
    'onde-ta.welcome-seen': ['true'],
  };
  for (const [key, validValues] of Object.entries(allowed)) {
    if (store.contains(key)) continue;
    const value = readLegacy(key);
    if (value == null || !validValues.includes(value)) continue;
    store.set(key, value);
    if (store.getString(key) !== value) {
      throw new Error(`Falha ao verificar a cópia de ${key}`);
    }
  }
}
