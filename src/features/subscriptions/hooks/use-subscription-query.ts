import { useQuery } from '@tanstack/react-query';

import { subscriptionQueryOptions } from '@/features/subscriptions/hooks/subscription.query-options';

export function useSubscriptionQuery() {
  return useQuery(subscriptionQueryOptions());
}
