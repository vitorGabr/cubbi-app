import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'bun:test';

import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { alreadyHasStoredItems } from '@/features/nodes/services/track-created-items';
import { subscriptionKeys } from '@/features/subscriptions/hooks/subscription.keys';
import type { Subscription } from '@/features/subscriptions/types/subscription.types';

function subscription(nodes: number): Subscription {
  return {
    plan: 'free',
    entitlementId: 'pro',
    status: 'inactive',
    productId: null,
    store: null,
    expiresAt: null,
    willRenew: false,
    syncedAt: null,
    limits: { nodes: 50, imagesPerNode: 3 },
    usage: { nodes },
  };
}

describe('já existem itens guardados', () => {
  it('trata ambientes vazios como a primeira criação', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(nodeKeys.roots(), [
      { parentId: null, childrenCount: 0 },
      { parentId: null, childrenCount: 0 },
    ]);

    expect(alreadyHasStoredItems(queryClient)).toBe(false);
  });

  it('reconhece itens dentro de um ambiente', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(nodeKeys.roots(), [{ parentId: null, childrenCount: 2 }]);

    expect(alreadyHasStoredItems(queryClient)).toBe(true);
  });

  it('usa o uso do plano quando a lista ainda não carregou', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(subscriptionKeys.current(), subscription(4));

    expect(alreadyHasStoredItems(queryClient)).toBe(true);
  });
});
