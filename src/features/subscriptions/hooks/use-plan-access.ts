import {
  useRevenueCatQuery,
  useSubscriptionQuery,
} from '@/features/subscriptions/hooks/use-subscription-query';
import { type PlanAccess, resolvePlanAccess } from '@/features/subscriptions/services/plan-access';

export function usePlanAccess(): PlanAccess & { isLoading: boolean } {
  const subscriptionQuery = useSubscriptionQuery();
  const revenueCatQuery = useRevenueCatQuery();

  return {
    ...resolvePlanAccess({
      hasActiveEntitlement: revenueCatQuery.data?.hasActiveEntitlement === true,
      server: subscriptionQuery.data,
    }),
    isLoading: subscriptionQuery.isPending,
  };
}
