import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';

import { subscriptionKeys } from '@/features/subscriptions/hooks/subscription.keys';
import {
  useRevenueCatQuery,
  useSubscriptionQuery,
} from '@/features/subscriptions/hooks/use-subscription-query';
import { syncSubscription } from '@/features/subscriptions/services/apis';
import {
  hasRevenueCatApiKey,
  isRevenueCatSupported,
  openStoreManagement,
  purchaseRevenueCatPackage,
  restoreRevenueCatPurchases,
} from '@/features/subscriptions/services/revenuecat';

export function useRevenueCatSubscription() {
  const queryClient = useQueryClient();
  const subscriptionQuery = useSubscriptionQuery();
  const revenueCatQuery = useRevenueCatQuery();

  const purchaseMutation = useMutation({
    mutationFn: purchaseRevenueCatPackage,
    onSuccess: () => settleStoreChange(queryClient),
  });

  const restoreMutation = useMutation({
    mutationFn: restoreRevenueCatPurchases,
    onSuccess: () => settleStoreChange(queryClient),
  });

  return {
    entitlement: revenueCatQuery.data?.entitlement ?? null,
    hasActiveEntitlement: revenueCatQuery.data?.hasActiveEntitlement === true,
    hasApiKey: hasRevenueCatApiKey(),
    isLoading: revenueCatQuery.isLoading || subscriptionQuery.isPending,
    isRestoring: restoreMutation.isPending,
    isSupported: isRevenueCatSupported(),
    packages: revenueCatQuery.data?.packages ?? [],
    pendingPackage: purchaseMutation.isPending ? purchaseMutation.variables : null,
    purchase: purchaseMutation.mutate,
    refetchAll: () => Promise.all([revenueCatQuery.refetch(), subscriptionQuery.refetch()]),
    refresh: revenueCatQuery.refetch,
    restore: restoreMutation.mutate,
    // Cancelar, trocar de cartão e gerenciar caem todos no mesmo lugar: a loja é dona do recibo.
    openManagement: () => void openStoreManagement(revenueCatQuery.data?.managementUrl ?? null),
    serverSubscription: subscriptionQuery.data,
    serverError: subscriptionQuery.error,
    revenueCatError: toErrorMessage(
      purchaseMutation.error ?? restoreMutation.error ?? revenueCatQuery.error,
    ),
  };
}

/** Comprar e restaurar mudam a mesma coisa: o recibo na loja e o plano que o servidor conhece. */
async function settleStoreChange(queryClient: QueryClient): Promise<void> {
  // O servidor revalida o recibo e devolve limites e uso já atualizados.
  queryClient.setQueryData(subscriptionKeys.current(), await syncSubscription());
  await queryClient.invalidateQueries({ queryKey: subscriptionKeys.revenueCat() });
}

function toErrorMessage(error: unknown): string | null {
  if (error === null || error === undefined) {
    return null;
  }

  return error instanceof Error
    ? error.message
    : 'Não foi possível concluir a operação de assinatura.';
}
