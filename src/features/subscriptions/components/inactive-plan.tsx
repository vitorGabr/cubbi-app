import { Text, View } from 'react-native';

import { PlanAvailability } from '@/features/subscriptions/components/plan-availability';
import type { SubscriptionScreenState } from '@/features/subscriptions/hooks/use-subscription-screen';
import { AppIcon } from '@/shared/components/ui/app-icon';

type InactivePlanProps = Pick<
  SubscriptionScreenState,
  'copy' | 'plans' | 'selectedPlan' | 'setChosenPackage' | 'subscription'
>;

export function InactivePlan({
  copy,
  plans,
  selectedPlan,
  setChosenPackage,
  subscription,
}: InactivePlanProps) {
  return (
    <>
      <View className="items-center gap-2 px-1">
        <Text className="text-center font-sans-extrabold text-[26px] leading-7.5 tracking-[-0.8px] text-foreground">
          {copy.title}
        </Text>
        <Text className="text-center font-sans text-[15px] leading-5.5 text-muted-foreground">
          {copy.subtitle}
        </Text>
      </View>
      <View className="gap-3.5">
        {copy.benefits.map((benefit) => (
          <View className="flex-row items-center gap-3" key={benefit}>
            <View className="h-6.5 w-6.5 items-center justify-center rounded-full bg-accent">
              <AppIcon colorClassName="accent-primary" name="check" size={14} strokeWidth={3} />
            </View>
            <Text className="font-sans-semibold text-[15px] text-foreground">{benefit}</Text>
          </View>
        ))}
      </View>
      <PlanAvailability
        plans={plans}
        selectedPlan={selectedPlan}
        setChosenPackage={setChosenPackage}
        subscription={subscription}
      />
    </>
  );
}
