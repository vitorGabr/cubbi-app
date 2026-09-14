import { ActivePlan } from '@/features/subscriptions/components/active-plan';
import { InactivePlan } from '@/features/subscriptions/components/inactive-plan';
import type { SubscriptionScreenState } from '@/features/subscriptions/hooks/use-subscription-screen';
import {
  formatBillingLine,
  getStoreName,
} from '@/features/subscriptions/services/subscription-summary';

type SubscriptionPlanProps = Pick<
  SubscriptionScreenState,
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
  if (isActive)
    return (
      <ActivePlan
        billingLine={formatBillingLine(
          entitlement,
          subscription.packages.find(
            (item) => item.productIdentifier === entitlement?.productIdentifier,
          ),
        )}
        canManage={subscription.isSupported && subscription.hasApiKey}
        storeName={getStoreName(entitlement?.store ?? null)}
        usedLabel={
          server
            ? `${server.usage.nodes} ${server.usage.nodes === 1 ? 'item' : 'itens'} cadastrados`
            : null
        }
        onManage={subscription.openManagement}
      />
    );
  return (
    <InactivePlan
      copy={copy}
      plans={plans}
      selectedPlan={selectedPlan}
      setChosenPackage={setChosenPackage}
      subscription={subscription}
    />
  );
}
