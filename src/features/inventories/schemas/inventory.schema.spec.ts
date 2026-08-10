import { describe, expect, it } from 'bun:test';

import { inventoryFormSchema } from '@/features/inventories/schemas/inventory.schema';

describe('inventoryFormSchema', () => {
  it('remove espaços do nome e aceita descrição vazia', () => {
    const result = inventoryFormSchema.parse({ name: '  Minha casa  ', description: '' });

    expect(result).toEqual({ name: 'Minha casa', description: '' });
  });

  it('rejeita nome vazio e descrição acima do limite da API', () => {
    expect(inventoryFormSchema.safeParse({ name: ' ', description: '' }).success).toBeFalse();
    expect(
      inventoryFormSchema.safeParse({ name: 'Casa', description: 'a'.repeat(501) }).success,
    ).toBeFalse();
  });
});
