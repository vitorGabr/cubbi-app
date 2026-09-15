import { describe, expect, it } from 'bun:test';

import {
  getPaywallCopy,
  getPaywallHeadline,
  getPaywallUsage,
} from '@/features/subscriptions/services/paywall-copy';
import type { Subscription } from '@/features/subscriptions/types/subscription.types';

function makeSubscription(nodes: number, limit: number): Subscription {
  return {
    plan: 'free',
    entitlementId: 'premium',
    status: 'inactive',
    productId: null,
    store: null,
    expiresAt: null,
    willRenew: false,
    syncedAt: null,
    limits: { nodes: limit, imagesPerNode: 1 },
    usage: { nodes },
  };
}

describe('texto da tela de plano', () => {
  it('fala das fotos antes de tudo quando abre pelo limite de fotos', () => {
    const copy = getPaywallCopy('photos', '100');

    expect(copy.title).toBe('Até 10 fotos por item');
    expect(copy.subtitle).toBe(
      'No plano gratuito cada item guarda 1 foto. Com o Premium são até 10, e você escolhe qual é a capa.',
    );
    expect(copy.benefits[0]).toBe('Várias fotos por item');
  });

  it('mantém a chamada de itens quando abre sem motivo e lista as fotos entre os benefícios', () => {
    const copy = getPaywallCopy(undefined, '100');

    expect(copy.title).toBe('Guarde quantos itens quiser');
    expect(copy.subtitle).toBe(
      'O plano gratuito vai até 100 itens. Com o Premium você cadastra quantos quiser.',
    );
    expect(copy.benefits).toEqual([
      'Itens ilimitados',
      'Ambientes ilimitados',
      'Várias fotos por item',
      'Cancele quando quiser',
    ]);
  });

  it('ignora um motivo que a tela não conhece', () => {
    expect(getPaywallCopy('outra-coisa', null)).toEqual(getPaywallCopy(undefined, null));
  });
});

describe('uso do plano gratuito', () => {
  it('lê o uso e o limite do servidor', () => {
    expect(getPaywallUsage(makeSubscription(72, 100))).toEqual({ used: 72, limit: 100 });
  });

  it('não mostra barra quando o limite é ilimitado ou o servidor ainda não respondeu', () => {
    expect(getPaywallUsage(makeSubscription(500, 0))).toBeNull();
    expect(getPaywallUsage(undefined)).toBeNull();
  });
});

describe('chamada do topo da tela', () => {
  const copy = getPaywallCopy(undefined, '100');

  it('anuncia o limite atingido com a contagem de itens', () => {
    const headline = getPaywallHeadline(copy, { used: 100, limit: 100 });

    expect(headline.tone).toBe('limit');
    expect(headline.badge).toBe('LIMITE ATINGIDO');
    expect(headline.title).toBe('Você já guardou\n100 itens no cubbi');
    expect(headline.subtitle).toBe(
      'É o limite do plano gratuito. Libere espaço ilimitado e continue cadastrando.',
    );
  });

  it('concorda o singular quando só cabia um item', () => {
    expect(getPaywallHeadline(copy, { used: 1, limit: 1 }).title).toBe(
      'Você já guardou\n1 item no cubbi',
    );
  });

  it('cai para o convite do plano gratuito quando ainda há espaço', () => {
    const headline = getPaywallHeadline(copy, { used: 72, limit: 100 });

    expect(headline.tone).toBe('accent');
    expect(headline.badge).toBe('PLANO GRATUITO');
    expect(headline.title).toBe(copy.title);
    expect(headline.subtitle).toBe(copy.subtitle);
  });

  it('usa o mesmo convite quando não há uso para mostrar', () => {
    expect(getPaywallHeadline(copy, null)).toEqual(
      getPaywallHeadline(copy, { used: 0, limit: 100 }),
    );
  });
});
