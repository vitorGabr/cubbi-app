import { Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';

export type PaywallBenefit = {
  title: string;
  subtitle: string;
};

type PaywallBenefitsProps = {
  benefits: PaywallBenefit[];
};

export function PaywallBenefits({ benefits }: PaywallBenefitsProps) {
  return (
    <View className="gap-5">
      {benefits.map((benefit) => (
        <View key={benefit.title} className="flex-row items-center gap-4">
          <View className="h-12 w-12 items-center justify-center rounded-md bg-accent">
            <AppIcon color={colors.accentForeground} name="check" size={22} strokeWidth={3} />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="font-sans-bold text-[17px] leading-6 text-foreground">
              {benefit.title}
            </Text>
            <Text className="font-sans text-[15px] leading-5 text-muted-foreground-2">
              {benefit.subtitle}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}
