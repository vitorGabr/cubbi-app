import { describe, expect, it } from 'bun:test';

import { inventoryFormSchema } from '@/features/inventories/schemas/inventory.schema';

describe('inventoryFormSchema', () => {
  it('remove espaços do título e aceita descrição vazia', () => {
    const result = inventoryFormSchema.parse({ title: '  Minha casa  ', description: '' });

    expect(result).toEqual({ title: 'Minha casa', description: '' });
  });

  it('rejeita título vazio e descrição acima do limite da API', () => {
    expect(inventoryFormSchema.safeParse({ title: ' ', description: '' }).success).toBeFalse();
    expect(
      inventoryFormSchema.safeParse({ title: 'Casa', description: 'a'.repeat(2001) }).success,
    ).toBeFalse();
  });
});
