import { describe, expect, it } from 'bun:test';

import type {
  RevenueCatEntitlement,
  RevenueCatPackage,
} from '@/features/subscriptions/services/revenuecat';
import {
  formatBillingDay,
  formatBillingLine,
  formatPackagePrice,
  formatUsageLimit,
  getPlanName,
  getStoreName,
  getUsageMeters,
  isAppleStore,
  resolveEntitlement,
} from '@/features/subscriptions/services/subscription-summary';
import type { Subscription } from '@/features/subscriptions/types/subscription.types';

function makeEntitlement(overrides: Partial<RevenueCatEntitlement> = {}): RevenueCatEntitlement {
  return {
    productIdentifier: 'premium_monthly',
    expirationDate: '2026-08-21T00:00:00.000Z',
    willRenew: true,
    store: 'APP_STORE',
    ...overrides,
  };
}

function makePackage(overrides: Partial<RevenueCatPackage> = {}): RevenueCatPackage {
  return {
    identifier: '$rc_monthly',
    productIdentifier: 'premium_monthly',
    period: 'monthly',
    title: 'Mensal',
    description: 'Assinatura mensal',
    priceString: 'R$ 29,90',
    ...overrides,
  };
}

function makeSubscription(overrides: Partial<Subscription> = {}): Subscription {
  return {
    plan: 'free',
    entitlementId: 'pro',
    status: 'inactive',
    productId: null,
    store: null,
    expiresAt: null,
    willRenew: false,
    syncedAt: null,
    limits: {
      inventories: 1,
      nodes: 100,
      imagesPerNode: 1,
      storageBytes: 104_857_600,
      semanticSearch: false,
    },
    usage: { inventories: 1, nodes: 87, images: 4, storageBytes: 1024 },
    ...overrides,
  };
}

describe('nomes de plano e loja', () => {
  it('chama o plano pago de Mensal e o livre de Gratuito', () => {
    expect(getPlanName('pro')).toBe('Mensal');
    expect(getPlanName('free')).toBe('Gratuito');
  });

  it('nomeia as lojas conhecidas e cai num rótulo genérico nas demais', () => {
    expect(getStoreName('APP_STORE')).toBe('App Store');
    expect(getStoreName('PLAY_STORE')).toBe('Google Play');
    expect(getStoreName('UNKNOWN_STORE')).toBe('loja do aplicativo');
    expect(getStoreName(null)).toBe('loja do aplicativo');
  });

  it('aceita o formato minúsculo que a API REST do RevenueCat devolve', () => {
    expect(getStoreName('app_store')).toBe('App Store');
    expect(isAppleStore('app_store')).toBe(true);
    expect(isAppleStore('play_store')).toBe(false);
  });
});

describe('origem do ciclo de cobrança', () => {
  const server = makeSubscription({
    plan: 'pro',
    status: 'active',
    productId: 'premium_monthly',
    store: 'app_store',
    expiresAt: '2026-09-14T00:00:00.000Z',
    willRenew: true,
  });

  it('prefere o recibo local ao que o servidor conhece', () => {
    const local = makeEntitlement();

    expect(resolveEntitlement(local, server)).toBe(local);
  });

  it('monta o ciclo a partir do servidor quando não há SDK', () => {
    expect(resolveEntitlement(null, server)).toEqual({
      productIdentifier: 'premium_monthly',
      expirationDate: '2026-09-14T00:00:00.000Z',
      willRenew: true,
      store: 'app_store',
    });
  });

  it('não inventa ciclo para quem está no plano gratuito', () => {
    expect(resolveEntitlement(null, makeSubscription())).toBeNull();
    expect(resolveEntitlement(null, undefined)).toBeNull();
  });
});

describe('medidores de uso', () => {
  it('preenche a barra proporcionalmente ao teto do plano gratuito', () => {
    const [itens, espacos] = getUsageMeters(makeSubscription());

    expect(itens).toEqual({
      label: 'itens',
      used: 87,
      limitLabel: '100',
      ratio: 0.87,
      tone: 'warning',
    });
    expect(espacos?.tone).toBe('full');
    expect(espacos?.limitLabel).toBe('1');
  });

  it('mantém o tom normal enquanto sobra folga', () => {
    const [itens] = getUsageMeters(
      makeSubscription({ usage: { inventories: 0, nodes: 10, images: 0, storageBytes: 0 } }),
    );

    expect(itens?.tone).toBe('normal');
    expect(itens?.ratio).toBe(0.1);
  });

  it('não desenha barra quando o plano não tem teto', () => {
    const [itens] = getUsageMeters(
      makeSubscription({
        limits: {
          inventories: 0,
          nodes: 0,
          imagesPerNode: 0,
          storageBytes: 0,
          semanticSearch: true,
        },
      }),
    );

    expect(itens?.limitLabel).toBe('ilimitado');
    expect(itens?.ratio).toBe(0);
  });

  it('formata o teto com separador de milhar', () => {
    expect(formatUsageLimit(10_000)).toBe('10.000');
    expect(formatUsageLimit(100)).toBe('100');
  });
});

describe('preço do pacote', () => {
  it('anexa o sufixo do período ao preço da loja', () => {
    expect(formatPackagePrice(makePackage())).toBe('R$ 29,90/mês');
    expect(formatPackagePrice(makePackage({ period: 'other', priceString: 'R$ 99' }))).toBe(
      'R$ 99',
    );
  });
});

describe('linha de cobrança', () => {
  it('anuncia a renovação com o preço do plano', () => {
    expect(formatBillingLine(makeEntitlement(), makePackage())).toBe(
      'Renova em 21 de agosto · R$ 29,90/mês',
    );
  });

  it('omite o preço quando o pacote não está carregado', () => {
    expect(formatBillingLine(makeEntitlement(), undefined)).toBe('Renova em 21 de agosto');
  });

  it('troca renovação por prazo de acesso quando a assinatura foi cancelada', () => {
    expect(formatBillingLine(makeEntitlement({ willRenew: false }), makePackage())).toBe(
      'Acesso até 21 de agosto',
    );
  });

  it('não mostra nada sem assinatura ou sem data de vencimento', () => {
    expect(formatBillingLine(null, makePackage())).toBeNull();
    expect(formatBillingLine(makeEntitlement({ expirationDate: null }), makePackage())).toBeNull();
  });
});

describe('data da próxima cobrança', () => {
  it('formata a data por extenso e ignora valor ausente', () => {
    expect(formatBillingDay('2026-08-21T00:00:00.000Z')).toBe('21 de agosto');
    expect(formatBillingDay(null)).toBeNull();
  });
});
