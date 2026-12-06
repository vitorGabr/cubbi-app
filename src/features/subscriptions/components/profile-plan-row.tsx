import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import {
  formatUsageLimit,
  isUnlimited,
} from '@/features/subscriptions/services/subscription-summary';
import type { Subscription } from '@/features/subscriptions/types/subscription.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Avatar } from '@/shared/components/ui/avatar';
import { ProgressBar } from '@/shared/components/ui/progress-bar';

type ProfilePlanRowProps = {
  name: string;
  imageUri?: string | null;
  subscription: Subscription | undefined;
  isPremium: boolean;
  onPress: () => void;
};

export function ProfilePlanRow({
  name,
  imageUri,
  subscription,
  isPremium,
  onPress,
}: ProfilePlanRowProps) {
  const { t } = useTranslation(['subscriptions', 'settings']);
  const used = subscription?.usage.nodes ?? 0;
  const limit = subscription?.limits.nodes ?? 0;
  const showUsage = subscription !== undefined && !isPremium && !isUnlimited(limit);
  const plan = !subscription
    ? t('subscriptions:planUsage.loading')
    : isPremium
      ? t('subscriptions:planUsage.premiumTitle', { count: used })
      : t('subscriptions:planUsage.freeTitle', { used, limit: formatUsageLimit(limit) });

  return (
    <Pressable
      accessibilityHint={t('settings:more.openProfile')}
      accessibilityLabel={`${name}, ${plan}`}
      accessibilityRole="button"
      className="flex-row items-center gap-3.5 rounded-panel px-2 py-1 active:bg-secondary"
      onPress={onPress}>
      <Avatar imageUri={imageUri} name={name} size="lg" />
      <View className="min-w-0 flex-1 gap-1.5">
        <Text className="font-sans-semibold text-body text-foreground" numberOfLines={1}>
          {name}
        </Text>
        <Text className="font-sans text-footnote text-muted-foreground" numberOfLines={1}>
          {plan}
        </Text>
        {showUsage ? <ProgressBar className="w-45" value={limit > 0 ? used / limit : 0} /> : null}
      </View>
      <AppIcon colorClassName="accent-muted-foreground" name="chevron-right" size={18} />
    </Pressable>
  );
}
