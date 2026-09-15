import { Text, View } from 'react-native';

import type { PaywallTone } from '@/features/subscriptions/services/paywall-copy';
import { cn } from '@/shared/lib/cn';

type PaywallBadgeProps = {
  label: string;
  tone?: PaywallTone;
};

export function PaywallBadge({ label, tone = 'accent' }: PaywallBadgeProps) {
  const isLimit = tone === 'limit';

  return (
    <View
      className={cn(
        'flex-row items-center gap-1.75 self-start rounded-[11px] px-3 py-1.5',
        isLimit ? 'bg-destructive-soft' : 'bg-accent',
      )}>
      <View
        className={cn('h-1.75 w-1.75 rounded-full', isLimit ? 'bg-destructive' : 'bg-primary')}
      />
      <Text
        className={cn(
          'font-sans-extrabold text-[12px] tracking-[0.5px]',
          isLimit ? 'text-destructive-foreground' : 'text-accent-foreground',
        )}>
        {label}
      </Text>
    </View>
  );
}
