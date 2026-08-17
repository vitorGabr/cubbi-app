import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { subscriptionKeys } from '@/features/subscriptions/hooks/subscription.keys';
import { useSubscriptionQuery } from '@/features/subscriptions/hooks/use-subscription-query';
import { syncSubscription } from '@/features/subscriptions/services/apis';
import {
  getRevenueCatCustomerState,
  getRevenueCatPackages,
  hasRevenueCatApiKey,
  isRevenueCatSupported,
  purchaseRevenueCatPackage,
  restoreRevenueCatPurchases,
  type RevenueCatCustomerState,
  type RevenueCatPackage,
} from '@/features/subscriptions/services/revenuecat';

export function useRevenueCatSubscription() {
  const queryClient = useQueryClient();
  const subscriptionQuery = useSubscriptionQuery();
  const [customerState, setCustomerState] = useState<RevenueCatCustomerState | null>(null);
  const [packages, setPackages] = useState<RevenueCatPackage[]>([]);
  const [isLoadingRevenueCat, setIsLoadingRevenueCat] = useState(true);
  const [pendingPackage, setPendingPackage] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [revenueCatError, setRevenueCatError] = useState<string | null>(null);

  const refreshRevenueCat = useCallback(async (): Promise<void> => {
    setIsLoadingRevenueCat(true);
    setRevenueCatError(null);

    try {
      const [nextCustomerState, nextPackages] = await Promise.all([
        getRevenueCatCustomerState(),
        getRevenueCatPackages(),
      ]);
      setCustomerState(nextCustomerState);
      setPackages(nextPackages);
    } catch (error: unknown) {
      setRevenueCatError(toErrorMessage(error));
    } finally {
      setIsLoadingRevenueCat(false);
    }
  }, []);

  useEffect(() => {
    void refreshRevenueCat();
  }, [refreshRevenueCat]);

  const purchase = useCallback(
    async (packageIdentifier: string): Promise<void> => {
      setPendingPackage(packageIdentifier);
      setRevenueCatError(null);

      try {
        const nextCustomerState = await purchaseRevenueCatPackage(packageIdentifier);
        setCustomerState(nextCustomerState);
        await syncSubscription();
        await queryClient.invalidateQueries({ queryKey: subscriptionKeys.current() });
      } catch (error: unknown) {
        if (!isPurchaseCancelled(error)) {
          setRevenueCatError(toErrorMessage(error));
        }
      } finally {
        setPendingPackage(null);
      }
    },
    [queryClient],
  );

  const restore = useCallback(async (): Promise<void> => {
    setIsRestoring(true);
    setRevenueCatError(null);

    try {
      const nextCustomerState = await restoreRevenueCatPurchases();
      setCustomerState(nextCustomerState);
      await syncSubscription();
      await queryClient.invalidateQueries({ queryKey: subscriptionKeys.current() });
    } catch (error: unknown) {
      setRevenueCatError(toErrorMessage(error));
    } finally {
      setIsRestoring(false);
    }
  }, [queryClient]);

  return {
    customerState,
    hasApiKey: hasRevenueCatApiKey(),
    isLoading: isLoadingRevenueCat || subscriptionQuery.isPending,
    isRestoring,
    isSupported: isRevenueCatSupported(),
    packages,
    pendingPackage,
    purchase,
    refresh: refreshRevenueCat,
    restore,
    serverSubscription: subscriptionQuery.data,
    serverError: subscriptionQuery.error,
    revenueCatError,
  };
}

function isPurchaseCancelled(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'userCancelled' in error &&
    error.userCancelled === true
  );
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Não foi possível concluir a operação de assinatura.';
}
