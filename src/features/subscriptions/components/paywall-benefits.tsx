import { Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';

export function PaywallBenefits({ benefits }: { benefits: string[] }) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {benefits.map((benefit) => (
        <View
          className="flex-row items-center gap-1.75 rounded-sm bg-accent px-3 py-2"
          key={benefit}>
          <AppIcon
            colorClassName="accent-accent-foreground"
            name="check"
            size={12}
            strokeWidth={2.2}
          />
          <Text className="font-sans-bold text-footnote text-accent-foreground">{benefit}</Text>
        </View>
      ))}
    </View>
  );
}
