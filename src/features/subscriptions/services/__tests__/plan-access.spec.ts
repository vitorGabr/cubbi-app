import { describe, expect, it } from 'bun:test';

import { photoSlotFor, resolvePlanAccess } from '@/features/subscriptions/services/plan-access';
import type { Subscription } from '@/features/subscriptions/types/subscription.types';

function subscription(plan: Subscription['plan'], imagesPerNode: number): Subscription {
  return {
    plan,
    entitlementId: 'pro',
    status: plan === 'pro' ? 'active' : 'inactive',
    productId: null,
    store: null,
    expiresAt: null,
    willRenew: plan === 'pro',
    syncedAt: null,
    limits: { nodes: plan === 'pro' ? 10_000 : 100, imagesPerNode },
    usage: { nodes: 12 },
  };
}

describe('vaga para mais uma foto', () => {
  it('libera a primeira foto e pede o Premium para a segunda no plano gratuito', () => {
    const access = resolvePlanAccess({
      hasActiveEntitlement: false,
      server: subscription('free', 1),
    });

    expect(photoSlotFor(0, access)).toBe('available');
    expect(photoSlotFor(1, access)).toBe('premium-required');
  });

  it('deixa o assinante chegar a dez fotos e para ali sem mostrar o plano de novo', () => {
    const access = resolvePlanAccess({
      hasActiveEntitlement: true,
      server: subscription('pro', 10),
    });

    expect(photoSlotFor(9, access)).toBe('available');
    expect(photoSlotFor(10, access)).toBe('limit-reached');
  });

  it('trata como assinante quem acabou de comprar, antes de o servidor sincronizar', () => {
    const access = resolvePlanAccess({
      hasActiveEntitlement: true,
      server: subscription('free', 1),
    });

    expect(photoSlotFor(1, access)).toBe('available');
    expect(photoSlotFor(10, access)).toBe('limit-reached');
  });
});
