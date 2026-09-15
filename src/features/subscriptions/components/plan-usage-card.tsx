import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, Text, View } from 'react-native';

import type { Subscription } from '@/features/subscriptions/types/subscription.types';
import {
  formatUsageLimit,
  isUnlimited,
} from '@/features/subscriptions/services/subscription-summary';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { ProgressBar } from '@/shared/components/ui/progress-bar';
import { usePrimaryGradient } from '@/shared/hooks/use-colors';

const PLAN_ICON_SIZE = 40;

type PlanUsageCardProps = {
  subscription: Subscription | undefined;
  isPremium: boolean;
  onPress: () => void;
};

export function PlanUsageCard({ subscription, isPremium, onPress }: PlanUsageCardProps) {
  const gradient = usePrimaryGradient();
  const used = subscription?.usage.nodes ?? 0;
  const limit = subscription?.limits.nodes ?? 0;
  const unlimited = isUnlimited(limit);
  const title = isPremium
    ? `Premium · ${used} ${used === 1 ? 'item' : 'itens'}`
    : `Plano gratuito · ${used} de ${formatUsageLimit(limit)} itens`;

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
          <Icon3D name="caixa-aberta" size={PLAN_ICON_SIZE} />
          <View className="min-w-0 flex-1">
            <Text className="font-sans-extrabold text-[15px] text-white" numberOfLines={1}>
              {subscription ? title : 'Carregando plano...'}
            </Text>
            {!unlimited && !isPremium ? (
              <ProgressBar
                className="mt-2"
                value={limit > 0 ? used / limit : 0}
                variant="inverse"
              />
            ) : null}
            <Text className="mt-1.5 font-sans text-[12px] text-white/90">
              {isPremium
                ? 'Itens e ambientes ilimitados'
                : 'Assine o Premium para itens ilimitados e mais fotos'}
            </Text>
          </View>
          <AppIcon colorClassName="accent-card" name="chevron-right" size={16} />
        </View>
      </LinearGradient>
    </Pressable>
  );
}
