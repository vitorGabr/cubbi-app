import { describe, expect, it } from 'bun:test';

import {
  itemWizardSchema,
  nodeCreateFormSchema,
  nodeFormSchema,
  nodeLocationStepSchema,
  nodeNameStepSchema,
} from '@/features/nodes/schemas/node.schema';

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

describe('etapas do cadastro de item', () => {
  it('valida o nome antes de liberar a etapa da foto', () => {
    expect(nodeNameStepSchema.safeParse({ title: '  ' }).success).toBeFalse();
    expect(nodeNameStepSchema.parse({ title: '  Passaporte  ' })).toEqual({
      title: 'Passaporte',
    });
  });

  it('aceita local sem descrição e sem espaço escolhido', () => {
    expect(nodeLocationStepSchema.parse({ description: '', parentId: '' })).toEqual({
      description: '',
      parentId: '',
    });
    expect(
      nodeLocationStepSchema.parse({ description: '  Atrás das toalhas  ', parentId: 'space-1' }),
    ).toEqual({ description: 'Atrás das toalhas', parentId: 'space-1' });
  });

  it('mantém as três etapas sob um único contrato de formulário', () => {
    expect(
      nodeCreateFormSchema.parse({
        identification: { title: 'Chave reserva' },
        photo: { image: null },
        location: { description: '', parentId: 'room-1' },
      }),
    ).toEqual({
      identification: { title: 'Chave reserva' },
      photo: { image: null },
      location: { description: '', parentId: 'room-1' },
    });
  });
});

describe('itemWizardSchema', () => {
  it('valida as quatro etapas do cadastro em um único contrato', () => {
    expect(
      itemWizardSchema.parse({
        visual: { icon: 'chave', photo: null },
        name: { title: '  Chaves de casa ' },
        location: { parentId: 'room-1' },
        note: { description: ' gaveta de cima ' },
      }),
    ).toEqual({
      visual: { icon: 'chave', photo: null },
      name: { title: 'Chaves de casa' },
      location: { parentId: 'room-1' },
      note: { description: 'gaveta de cima' },
    });
  });

  it('exige ambiente, nome e um ícone conhecido', () => {
    const base = {
      visual: { icon: 'chave', photo: null },
      name: { title: 'Chaves' },
      location: { parentId: 'room-1' },
      note: { description: '' },
    };
    expect(itemWizardSchema.safeParse({ ...base, location: { parentId: '' } }).success).toBeFalse();
    expect(itemWizardSchema.safeParse({ ...base, name: { title: '  ' } }).success).toBeFalse();
    expect(
      itemWizardSchema.safeParse({ ...base, visual: { icon: 'inexistente', photo: null } }).success,
    ).toBeFalse();
  });
});
