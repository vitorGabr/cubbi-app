import { Text, View } from 'react-native';

import type { SubscriptionScreenState } from '@/features/subscriptions/hooks/use-subscription-screen';
import {
  getPaywallFootnote,
  type PaywallPlan,
} from '@/features/subscriptions/services/paywall-plans';
import { Button } from '@/shared/components/ui/button';

type SubscriptionCtaProps = Pick<
  SubscriptionScreenState,
  'isActive' | 'plans' | 'selectedPlan' | 'subscription'
>;

export function SubscriptionCta({
  isActive,
  plans,
  selectedPlan,
  subscription,
}: SubscriptionCtaProps) {
  if (
    isActive ||
    !selectedPlan ||
    plans.length === 0 ||
    !subscription.isSupported ||
    !subscription.hasApiKey
  )
    return null;
  return (
    <View className="gap-3">
      <Button
        label={ctaLabel(selectedPlan)}
        pending={subscription.pendingPackage !== null}
        onPress={() => subscription.purchase(selectedPlan.packageIdentifier)}
      />
      <Text className="text-center font-sans text-[12px] leading-4.75 text-muted-foreground-3">
        {getPaywallFootnote(selectedPlan)} Cobrança recorrente via App Store ou Google Play.
      </Text>
    </View>
  );
}

function ctaLabel(plan: PaywallPlan): string {
  if (plan.freeTrialDays) {
    return `Começar ${plan.freeTrialDays === 1 ? '1 dia' : `${plan.freeTrialDays} dias`} grátis`;
  }
  return `Assinar por ${plan.monthlyPriceString}/mês`;
}
