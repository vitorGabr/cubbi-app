import { describe, expect, it } from 'bun:test';

import { inventoryEntryKeys } from '@/features/inventory-entries/hooks/inventory-entry.keys';
import { inventoryKeys } from '@/features/inventories/hooks/inventory.keys';

describe('query keys', () => {
  it('distingue lista raiz de filhos de uma entrada', () => {
    expect(inventoryEntryKeys.children('inventory-1', null)).not.toEqual(
      inventoryEntryKeys.children('inventory-1', 'entry-1'),
    );
  });

  it('mantém detalhes sob o escopo correto do inventário', () => {
    expect(inventoryKeys.detail('inventory-1')).toEqual(['inventories', 'detail', 'inventory-1']);
    expect(inventoryEntryKeys.detail('inventory-1', 'entry-1')).toEqual([
      'inventory-entries',
      'inventory-1',
      'detail',
      'entry-1',
    ]);
  });

  it('agrupa buscas por termo sob um prefixo invalidável de uma vez', () => {
    expect(inventoryEntryKeys.search('inventory-1', 'óculos')).toEqual([
      'inventory-entries',
      'inventory-1',
      'search',
      'óculos',
    ]);
    expect(inventoryEntryKeys.search('inventory-1', 'chave').slice(0, -1)).toEqual([
      ...inventoryEntryKeys.searches('inventory-1'),
    ]);
  });

  it('permite invalidar todos os caminhos afetados por mover ou renomear um container', () => {
    expect(inventoryEntryKeys.path('inventory-a', 'entry-a')).toEqual([
      'inventory-entries',
      'inventory-a',
      'path',
      'entry-a',
    ]);
    expect(inventoryEntryKeys.path('inventory-a', 'entry-b').slice(0, -1)).toEqual([
      ...inventoryEntryKeys.paths('inventory-a'),
    ]);
  });
});
