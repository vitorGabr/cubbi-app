import { describe, expect, it } from 'bun:test';

import { inventoryEntryFormSchema } from '@/features/inventory-entries/schemas/inventory-entry.schema';

describe('inventoryEntryFormSchema', () => {
  it('aceita os três tipos definidos pela API', () => {
    for (const kind of ['item', 'location', 'folder'] as const) {
      expect(
        inventoryEntryFormSchema.safeParse({
          title: 'Exemplo',
          description: '',
          kind,
          isContainer: kind !== 'item',
        }).success,
      ).toBeTrue();
    }
  });

  it('rejeita título vazio e descrição acima de 2.000 caracteres', () => {
    expect(
      inventoryEntryFormSchema.safeParse({
        title: ' ',
        description: '',
        kind: 'item',
        isContainer: false,
      }).success,
    ).toBeFalse();
    expect(
      inventoryEntryFormSchema.safeParse({
        title: 'Relogio',
        description: 'a'.repeat(2001),
        kind: 'item',
        isContainer: false,
      }).success,
    ).toBeFalse();
  });
});
