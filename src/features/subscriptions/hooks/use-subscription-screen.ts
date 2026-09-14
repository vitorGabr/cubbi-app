import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { usePlanAccess } from '@/features/subscriptions/hooks/use-plan-access';
import { useRevenueCatSubscription } from '@/features/subscriptions/hooks/use-revenuecat-subscription';
import { getPaywallCopy } from '@/features/subscriptions/services/paywall-copy';
import { getPaywallPlans } from '@/features/subscriptions/services/paywall-plans';
import {
  formatUsageLimit,
  isUnlimited,
  resolveEntitlement,
} from '@/features/subscriptions/services/subscription-summary';
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh';
import { getApiErrorMessage } from '@/shared/services/api-error';

export function useSubscriptionScreen() {
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const subscription = useRevenueCatSubscription();
  const planAccess = usePlanAccess();
  const pullToRefresh = usePullToRefresh(subscription.refetchAll);
  const [chosenPackage, setChosenPackage] = useState<string | null>(null);

  const server = subscription.serverSubscription;
  const entitlement = resolveEntitlement(subscription.entitlement, server);
  const isActive = planAccess.isPremium;
  const errorMessage =
    subscription.revenueCatError ??
    (subscription.serverError ? getApiErrorMessage(subscription.serverError) : null);
  const plans = getPaywallPlans(subscription.packages);
  const selectedPlan = plans.find((plan) => plan.packageIdentifier === chosenPackage) ?? plans[0];
  const freeLimit = server?.limits.nodes;
  const freeLimitLabel =
    freeLimit !== undefined && !isUnlimited(freeLimit) ? formatUsageLimit(freeLimit) : null;

  return {
    chosenPackage,
    copy: getPaywallCopy(reason, freeLimitLabel),
    entitlement,
    errorMessage,
    isActive,
    plans,
    pullToRefresh,
    selectedPlan,
    server,
    setChosenPackage,
    subscription,
  };
}

export type SubscriptionScreenState = ReturnType<typeof useSubscriptionScreen>;
