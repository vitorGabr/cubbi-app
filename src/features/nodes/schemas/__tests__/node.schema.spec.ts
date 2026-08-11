import { describe, expect, it } from 'bun:test';

import { nodeFormSchema } from '@/features/nodes/schemas/node.schema';

describe('nodeFormSchema', () => {
  it('remove espaços do título e aceita descrição vazia', () => {
    expect(nodeFormSchema.parse({ title: '  Óculos de sol  ', description: '' })).toEqual({
      title: 'Óculos de sol',
      description: '',
    });
  });

  it('rejeita título vazio e descrição acima do limite da API', () => {
    expect(nodeFormSchema.safeParse({ title: ' ', description: '' }).success).toBeFalse();
    expect(
      nodeFormSchema.safeParse({ title: 'Relógio', description: 'a'.repeat(2001) }).success,
    ).toBeFalse();
  });
});
