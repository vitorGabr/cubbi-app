import { useQuery } from '@tanstack/react-query';

import {
  revenueCatQueryOptions,
  subscriptionQueryOptions,
} from '@/features/subscriptions/hooks/subscription.query-options';

export function useSubscriptionQuery() {
  return useQuery(subscriptionQueryOptions());
}

export function useRevenueCatQuery() {
  return useQuery(revenueCatQueryOptions());
}
