import { Text, View } from 'react-native';

import { PaywallBadge } from '@/features/subscriptions/components/paywall-badge';
import type { PaywallTone } from '@/features/subscriptions/services/paywall-copy';

type PaywallHeadlineProps = {
  badge: string;
  title: string;
  subtitle: string;
  tone?: PaywallTone;
};

export function PaywallHeadline({ badge, title, subtitle, tone }: PaywallHeadlineProps) {
  return (
    <View className="gap-2.5">
      <PaywallBadge label={badge} tone={tone} />
      <Text className="font-sans-extrabold text-5xl leading-8.25 tracking-tightest text-foreground">
        {title}
      </Text>
      <Text className="font-sans text-subhead leading-5.5 text-muted-foreground">{subtitle}</Text>
    </View>
  );
}
