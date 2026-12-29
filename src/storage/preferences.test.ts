import { expect, test } from 'bun:test';

import { copyLegacyPreferences, createPreferences } from './preferences';

function memoryStore() {
  const data = new Map<string, string>();
  return {
    contains: (key: string) => data.has(key),
    getString: (key: string) => data.get(key),
    set: (key: string, value: string) => data.set(key, value),
  };
}

test('copies only public preferences and preserves subsequent changes on retry', () => {
  const store = memoryStore();
  const source = new Map([
    ['onde-ta.theme-preference', 'dark'],
    ['onde-ta.locale-preference', 'es'],
    ['onde-ta.welcome-seen', 'true'],
    ['session', 'secret'],
  ]);
  const read = (key: string) => source.get(key);
  copyLegacyPreferences(read, store);
  const preferences = createPreferences(store);
  expect(preferences.theme).toBe('dark');
  expect(preferences.locale).toBe('es');
  expect(store.getString('onde-ta.welcome-seen')).toBe('true');
  expect(store.contains('session')).toBe(false);
  preferences.locale = 'pt-BR';
  preferences.theme = 'light';
  copyLegacyPreferences(read, store);
  expect(createPreferences(store).locale).toBe('pt-BR');
  expect(createPreferences(store).theme).toBe('light');
  expect(read('onde-ta.theme-preference')).toBe('dark');
});

test('ignores unsupported values without writing defaults', () => {
  const store = memoryStore();
  copyLegacyPreferences(() => 'unknown', store);
  expect(createPreferences(store).theme).toBe('system');
  expect(createPreferences(store).locale).toBe('system');
  expect(store.contains('onde-ta.theme-preference')).toBe(false);
});

const read = (key: string) => (key === 'onde-ta.theme-preference' ? 'light' : 'en');

test('detects failed writes and can retry after interruption', () => {
  const store = memoryStore();

  const failing = {
    ...store,
    set(key: string, value: string) {
      if (value !== 'en') store.set(key, value);
    },
  };
  expect(() => copyLegacyPreferences(read, failing)).toThrow('onde-ta.locale-preference');
  expect(createPreferences(store).theme).toBe('light');
  copyLegacyPreferences(read, store);
  expect(createPreferences(store).locale).toBe('en');
});
