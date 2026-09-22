import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import type { SubscriptionState } from '@/features/subscriptions/hooks/use-subscription';
import { IconButton } from '@/shared/components/ui/icon-button';
import { NativeHeader } from '@/shared/components/ui/native-header';
import { hasNativeHeader } from '@/shared/lib/native-header';

export function SubscriptionHeader({ subscription }: Pick<SubscriptionState, 'subscription'>) {
  const { t } = useTranslation(['subscriptions', 'common']);
  const canRestore = subscription.hasApiKey;
  const restoreLabel = subscription.isRestoring
    ? t('subscriptions:header.restoring')
    : t('subscriptions:header.restore');

  if (hasNativeHeader) {
    return (
      <NativeHeader
        actions={
          canRestore
            ? [
                {
                  label: restoreLabel,
                  disabled: subscription.isRestoring,
                  onPress: () => subscription.restore(),
                },
              ]
            : undefined
        }
        leftAction={{ label: t('common:close'), icon: 'close', onPress: closeSubscription }}
      />
    );
  }

  return (
    <View className="flex-row items-center justify-between py-3">
      <IconButton accessibilityLabel={t('common:close')} icon="close" onPress={closeSubscription} />
      {canRestore ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: subscription.isRestoring }}
          disabled={subscription.isRestoring}
          hitSlop={8}
          onPress={() => subscription.restore()}>
          <Text className="font-sans-semibold text-subhead text-muted-foreground">
            {restoreLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function closeSubscription(): void {
  router.back();
}
