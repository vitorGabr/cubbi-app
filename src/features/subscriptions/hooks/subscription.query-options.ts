import { queryOptions } from '@tanstack/react-query';

import { subscriptionKeys } from '@/features/subscriptions/hooks/subscription.keys';
import { getSubscription } from '@/features/subscriptions/services/apis';
import {
  getRevenueCatSnapshot,
  hasRevenueCatApiKey,
} from '@/features/subscriptions/services/revenuecat';

export function subscriptionQueryOptions() {
  return queryOptions({
    queryKey: subscriptionKeys.current(),
    queryFn: getSubscription,
    staleTime: 60_000,
  });
}

export function revenueCatQueryOptions() {
  return queryOptions({
    queryKey: subscriptionKeys.revenueCat(),
    queryFn: getRevenueCatSnapshot,

    enabled: hasRevenueCatApiKey(),

    staleTime: 60_000,
  });
}
