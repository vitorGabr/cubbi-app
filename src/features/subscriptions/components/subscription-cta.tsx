import { Text, View } from 'react-native';

import type { SubscriptionState } from '@/features/subscriptions/hooks/use-subscription';
import {
  getPaywallCtaLabel,
  getPaywallFootnote,
} from '@/features/subscriptions/services/paywall-plans';
import { Button } from '@/shared/components/ui/button';

type SubscriptionCtaProps = Pick<
  SubscriptionState,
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
        label={getPaywallCtaLabel(selectedPlan)}
        pending={subscription.pendingPackage !== null}
        onPress={() => subscription.purchase(selectedPlan.packageIdentifier)}
      />
      <Text className="text-center font-sans text-[12px] leading-4.75 text-muted-foreground-3">
        {getPaywallFootnote(selectedPlan)}
      </Text>
    </View>
  );
}
