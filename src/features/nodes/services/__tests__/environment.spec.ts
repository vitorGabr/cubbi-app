import { describe, expect, it } from 'bun:test';

import {
  environmentIconOf,
  environmentRoomArtOf,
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

  it('associa a ilustração do cômodo ao ícone do ambiente', () => {
    expect(environmentRoomArtOf({ metadata: { icon: 'cama' } })).toBe('quarto');
    expect(environmentRoomArtOf({ metadata: { icon: 'carro' } })).toBe('garagem');
    expect(environmentRoomArtOf({ metadata: {} })).toBe('gaveta');
  });

  it('não tem ilustração de cômodo para banheiro e mala', () => {
    expect(environmentRoomArtOf({ metadata: { icon: 'banheiro' } })).toBeNull();
    expect(environmentRoomArtOf({ metadata: { icon: 'mala-de-viagem' } })).toBeNull();
  });

  it('pluraliza a contagem de itens', () => {
    expect(itemCountLabel(0)).toBe('Nenhum item');
    expect(itemCountLabel(1)).toBe('1 item');
    expect(itemCountLabel(12)).toBe('12 itens');
  });
});
