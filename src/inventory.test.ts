import { test, expect } from 'bun:test';
import { readItems, saveItem, searchItems } from './inventory';
function memory(value?: string) {
  return {
    getString: () => value,
    set: (_key: string, next: string) => {
      value = next;
    },
  };
}
const item = { id: 0, name: ' Chave ', location: 'Armário', borrowedBy: 'João' };
test('cadastro, busca por local e pessoa e devolução persistem', () => {
  const store = memory();
  const created = saveItem(store, item)[0];
  expect(created.name).toBe('Chave');
  expect(searchItems(readItems(store), 'armario')).toContainEqual(created);
  expect(searchItems(readItems(store), 'JOAO')).toEqual([created]);
  saveItem(store, { ...created, borrowedBy: '' });
  expect(searchItems(readItems(store), 'João')).toEqual([]);
  expect(readItems(store)).toHaveLength(4);
});
test('não sobrescreve registros ilegíveis ou com dados incompletos', () => {
  const store = memory('{"bad":true}');
  expect(() => saveItem(store, item)).toThrow();
  expect(store.getString()).toBe('{"bad":true}');
  expect(() => saveItem(memory(), { ...item, name: ' ' })).toThrow();
});
