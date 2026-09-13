import { describe, expect, it } from 'bun:test';
import * as v from 'valibot';

import {
  itemWizardSchema,
  nodeCreateFormSchema,
  nodeFormSchema,
  nodeLocationStepSchema,
  nodeNameStepSchema,
} from '@/features/nodes/schemas/node.schema';

describe('nodeFormSchema', () => {
  it('remove espaços do título e aceita descrição vazia', () => {
    expect(v.parse(nodeFormSchema, { title: '  Óculos de sol  ', description: '' })).toEqual({
      title: 'Óculos de sol',
      description: '',
    });
  });

  it('rejeita título vazio e descrição acima do limite da API', () => {
    expect(v.safeParse(nodeFormSchema, { title: ' ', description: '' }).success).toBeFalse();
    expect(
      v.safeParse(nodeFormSchema, { title: 'Relógio', description: 'a'.repeat(2001) }).success,
    ).toBeFalse();
  });
});

describe('etapas do cadastro de item', () => {
  it('valida o nome antes de liberar a etapa da foto', () => {
    expect(v.safeParse(nodeNameStepSchema, { title: '  ' }).success).toBeFalse();
    expect(v.parse(nodeNameStepSchema, { title: '  Passaporte  ' })).toEqual({
      title: 'Passaporte',
    });
  });

  it('aceita local sem descrição e sem espaço escolhido', () => {
    expect(v.parse(nodeLocationStepSchema, { description: '', parentId: '' })).toEqual({
      description: '',
      parentId: '',
    });
    expect(
      v.parse(nodeLocationStepSchema, {
        description: '  Atrás das toalhas  ',
        parentId: 'space-1',
      }),
    ).toEqual({ description: 'Atrás das toalhas', parentId: 'space-1' });
  });

  it('mantém as três etapas sob um único contrato de formulário', () => {
    expect(
      v.parse(nodeCreateFormSchema, {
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
      v.parse(itemWizardSchema, {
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
    expect(
      v.safeParse(itemWizardSchema, { ...base, location: { parentId: '' } }).success,
    ).toBeFalse();
    expect(v.safeParse(itemWizardSchema, { ...base, name: { title: '  ' } }).success).toBeFalse();
    expect(
      v.safeParse(itemWizardSchema, { ...base, visual: { icon: 'inexistente', photo: null } })
        .success,
    ).toBeFalse();
  });
});
