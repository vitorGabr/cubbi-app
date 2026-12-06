import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { useOnlineStatus } from '@/shared/hooks/use-online-status';

export function OfflineBanner() {
  const { t } = useTranslation(['common']);
  const online = useOnlineStatus();
  const insets = useSafeAreaInsets();

  if (online) {
    return null;
  }

  return (
    <Animated.View
      entering={FadeInUp.duration(200)}
      exiting={FadeOutUp.duration(200)}
      pointerEvents="none"
      style={{ top: insets.top + 4 }}
      className="absolute inset-x-0 items-center">
      <View
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        className="h-8.5 flex-row items-center gap-2 rounded-full bg-warning-soft px-3.5">
        <AppIcon
          colorClassName="accent-warning-foreground"
          name="wifi-off"
          size={16}
          strokeWidth={2}
        />
        <Text className="font-sans-semibold text-footnote text-warning-foreground">
          {t('common:offline.banner')}
        </Text>
      </View>
    </Animated.View>
  );
}
