import { describe, expect, it } from 'bun:test';
import * as v from 'valibot';

import {
  itemFormSchema,
  itemNameStepSchema,
  itemNoteStepSchema,
  itemWizardSchema,
} from '@/features/nodes/schemas/node.schema';

describe('itemFormSchema', () => {
  it('remove espaços do título e aceita descrição vazia', () => {
    expect(
      v.parse(itemFormSchema, { title: '  Óculos de sol  ', parentId: 'space-1', description: '' }),
    ).toEqual({ title: 'Óculos de sol', parentId: 'space-1', description: '' });
  });

  it('rejeita título vazio, ambiente vazio e descrição acima do limite da API', () => {
    const valid = { title: 'Relógio', parentId: 'space-1', description: '' };

    expect(v.safeParse(itemFormSchema, { ...valid, title: ' ' }).success).toBeFalse();
    expect(v.safeParse(itemFormSchema, { ...valid, parentId: '' }).success).toBeFalse();
    expect(
      v.safeParse(itemFormSchema, { ...valid, description: 'a'.repeat(2001) }).success,
    ).toBeFalse();
  });
});

describe('etapas do cadastro de item', () => {
  it('valida o nome antes de liberar a próxima etapa', () => {
    expect(v.safeParse(itemNameStepSchema, { title: '  ' }).success).toBeFalse();
    expect(v.parse(itemNameStepSchema, { title: '  Passaporte  ' })).toEqual({
      title: 'Passaporte',
    });
  });

  it('aceita observação vazia e remove espaços das pontas', () => {
    expect(v.parse(itemNoteStepSchema, { description: '' })).toEqual({ description: '' });
    expect(v.parse(itemNoteStepSchema, { description: '  Atrás das toalhas  ' })).toEqual({
      description: 'Atrás das toalhas',
    });
  });
});

describe('itemWizardSchema', () => {
  it('valida as quatro etapas do cadastro em um único contrato', () => {
    expect(
      v.parse(itemWizardSchema, {
        visual: { icon: 'chave' },
        name: { title: '  Chaves de casa ' },
        location: { parentId: 'room-1' },
        note: { description: ' gaveta de cima ' },
      }),
    ).toEqual({
      visual: { icon: 'chave' },
      name: { title: 'Chaves de casa' },
      location: { parentId: 'room-1' },
      note: { description: 'gaveta de cima' },
    });
  });

  it('exige ambiente, nome e um ícone conhecido', () => {
    const base = {
      visual: { icon: 'chave' },
      name: { title: 'Chaves' },
      location: { parentId: 'room-1' },
      note: { description: '' },
    };
    expect(
      v.safeParse(itemWizardSchema, { ...base, location: { parentId: '' } }).success,
    ).toBeFalse();
    expect(v.safeParse(itemWizardSchema, { ...base, name: { title: '  ' } }).success).toBeFalse();
    expect(
      v.safeParse(itemWizardSchema, { ...base, visual: { icon: 'inexistente' } }).success,
    ).toBeFalse();
  });
});
