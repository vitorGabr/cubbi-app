import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import type { SubscriptionScreenState } from '@/features/subscriptions/hooks/use-subscription-screen';
import { IconButton } from '@/shared/components/ui/icon-button';

export function SubscriptionHeader({
  subscription,
}: Pick<SubscriptionScreenState, 'subscription'>) {
  return (
    <View className="flex-row items-center justify-between py-3">
      <IconButton accessibilityLabel="Fechar" icon="close" onPress={() => router.back()} />
      {subscription.isSupported && subscription.hasApiKey ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: subscription.isRestoring }}
          disabled={subscription.isRestoring}
          hitSlop={8}
          onPress={() => subscription.restore()}>
          <Text className="font-sans-semibold text-[15px] text-muted-foreground">
            {subscription.isRestoring ? 'Restaurando…' : 'Restaurar compra'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
