import { describe, expect, it } from 'bun:test';

import { collectInventoryTreeEntries } from './inventory-entry-tree';
import type { InventoryEntry } from '../types/inventory-entry.types';

function entry(
  id: string,
  parentId: string | null,
  isContainer: boolean,
): InventoryEntry {
  return {
    id,
    inventoryId: 'inventory-a',
    parentId,
    kind: isContainer ? 'location' : 'item',
    title: id,
    description: null,
    isContainer,
    metadata: {},
    thumbnailUrl: null,
    createdAt: '2026-08-09T12:00:00.000Z',
    updatedAt: '2026-08-09T12:00:00.000Z',
  };
}

describe('collectInventoryTreeEntries', () => {
  it('percorre todos os níveis da hierarquia', async () => {
    const levels = new Map<string, InventoryEntry[]>([
      ['root', [entry('quarto', null, true), entry('chave', null, false)]],
      ['quarto', [entry('gaveta', 'quarto', true)]],
      ['gaveta', [entry('relogio', 'gaveta', false)]],
    ]);

    const result = await collectInventoryTreeEntries(async (parentId) =>
      Promise.resolve(levels.get(parentId ?? 'root') ?? []),
    );

    expect(result.map(({ id }) => id)).toEqual(['quarto', 'chave', 'gaveta', 'relogio']);
  });

  it('ignora entradas repetidas e não repete a leitura de um container', async () => {
    const quarto = entry('quarto', null, true);
    const calls: (string | null)[] = [];
    const result = await collectInventoryTreeEntries(async (parentId) => {
      calls.push(parentId);
      return parentId === null ? [quarto, quarto] : [quarto];
    });

    expect(result.map(({ id }) => id)).toEqual(['quarto']);
    expect(calls).toEqual([null, 'quarto']);
  });
});
