import { useTranslation } from 'react-i18next';

import { ActivePlan } from '@/features/subscriptions/components/active-plan';
import { InactivePlan } from '@/features/subscriptions/components/inactive-plan';
import type { SubscriptionState } from '@/features/subscriptions/hooks/use-subscription';
import {
  formatBillingLine,
  getStoreName,
} from '@/features/subscriptions/services/subscription-summary';

type SubscriptionPlanProps = Pick<
  SubscriptionState,
  | 'copy'
  | 'entitlement'
  | 'isActive'
  | 'plans'
  | 'selectedPlan'
  | 'server'
  | 'setChosenPackage'
  | 'subscription'
>;

export function SubscriptionPlan({
  copy,
  entitlement,
  isActive,
  plans,
  selectedPlan,
  server,
  setChosenPackage,
  subscription,
}: SubscriptionPlanProps) {
  const { t } = useTranslation(['subscriptions', 'common']);

  if (isActive) {
    const activePackage = subscription.packages.find(
      (item) => item.productIdentifier === entitlement?.productIdentifier,
    );

    return (
      <ActivePlan
        billingLine={formatBillingLine(entitlement, activePackage)}
        canManage={subscription.hasApiKey}
        planLabel={
          activePackage?.period === 'annual'
            ? t('subscriptions:plans.annual')
            : t('subscriptions:plans.monthly')
        }
        storeName={getStoreName(entitlement?.store ?? null)}
        usedLabel={
          server ? t('subscriptions:activePlan.usedLabel', { count: server.usage.nodes }) : null
        }
        onManage={subscription.openManagement}
      />
    );
  }

  return (
    <InactivePlan
      copy={copy}
      plans={plans}
      selectedPlan={selectedPlan}
      server={server}
      setChosenPackage={setChosenPackage}
      subscription={subscription}
    />
  );
}
