import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import type { PaywallPlan } from '@/features/subscriptions/services/paywall-plans';
import { cn } from '@/shared/lib/cn';

type PlanOptionProps = {
  plan: PaywallPlan;
  selected: boolean;
  onSelect: (packageIdentifier: string) => void;
};

export function PlanOption({ plan, selected, onSelect }: PlanOptionProps) {
  const { t } = useTranslation(['subscriptions', 'common']);

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      className={cn(
        'flex-row items-center gap-3.5 rounded-panel border-2 bg-card p-4.5 active:opacity-80',
        selected ? 'border-primary' : 'border-border',
      )}
      onPress={() => onSelect(plan.packageIdentifier)}>
      <View className="min-w-0 flex-1 gap-0.5">
        <View className="flex-row items-center gap-2">
          <Text className="font-sans-bold text-sm text-muted-foreground">{plan.title}</Text>
          {plan.badge ? (
            <View className="rounded-full bg-primary px-2 py-0.5">
              <Text className="font-sans-extrabold text-2xs tracking-wider text-primary-foreground">
                {plan.badge}
              </Text>
            </View>
          ) : null}
        </View>
        <Text className="font-sans text-footnote text-muted-foreground">{plan.subtitle}</Text>
      </View>
      <View className="items-end">
        <Text className="font-sans-extrabold text-3xl tracking-tightest text-foreground">
          {plan.monthlyPriceString}
        </Text>
        <Text className="font-sans text-xs text-muted-foreground">
          {t('subscriptions:planOption.perMonth')}
        </Text>
      </View>
    </Pressable>
  );
}
