import { PaywallBenefits } from '@/features/subscriptions/components/paywall-benefits';
import { PaywallHeadline } from '@/features/subscriptions/components/paywall-headline';
import { PaywallUsageCard } from '@/features/subscriptions/components/paywall-usage-card';
import { PlanAvailability } from '@/features/subscriptions/components/plan-availability';
import type { SubscriptionState } from '@/features/subscriptions/hooks/use-subscription';
import {
  getPaywallHeadline,
  getPaywallUsage,
} from '@/features/subscriptions/services/paywall-copy';

type InactivePlanProps = Pick<
  SubscriptionState,
  'copy' | 'plans' | 'selectedPlan' | 'server' | 'setChosenPackage' | 'subscription'
>;

export function InactivePlan({
  copy,
  plans,
  selectedPlan,
  server,
  setChosenPackage,
  subscription,
}: InactivePlanProps) {
  const usage = getPaywallUsage(server);
  const headline = getPaywallHeadline(copy, usage);

  return (
    <>
      <PaywallHeadline
        badge={headline.badge}
        subtitle={headline.subtitle}
        title={headline.title}
        tone={headline.tone}
      />
      {usage ? <PaywallUsageCard usage={usage} /> : null}
      <PlanAvailability
        plans={plans}
        selectedPlan={selectedPlan}
        setChosenPackage={setChosenPackage}
        subscription={subscription}
      />
      <PaywallBenefits benefits={copy.benefits} />
    </>
  );
}
