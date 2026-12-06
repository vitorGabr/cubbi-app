import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import type { Subscription } from '@/features/subscriptions/types/subscription.types';
import {
  formatUsageLimit,
  isUnlimited,
} from '@/features/subscriptions/services/subscription-summary';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { ProgressBar } from '@/shared/components/ui/progress-bar';

const PLAN_ICON_SIZE = 40;

type PlanUsageCardProps = {
  subscription: Subscription | undefined;
  isPremium: boolean;
  onPress: () => void;
};

export function PlanUsageCard({ subscription, isPremium, onPress }: PlanUsageCardProps) {
  const { t } = useTranslation(['subscriptions', 'common']);
  const gradient = useCSSVariable([
    '--color-primary-gradient-from',
    '--color-primary-gradient-to',
  ]) as [string, string];
  const used = subscription?.usage.nodes ?? 0;
  const limit = subscription?.limits.nodes ?? 0;
  const unlimited = isUnlimited(limit);
  const title = isPremium
    ? t('subscriptions:planUsage.premiumTitle', { count: used })
    : t('subscriptions:planUsage.freeTitle', { used, limit: formatUsageLimit(limit) });

  return (
    <Pressable
      accessibilityLabel={title}
      accessibilityRole="button"
      className="active:opacity-90"
      onPress={onPress}>
      <LinearGradient
        colors={gradient}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={{ borderRadius: 20 }}>
        <View className="flex-row items-center gap-3.5 px-4 py-3.5">
          <GlyphTile name="caixa-aberta" size={PLAN_ICON_SIZE} />
          <View className="min-w-0 flex-1">
            <Text className="font-sans-extrabold text-subhead text-white" numberOfLines={1}>
              {subscription ? title : t('subscriptions:planUsage.loading')}
            </Text>
            {!unlimited && !isPremium ? (
              <ProgressBar
                className="mt-2"
                value={limit > 0 ? used / limit : 0}
                variant="inverse"
              />
            ) : null}
            <Text className="mt-1.5 font-sans text-xs text-white/90">
              {isPremium
                ? t('subscriptions:planUsage.premiumSubtitle')
                : t('subscriptions:planUsage.freeSubtitle')}
            </Text>
          </View>
          <AppIcon colorClassName="accent-card" name="chevron-right" size={16} />
        </View>
      </LinearGradient>
    </Pressable>
  );
}
