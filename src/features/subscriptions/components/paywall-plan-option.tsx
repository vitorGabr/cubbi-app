import { Pressable, Text, View } from 'react-native';

import type { PaywallPlan } from '@/features/subscriptions/services/paywall-plans';
import { cn } from '@/shared/lib/cn';

type PaywallPlanOptionProps = {
  plan: PaywallPlan;
  selected: boolean;
  onSelect: (packageIdentifier: string) => void;
};

/** Cartão-rádio de um plano. O selo de economia sai do topo do cartão de propósito. */
export function PaywallPlanOption({ plan, selected, onSelect }: PaywallPlanOptionProps) {
  return (
    <View className={cn(plan.badge ? 'pt-3' : null)}>
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        className={cn(
          'flex-row items-center gap-4 rounded-xl border-2 px-5 py-5 active:opacity-80',
          selected ? 'border-primary bg-accent' : 'border-border bg-card',
        )}
        onPress={() => onSelect(plan.packageIdentifier)}>
        <View
          className={cn(
            'h-7 w-7 items-center justify-center rounded-full border-2',
            selected ? 'border-primary bg-primary' : 'border-border-strong bg-card',
          )}>
          {selected ? <View className="h-2.5 w-2.5 rounded-full bg-white" /> : null}
        </View>

        <View className="min-w-0 flex-1">
          <Text className="font-sans-bold text-[19px] leading-6 text-foreground">{plan.title}</Text>
          <Text
            className={cn(
              'mt-0.5 font-sans-semibold text-[15px] leading-5',
              selected ? 'text-accent-foreground' : 'text-muted-foreground-2',
            )}>
            {plan.subtitle}
          </Text>
        </View>

        <View className="items-end">
          <Text className="font-sans-extrabold text-[24px] leading-7 text-foreground">
            {plan.monthlyPriceString}
          </Text>
          <Text className="font-sans text-[15px] text-muted-foreground-2">/mês</Text>
        </View>
      </Pressable>

      {plan.badge ? (
        <View className="absolute left-4 top-0 rounded-full bg-primary px-3.5 py-1.5">
          <Text className="font-sans-extrabold text-[12px] tracking-[0.5px] text-white">
            {plan.badge}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
