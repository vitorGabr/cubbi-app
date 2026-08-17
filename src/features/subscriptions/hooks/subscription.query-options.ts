import { queryOptions } from '@tanstack/react-query';

import { subscriptionKeys } from '@/features/subscriptions/hooks/subscription.keys';
import { getSubscription } from '@/features/subscriptions/services/apis';

export function subscriptionQueryOptions() {
  return queryOptions({
    queryKey: subscriptionKeys.current(),
    queryFn: getSubscription,
    staleTime: 60_000,
  });
}
