import { describe, expect, it } from 'bun:test';

import { getPaywallCopy } from '@/features/subscriptions/services/paywall-copy';

describe('texto da tela de plano', () => {
  it('fala das fotos antes de tudo quando abre pelo limite de fotos', () => {
    const copy = getPaywallCopy('photos', '100');

    expect(copy.title).toBe('Até 10 fotos por item');
    expect(copy.subtitle).toBe(
      'No plano gratuito cada item guarda 1 foto. Com o Premium são até 10, e você escolhe qual é a capa.',
    );
    expect(copy.benefits[0]).toBe('Até 10 fotos por item');
  });

  it('mantém a chamada de itens quando abre sem motivo e lista as fotos entre os benefícios', () => {
    const copy = getPaywallCopy(undefined, '100');

    expect(copy.title).toBe('Guarde tudo, sem limite');
    expect(copy.subtitle).toBe(
      'O plano gratuito vai até 100 itens. Com o Premium você cadastra quantos quiser.',
    );
    expect(copy.benefits).toEqual([
      'Itens ilimitados',
      'Ambientes ilimitados',
      'Até 10 fotos por item',
      'Cancele quando quiser',
    ]);
  });

  it('ignora um motivo que a tela não conhece', () => {
    expect(getPaywallCopy('outra-coisa', null)).toEqual(getPaywallCopy(undefined, null));
  });
});
