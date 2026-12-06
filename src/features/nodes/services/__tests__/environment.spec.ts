import { describe, expect, it } from 'bun:test';

import {
  environmentArtOf,
  environmentIconOf,
  environmentTintOf,
  isEnvironment,
  itemCountLabel,
} from '@/features/nodes/services/environment';

describe('ambientes na v2', () => {
  it('trata node do topo como ambiente e filho como item', () => {
    expect(isEnvironment({ parentId: null })).toBeTrue();
    expect(isEnvironment({ parentId: 'abc' })).toBeFalse();
  });

  it('usa o ícone salvo em metadata e cai no padrão quando não há ícone válido', () => {
    expect(environmentIconOf({ metadata: { icon: 'cama' } })).toBe('cama');
    expect(environmentIconOf({ metadata: { icon: 'camera' } })).toBe('caixa-aberta');
    expect(environmentIconOf({ metadata: {} })).toBe('caixa-aberta');
  });

  it('deriva a cor pastel do ícone', () => {
    expect(environmentTintOf({ metadata: { icon: 'cama' } })).toBe('blue');
    expect(environmentTintOf({ metadata: {} })).toBe('sand');
  });

  it('escolhe a arte do ambiente pelo ícone salvo', () => {
    expect(environmentArtOf({ metadata: { icon: 'panela' } })).toBe('cozinha');
    expect(environmentArtOf({ metadata: {} })).toBe('gaveta');
    expect(environmentArtOf({ metadata: { icon: 'banheiro' } })).toBeNull();
  });

  it('pluraliza a contagem de itens', () => {
    expect(itemCountLabel(0)).toBe('Nenhum item');
    expect(itemCountLabel(1)).toBe('1 item');
    expect(itemCountLabel(12)).toBe('12 itens');
  });
});
