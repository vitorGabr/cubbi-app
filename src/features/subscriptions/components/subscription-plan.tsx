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
  if (isActive) {
    const activePackage = subscription.packages.find(
      (item) => item.productIdentifier === entitlement?.productIdentifier,
    );

    return (
      <ActivePlan
        billingLine={formatBillingLine(entitlement, activePackage)}
        canManage={subscription.isSupported && subscription.hasApiKey}
        planLabel={activePackage?.period === 'annual' ? 'Plano anual' : 'Plano mensal'}
        storeName={getStoreName(entitlement?.store ?? null)}
        usedLabel={
          server
            ? `${server.usage.nodes} ${server.usage.nodes === 1 ? 'item' : 'itens'} guardados`
            : null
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
