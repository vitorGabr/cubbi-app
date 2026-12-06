import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import type { Subscription } from '@/features/subscriptions/types/subscription.types';
import {
  formatUsageLimit,
  isUnlimited,
} from '@/features/subscriptions/services/subscription-summary';
import { ProgressBar } from '@/shared/components/ui/progress-bar';

type PlanUsageSummaryProps = {
  subscription: Subscription | undefined;
  isPremium: boolean;
};

export function PlanUsageSummary({ subscription, isPremium }: PlanUsageSummaryProps) {
  const { t } = useTranslation('subscriptions');
  const used = subscription?.usage.nodes ?? 0;
  const limit = subscription?.limits.nodes ?? 0;
  const showProgress = subscription !== undefined && !isPremium && !isUnlimited(limit);
  const label = !subscription
    ? t('planUsage.loading')
    : isPremium
      ? t('planUsage.premiumTitle', { count: used })
      : t('planUsage.freeTitle', { used, limit: formatUsageLimit(limit) });

  return (
    <View className="gap-1.5">
      <Text className="font-sans text-footnote text-muted-foreground" numberOfLines={1}>
        {label}
      </Text>
      {showProgress ? (
        <ProgressBar className="h-1 w-45" value={limit > 0 ? used / limit : 0} />
      ) : null}
    </View>
  );
}
