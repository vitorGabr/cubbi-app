import { Pressable, Text, View } from 'react-native';

import type { PaywallPlan } from '@/features/subscriptions/services/paywall-plans';
import { Radio } from '@/shared/components/ui/radio';
import { cn } from '@/shared/lib/cn';

type PlanOptionProps = {
  plan: PaywallPlan;
  selected: boolean;
  onSelect: (packageIdentifier: string) => void;
};

export function PlanOption({ plan, selected, onSelect }: PlanOptionProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      className={cn(
        'flex-row items-center gap-3.5 rounded-2xl border-2 px-4 py-4 active:opacity-80',
        selected ? 'border-primary bg-success-subtle' : 'border-border bg-card',
      )}
      onPress={() => onSelect(plan.packageIdentifier)}>
      <Radio selected={selected} variant="dot" />
      <View className="min-w-0 flex-1">
        <View className="flex-row items-center gap-2">
          <Text className="font-sans-bold text-[16px] text-foreground">{plan.title}</Text>
          {plan.badge ? (
            <View className="rounded-full bg-primary px-2 py-0.5">
              <Text className="font-sans-extrabold text-[10px] tracking-[0.4px] text-primary-foreground">
                {plan.badge}
              </Text>
            </View>
          ) : null}
        </View>
        <Text className="mt-0.5 font-sans text-[13px] text-muted-foreground">{plan.subtitle}</Text>
      </View>
      <View className="items-end">
        <Text className="font-sans-extrabold text-[20px] tracking-[-0.5px] text-foreground">
          {plan.monthlyPriceString}
        </Text>
        <Text className="font-sans text-[12px] text-muted-foreground">por mês</Text>
      </View>
    </Pressable>
  );
}
