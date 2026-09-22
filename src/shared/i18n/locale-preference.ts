import { type AppLocale, DEFAULT_LOCALE, type LocalePreference } from '@/shared/i18n/locale';

type Listener = () => void;

export type LocaleRuntime = {
  readPreference: () => LocalePreference;
  writePreference: (preference: LocalePreference) => void;
  deviceLocale: () => AppLocale;
};

const noopRuntime: LocaleRuntime = {
  readPreference: () => 'system',
  writePreference: () => undefined,
  deviceLocale: () => DEFAULT_LOCALE,
};

let runtime: LocaleRuntime = noopRuntime;
let currentPreference: LocalePreference = 'system';
let currentLocale: AppLocale = DEFAULT_LOCALE;
const listeners = new Set<Listener>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

function resolve(preference: LocalePreference): AppLocale {
  return preference === 'system' ? runtime.deviceLocale() : preference;
}

export function initializeLocalePreference(nextRuntime: LocaleRuntime): AppLocale {
  runtime = nextRuntime;
  currentPreference = runtime.readPreference();
  currentLocale = resolve(currentPreference);
  notify();
  return currentLocale;
}

export function getLocalePreference(): LocalePreference {
  return currentPreference;
}

export function getLocale(): AppLocale {
  return currentLocale;
}

export function setLocalePreference(preference: LocalePreference): void {
  if (preference === currentPreference) {
    return;
  }

  currentPreference = preference;
  currentLocale = resolve(preference);
  runtime.writePreference(preference);
  notify();
}

export function subscribeToLocale(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
