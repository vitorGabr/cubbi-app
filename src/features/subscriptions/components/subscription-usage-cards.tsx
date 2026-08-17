import { Text, View } from 'react-native';

import type { UsageMeter, UsageTone } from '@/features/subscriptions/services/subscription-summary';

type SubscriptionUsageCardsProps = {
  meters: UsageMeter[];
};

const fillClasses: Record<UsageTone, string> = {
  normal: 'bg-primary',
  warning: 'bg-warning',
  full: 'bg-destructive',
};

const counterClasses: Record<UsageTone, string> = {
  normal: 'text-foreground',
  warning: 'text-warning',
  full: 'text-destructive',
};

export function SubscriptionUsageCards({ meters }: SubscriptionUsageCardsProps) {
  return (
    <View className="gap-3">
      <Text className="font-sans-extrabold text-[17px] text-foreground">Seu uso</Text>
      <View className="flex-row gap-3">
        {meters.map((meter) => (
          <View
            key={meter.label}
            className="min-w-0 flex-1 gap-2 rounded-xl border border-border-soft bg-white p-4">
            <View className="gap-0.5">
              <Text
                className={`font-sans-extrabold text-[26px] leading-8 ${counterClasses[meter.tone]}`}
                numberOfLines={1}>
                {meter.used}
                <Text className="font-sans-bold text-[17px] text-muted-foreground-3">
                  {' / '}
                  {meter.limitLabel}
                </Text>
              </Text>
              <Text className="font-sans text-sm text-muted-foreground-2">{meter.label}</Text>
            </View>
            {/* Sem teto não há o que preencher — o cartão fica só com o contador. */}
            {meter.limitLabel === 'ilimitado' ? null : (
              <View className="h-1.5 overflow-hidden rounded-full bg-muted">
                <View
                  className={`h-full rounded-full ${fillClasses[meter.tone]}`}
                  style={{ width: `${Math.round(meter.ratio * 100)}%` }}
                />
              </View>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}
